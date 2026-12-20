import { Router } from 'express';
import { desc, eq, gte, isNull, lte, and, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  accountingPeriods,
  areas,
  automationLogs,
  automationRules,
  bankAccounts,
  bankTransfers,
  channelProductMappings,
  closingChecklists,
  companies,
  demandForecasts,
  employees,
  equipmentItems,
  expenseTransactions,
  financialAlerts,
  financialForecasts,
  franchisePartners,
  franchiseRoyalties,
  ingredients,
  inventoryBalances,
  loyaltyRules,
  maintenanceTickets,
  notifications,
  orderItems,
  orders,
  outletBudgets,
  outlets,
  payrollRuns,
  products,
  promotionRules,
  regions,
  salesChannels,
  serviceChargePools,
  trainingEnrollments,
  trainingPrograms,
  wasteRecords,
} from '../../db/schema.ts';
import { requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import {
  calcBreakEvenRevenue,
  calcChannelNetRevenue,
  calcFranchiseRoyalty,
  calcGrossMarginPct,
  calcLaborRatioPct,
  calcMovingAverageForecast,
  calcPrimeCostPct,
  calcReorderSuggestion,
  calcServiceChargeSplit,
  round2,
} from '../financialMath.ts';

const router = Router();

function safeError(res: { status: (c: number) => { json: (b: unknown) => void } }, label: string, err: unknown) {
  console.error(label, err);
  res.status(500).json({ error: 'Terjadi kesalahan saat memproses data.' });
}

function getCurrentPeriodCode(): string {
  return new Date().toISOString().slice(0, 7);
}

function getPeriodRange(periodCode: string): { startIso: string; endIso: string; startDate: Date; endDate: Date } {
  const safe = /^\d{4}-\d{2}$/.test(periodCode) ? periodCode : getCurrentPeriodCode();
  const [yStr, mStr] = safe.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const lastDay = new Date(y, m, 0).getDate();
  const startIso = `${safe}-01`;
  const endIso = `${safe}-${String(lastDay).padStart(2, '0')}`;
  return {
    startIso,
    endIso,
    startDate: new Date(`${startIso}T00:00:00.000Z`),
    endDate: new Date(`${endIso}T23:59:59.999Z`),
  };
}

// ============================================================
// 1. MULTI-OUTLET HIERARCHY (Company -> Region -> Area -> Outlet)
// ============================================================
router.get('/org/hierarchy', requirePermission('outlet.manage'), async (_req, res) => {
  try {
    const [companyRows, regionRows, areaRows, outletRows] = await Promise.all([
      db.select().from(companies).limit(1),
      db.select().from(regions).orderBy(regions.code),
      db.select().from(areas).orderBy(areas.code),
      db.select().from(outlets).where(isNull(outlets.deletedAt)).orderBy(outlets.code),
    ]);
    res.json({ company: companyRows[0] ?? null, regions: regionRows, areas: areaRows, outlets: outletRows });
  } catch (err) {
    safeError(res, 'GET /org/hierarchy error:', err);
  }
});

router.post('/org/regions', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    code: z.string().min(2).max(30),
    name: z.string().min(2).max(120),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data region tidak valid.' });
    return;
  }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const [created] = await db.insert(regions).values({
      companyId: company.id,
      code: parsed.data.code.trim().toUpperCase(),
      name: parsed.data.name.trim(),
    }).returning();
    await logAudit({ userId: req.appUser!.id, userEmail: req.appUser!.email, action: 'create', entity: 'regions', entityId: created.id, newValue: created });
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /org/regions error:', err);
  }
});

router.post('/org/areas', requirePermission('outlet.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    regionId: z.number().int().positive(),
    code: z.string().min(2).max(30),
    name: z.string().min(2).max(120),
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data area tidak valid.' });
    return;
  }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const [created] = await db.insert(areas).values({
      companyId: company.id,
      regionId: parsed.data.regionId,
      code: parsed.data.code.trim().toUpperCase(),
      name: parsed.data.name.trim(),
    }).returning();
    await logAudit({ userId: req.appUser!.id, userEmail: req.appUser!.email, action: 'create', entity: 'areas', entityId: created.id, newValue: created });
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /org/areas error:', err);
  }
});

// ============================================================
// 2. M22 BANK TRANSFERS & CLOSING CHECKLISTS
// ============================================================
router.get('/accounting/transfers', requirePermission('accounting.view'), async (_req, res) => {
  try {
    const [transfers, banks] = await Promise.all([
      db.select().from(bankTransfers).orderBy(desc(bankTransfers.createdAt)).limit(100),
      db.select().from(bankAccounts).orderBy(bankAccounts.code),
    ]);
    res.json({ transfers, bankAccounts: banks });
  } catch (err) {
    safeError(res, 'GET /accounting/transfers error:', err);
  }
});

router.post('/accounting/transfers', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    fromBankAccountId: z.number().int().positive(),
    toBankAccountId: z.number().int().positive(),
    transferDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    amount: z.number().positive(),
    feeAmount: z.number().min(0).optional(),
    reference: z.string().max(100).optional(),
    notes: z.string().max(300).optional(),
  }).safeParse(req.body);
  if (!parsed.success || parsed.data.fromBankAccountId === parsed.data.toBankAccountId) {
    res.status(400).json({ error: 'Rekening asal dan tujuan harus berbeda dan nominal valid.' });
    return;
  }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const fee = round2(parsed.data.feeAmount ?? 0);
    const amount = round2(parsed.data.amount);
    const transferNumber = `TRF-${Date.now().toString().slice(-8)}`;
    const [created] = await db.transaction(async (tx) => {
      const [fromAcc] = await tx.select().from(bankAccounts).where(eq(bankAccounts.id, parsed.data.fromBankAccountId));
      const [toAcc] = await tx.select().from(bankAccounts).where(eq(bankAccounts.id, parsed.data.toBankAccountId));
      if (!fromAcc || !toAcc) throw new Error('BANK_NOT_FOUND');

      await tx.update(bankAccounts)
        .set({ currentBalance: round2(Number(fromAcc.currentBalance) - amount - fee).toFixed(2) })
        .where(eq(bankAccounts.id, fromAcc.id));
      await tx.update(bankAccounts)
        .set({ currentBalance: round2(Number(toAcc.currentBalance) + amount).toFixed(2) })
        .where(eq(bankAccounts.id, toAcc.id));

      return tx.insert(bankTransfers).values({
        transferNumber,
        companyId: company.id,
        fromBankAccountId: fromAcc.id,
        toBankAccountId: toAcc.id,
        transferDate: parsed.data.transferDate,
        amount: amount.toFixed(2),
        feeAmount: fee.toFixed(2),
        reference: parsed.data.reference ?? null,
        notes: parsed.data.notes ?? null,
        createdBy: req.appUser!.id,
      }).returning();
    });
    await logAudit({ userId: req.appUser!.id, userEmail: req.appUser!.email, action: 'bank_transfer', entity: 'bank_transfers', entityId: created.id, newValue: created });
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /accounting/transfers error:', err);
  }
});

router.get('/accounting/closing-checklists', requirePermission('accounting.view'), async (req, res) => {
  try {
    const periodId = Number(req.query['periodId']) || 0;
    const periods = await db.select().from(accountingPeriods).orderBy(desc(accountingPeriods.code));
    const targetPeriodId = periodId || periods[0]?.id;
    const items = targetPeriodId
      ? await db.select().from(closingChecklists).where(eq(closingChecklists.periodId, targetPeriodId)).orderBy(closingChecklists.stepCode)
      : [];
    res.json({ periods, activePeriodId: targetPeriodId ?? null, items });
  } catch (err) {
    safeError(res, 'GET /accounting/closing-checklists error:', err);
  }
});

router.post('/accounting/closing-checklists/init', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  const periodId = Number(req.body?.periodId);
  if (!periodId) { res.status(400).json({ error: 'periodId wajib diisi.' }); return; }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const existing = await db.select().from(closingChecklists).where(eq(closingChecklists.periodId, periodId));
    if (existing.length > 0) { res.json({ items: existing }); return; }
    const defaults = [
      { stepCode: 'CL-01', title: 'Verifikasi & sinkronisasi seluruh penjualan POS' },
      { stepCode: 'CL-02', title: 'Pastikan seluruh stock opname & waste sudah disetujui' },
      { stepCode: 'CL-03', title: 'Cocokkan faktur supplier (AP) dengan Goods Receipt' },
      { stepCode: 'CL-04', title: 'Rekonsiliasi seluruh rekening kas & bank' },
      { stepCode: 'CL-05', title: 'Pastikan jurnal payroll & biaya operasional sudah diposting' },
      { stepCode: 'CL-06', title: 'Review Trial Balance (Debit = Kredit) & Laba Rugi' },
    ];
    const inserted = await db.insert(closingChecklists).values(
      defaults.map((d) => ({ companyId: company.id, periodId, ...d }))
    ).returning();
    res.status(201).json({ items: inserted });
  } catch (err) {
    safeError(res, 'POST /accounting/closing-checklists/init error:', err);
  }
});

router.patch('/accounting/closing-checklists/:id', requirePermission('accounting.post'), async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  const isCompleted = Boolean(req.body?.isCompleted);
  try {
    const [updated] = await db.update(closingChecklists).set({
      isCompleted,
      completedBy: isCompleted ? req.appUser!.id : null,
      completedAt: isCompleted ? new Date() : null,
      notes: typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 300) : null,
    }).where(eq(closingChecklists.id, id)).returning();
    if (!updated) { res.status(404).json({ error: 'Checklist tidak ditemukan.' }); return; }
    res.json(updated);
  } catch (err) {
    safeError(res, 'PATCH /accounting/closing-checklists/:id error:', err);
  }
});

// ============================================================
// 3. M23 FINANCIAL CONTROL & PROFITABILITY
// ============================================================
router.get('/financial-control/overview', requirePermission('financial_control.view'), async (req, res) => {
  try {
    const periodCode = typeof req.query['periodCode'] === 'string' && /^\d{4}-\d{2}$/.test(req.query['periodCode'])
      ? req.query['periodCode']
      : getCurrentPeriodCode();
    const { startIso, endIso, startDate, endDate } = getPeriodRange(periodCode);

    const [
      outletRows,
      orderRows,
      itemRows,
      productRows,
      expenseRows,
      payrollRows,
      wasteRows,
      budgetRows,
      alertRows,
      forecastRows,
    ] = await Promise.all([
      db.select().from(outlets).where(isNull(outlets.deletedAt)).orderBy(outlets.code),
      db.select().from(orders).where(and(gte(orders.createdAt, startDate), lte(orders.createdAt, endDate))),
      db.select().from(orderItems),
      db.select().from(products),
      db.select().from(expenseTransactions).where(and(gte(expenseTransactions.expenseDate, startIso), lte(expenseTransactions.expenseDate, endIso))),
      db.select().from(payrollRuns).where(eq(payrollRuns.periodCode, periodCode)),
      db.select().from(wasteRecords).where(and(gte(wasteRecords.createdAt, startDate), lte(wasteRecords.createdAt, endDate))),
      db.select().from(outletBudgets).where(eq(outletBudgets.periodCode, periodCode)),
      db.select().from(financialAlerts).orderBy(desc(financialAlerts.createdAt)).limit(50),
      db.select().from(financialForecasts).orderBy(desc(financialForecasts.createdAt)).limit(20),
    ]);

    const paidOrders = orderRows.filter((o) => o.orderStatus === 'paid' || o.orderStatus === 'completed' || o.orderStatus === 'preparing' || o.orderStatus === 'ready');
    const paidOrderIds = new Set(paidOrders.map((o) => o.id));
    const netSales = round2(paidOrders.reduce((s, o) => s + Number(o.subtotal) - Number(o.discountAmount), 0));
    const grossSales = round2(paidOrders.reduce((s, o) => s + Number(o.subtotal), 0));
    const cogs = round2(itemRows.filter((i) => paidOrderIds.has(i.orderId)).reduce((s, i) => s + Number(i.unitCostSnapshot ?? 0) * Number(i.quantity), 0));
    const laborCost = round2(payrollRows.reduce((s, p) => s + Number(p.totalGross), 0));
    const opex = round2(expenseRows.reduce((s, e) => s + Number(e.amount), 0));
    const wasteValue = round2(wasteRows.reduce((s, w) => s + Number(w.estimatedValue ?? 0), 0));
    const grossProfit = round2(netSales - cogs);
    const netProfit = round2(grossProfit - laborCost - opex);
    const grossMarginPct = calcGrossMarginPct(netSales, cogs);
    const laborRatioPct = calcLaborRatioPct(netSales, laborCost);
    const primeCostPct = calcPrimeCostPct(netSales, cogs, laborCost);
    const wastePct = netSales > 0 ? round2((wasteValue / netSales) * 100) : 0;
    const fixedCosts = round2(laborCost + opex);
    const breakEvenRevenue = calcBreakEvenRevenue(fixedCosts, grossMarginPct > 0 ? grossMarginPct : 65);
    const totalBudgetSales = round2(budgetRows.reduce((s, b) => s + Number(b.salesTarget), 0));
    const budgetVariance = round2(netSales - totalBudgetSales);

    // Outlet profitability breakdown
    const outletProfitability = outletRows.map((o) => {
      const oOrders = paidOrders.filter((ord) => ord.outletId === o.id);
      const oOrderIds = new Set(oOrders.map((ord) => ord.id));
      const oSales = round2(oOrders.reduce((s, ord) => s + Number(ord.subtotal) - Number(ord.discountAmount), 0));
      const oCogs = round2(itemRows.filter((i) => oOrderIds.has(i.orderId)).reduce((s, i) => s + Number(i.unitCostSnapshot ?? 0) * Number(i.quantity), 0));
      const oOpex = round2(expenseRows.filter((e) => e.outletId === o.id).reduce((s, e) => s + Number(e.amount), 0));
      const oWaste = round2(wasteRows.filter((w) => w.outletId === o.id).reduce((s, w) => s + Number(w.estimatedValue ?? 0), 0));
      const oTarget = Number(budgetRows.find((b) => b.outletId === o.id)?.salesTarget ?? 0);
      return {
        outletId: o.id,
        code: o.code,
        name: o.name,
        orderCount: oOrders.length,
        netSales: oSales,
        cogs: oCogs,
        opex: oOpex,
        wasteValue: oWaste,
        grossProfit: round2(oSales - oCogs),
        grossMarginPct: calcGrossMarginPct(oSales, oCogs),
        salesTarget: round2(oTarget),
        attainmentPct: oTarget > 0 ? round2((oSales / oTarget) * 100) : 0,
      };
    });

    // Product profitability
    const productStats = new Map<number, { qty: number; revenue: number; cogs: number }>();
    for (const item of itemRows) {
      if (!paidOrderIds.has(item.orderId)) continue;
      const cur = productStats.get(item.productId) ?? { qty: 0, revenue: 0, cogs: 0 };
      cur.qty += Number(item.quantity);
      cur.revenue += Number(item.lineTotal);
      cur.cogs += Number(item.unitCostSnapshot ?? 0) * Number(item.quantity);
      productStats.set(item.productId, cur);
    }
    const productProfitability = productRows.map((p) => {
      const st = productStats.get(p.id) ?? { qty: 0, revenue: 0, cogs: 0 };
      const rev = round2(st.revenue);
      const cost = round2(st.cogs);
      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        qtySold: round2(st.qty),
        revenue: rev,
        cogs: cost,
        grossProfit: round2(rev - cost),
        marginPct: rev > 0 ? calcGrossMarginPct(rev, cost) : 0,
      };
    }).sort((a, b) => b.grossProfit - a.grossProfit);

    res.json({
      periodCode,
      summary: {
        grossSales,
        netSales,
        cogs,
        laborCost,
        opex,
        wasteValue,
        grossProfit,
        netProfit,
        grossMarginPct,
        laborRatioPct,
        primeCostPct,
        wastePct,
        breakEvenRevenue,
        totalBudgetSales,
        budgetVariance,
      },
      outletProfitability,
      productProfitability,
      alerts: alertRows,
      forecasts: forecastRows,
    });
  } catch (err) {
    safeError(res, 'GET /financial-control/overview error:', err);
  }
});

router.post('/financial-control/evaluate-alerts', requirePermission('financial_control.view'), async (req: AuthRequest, res) => {
  try {
    const periodCode = typeof req.body?.periodCode === 'string' && /^\d{4}-\d{2}$/.test(req.body.periodCode)
      ? req.body.periodCode
      : getCurrentPeriodCode();
    const primeThreshold = Number(req.body?.primeCostThreshold ?? 60);
    const cogsThreshold = Number(req.body?.cogsThreshold ?? 35);
    const wasteThreshold = Number(req.body?.wasteThreshold ?? 3);
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const { startDate, endDate } = getPeriodRange(periodCode);
    const [orderRows, itemRows, payrollRows, wasteRows] = await Promise.all([
      db.select().from(orders).where(and(gte(orders.createdAt, startDate), lte(orders.createdAt, endDate))),
      db.select().from(orderItems),
      db.select().from(payrollRuns).where(eq(payrollRuns.periodCode, periodCode)),
      db.select().from(wasteRecords).where(and(gte(wasteRecords.createdAt, startDate), lte(wasteRecords.createdAt, endDate))),
    ]);
    const paid = orderRows.filter((o) => ['paid', 'completed', 'preparing', 'ready'].includes(o.orderStatus));
    const paidIds = new Set(paid.map((o) => o.id));
    const netSales = round2(paid.reduce((s, o) => s + Number(o.subtotal) - Number(o.discountAmount), 0));
    const cogs = round2(itemRows.filter((i) => paidIds.has(i.orderId)).reduce((s, i) => s + Number(i.unitCostSnapshot ?? 0) * Number(i.quantity), 0));
    const labor = round2(payrollRows.reduce((s, p) => s + Number(p.totalGross), 0));
    const wasteVal = round2(wasteRows.reduce((s, w) => s + Number(w.estimatedValue ?? 0), 0));
    const createdAlerts = [];

    if (netSales > 0) {
      const cogsPct = round2((cogs / netSales) * 100);
      const primePct = calcPrimeCostPct(netSales, cogs, labor);
      const wastePct = round2((wasteVal / netSales) * 100);
      if (cogsPct > cogsThreshold) {
        const [a] = await db.insert(financialAlerts).values({
          companyId: company.id, periodCode, metricCode: 'cogs_pct', severity: cogsPct > cogsThreshold + 5 ? 'critical' : 'warning',
          actualValue: cogsPct.toFixed(2), thresholdValue: cogsThreshold.toFixed(2),
          message: `COGS ${cogsPct}% melebihi batas ${cogsThreshold}% pada periode ${periodCode}.`,
        }).returning();
        createdAlerts.push(a);
      }
      if (primePct > primeThreshold) {
        const [a] = await db.insert(financialAlerts).values({
          companyId: company.id, periodCode, metricCode: 'prime_cost_pct', severity: primePct > primeThreshold + 5 ? 'critical' : 'warning',
          actualValue: primePct.toFixed(2), thresholdValue: primeThreshold.toFixed(2),
          message: `Prime Cost ${primePct}% melebihi batas sehat ${primeThreshold}% pada periode ${periodCode}.`,
        }).returning();
        createdAlerts.push(a);
      }
      if (wastePct > wasteThreshold) {
        const [a] = await db.insert(financialAlerts).values({
          companyId: company.id, periodCode, metricCode: 'waste_pct', severity: 'warning',
          actualValue: wastePct.toFixed(2), thresholdValue: wasteThreshold.toFixed(2),
          message: `Rasio waste ${wastePct}% melebihi target ${wasteThreshold}% pada periode ${periodCode}.`,
        }).returning();
        createdAlerts.push(a);
      }
    }
    res.json({ evaluatedPeriod: periodCode, netSales, alertsCreated: createdAlerts.length, alerts: createdAlerts });
  } catch (err) {
    safeError(res, 'POST /financial-control/evaluate-alerts error:', err);
  }
});

router.patch('/financial-control/alerts/:id', requirePermission('financial_control.view'), async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  const status = req.body?.status === 'resolved' ? 'resolved' : 'acknowledged';
  try {
    const [updated] = await db.update(financialAlerts).set({
      status,
      resolvedBy: req.appUser!.id,
      resolvedAt: new Date(),
    }).where(eq(financialAlerts.id, id)).returning();
    if (!updated) { res.status(404).json({ error: 'Alert tidak ditemukan.' }); return; }
    res.json(updated);
  } catch (err) {
    safeError(res, 'PATCH /financial-control/alerts/:id error:', err);
  }
});

router.post('/financial-control/forecasts', requirePermission('financial_control.view'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    periodCode: z.string().regex(/^\d{4}-\d{2}$/),
    outletId: z.number().int().positive().nullable().optional(),
    projectedRevenue: z.number().min(0),
    projectedCogs: z.number().min(0),
    projectedLabor: z.number().min(0),
    projectedOpex: z.number().min(0),
    assumptionNote: z.string().max(400).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Data proyeksi finansial tidak valid.' }); return; }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const netCash = round2(parsed.data.projectedRevenue - parsed.data.projectedCogs - parsed.data.projectedLabor - parsed.data.projectedOpex);
    const [created] = await db.insert(financialForecasts).values({
      companyId: company.id,
      outletId: parsed.data.outletId ?? null,
      periodCode: parsed.data.periodCode,
      projectedRevenue: round2(parsed.data.projectedRevenue).toFixed(2),
      projectedCogs: round2(parsed.data.projectedCogs).toFixed(2),
      projectedLabor: round2(parsed.data.projectedLabor).toFixed(2),
      projectedOpex: round2(parsed.data.projectedOpex).toFixed(2),
      projectedNetCashFlow: netCash.toFixed(2),
      assumptionNote: parsed.data.assumptionNote ?? null,
      createdBy: req.appUser!.id,
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /financial-control/forecasts error:', err);
  }
});

// ============================================================
// 4. M16 SERVICE CHARGE POOLS
// ============================================================
router.get('/payroll/service-charges', requirePermission('payroll.view'), async (_req, res) => {
  try {
    const rows = await db.select().from(serviceChargePools).orderBy(desc(serviceChargePools.createdAt));
    res.json({ pools: rows });
  } catch (err) {
    safeError(res, 'GET /payroll/service-charges error:', err);
  }
});

router.post('/payroll/service-charges', requirePermission('payroll.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    outletId: z.number().int().positive(),
    periodCode: z.string().regex(/^\d{4}-\d{2}$/),
    totalCollected: z.number().positive(),
    employeeCount: z.number().int().positive(),
    notes: z.string().max(300).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Data service charge tidak valid.' }); return; }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const { amountPerEmployee } = calcServiceChargeSplit(parsed.data.totalCollected, parsed.data.employeeCount);
    const [created] = await db.insert(serviceChargePools).values({
      companyId: company.id,
      outletId: parsed.data.outletId,
      periodCode: parsed.data.periodCode,
      totalCollected: round2(parsed.data.totalCollected).toFixed(2),
      employeeCount: parsed.data.employeeCount,
      amountPerEmployee: amountPerEmployee.toFixed(2),
      status: 'draft',
      notes: parsed.data.notes ?? '[VALIDASI] Periksa aturan pembagian service charge internal.',
      createdBy: req.appUser!.id,
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /payroll/service-charges error:', err);
  }
});

// ============================================================
// 5. M18–M20 LOYALTY & PROMOTION RULES
// ============================================================
router.get('/crm/rules', requirePermission('crm.view'), async (_req, res) => {
  try {
    const [loyalty, promotions] = await Promise.all([
      db.select().from(loyaltyRules).orderBy(loyaltyRules.code),
      db.select().from(promotionRules).orderBy(desc(promotionRules.createdAt)),
    ]);
    res.json({ loyaltyRules: loyalty, promotionRules: promotions });
  } catch (err) {
    safeError(res, 'GET /crm/rules error:', err);
  }
});

router.post('/crm/promotion-rules', requirePermission('marketing.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    code: z.string().min(2).max(40),
    name: z.string().min(2).max(150),
    ruleType: z.enum(['discount_pct', 'discount_fixed', 'bundle', 'bogo']),
    discountValue: z.number().min(0),
    minOrderAmount: z.number().min(0).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    maxMarginDropPct: z.number().min(0).max(100).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Aturan promo tidak valid.' }); return; }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const [created] = await db.insert(promotionRules).values({
      companyId: company.id,
      code: parsed.data.code.trim().toUpperCase(),
      name: parsed.data.name.trim(),
      ruleType: parsed.data.ruleType,
      discountValue: round2(parsed.data.discountValue).toFixed(2),
      minOrderAmount: round2(parsed.data.minOrderAmount ?? 0).toFixed(2),
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      maxMarginDropPct: round2(parsed.data.maxMarginDropPct ?? 15).toFixed(2),
      createdBy: req.appUser!.id,
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /crm/promotion-rules error:', err);
  }
});

// ============================================================
// 6. M21 SALES CHANNEL MANAGEMENT
// ============================================================
router.get('/channels', requirePermission('channels.manage'), async (_req, res) => {
  try {
    const [channels, mappings, productRows] = await Promise.all([
      db.select().from(salesChannels).orderBy(salesChannels.code),
      db.select().from(channelProductMappings),
      db.select({ id: products.id, sku: products.sku, name: products.name, sellingPrice: products.sellingPrice }).from(products),
    ]);
    const enriched = channels.map((ch) => {
      const chMaps = mappings.filter((m) => m.channelId === ch.id);
      const sampleNet = chMaps.length > 0
        ? chMaps.map((m) => {
            const p = productRows.find((pr) => pr.id === m.productId);
            const { commissionAmount, netRevenue } = calcChannelNetRevenue(Number(m.channelPrice), Number(ch.commissionPct));
            return {
              ...m,
              productName: p?.name ?? '-',
              sku: p?.sku ?? '-',
              commissionAmount,
              netRevenue,
              netMarginPct: calcGrossMarginPct(netRevenue, 0),
            };
          })
        : [];
      return { ...ch, mappedCount: chMaps.length, mappings: sampleNet };
    });
    res.json({ channels: enriched, products: productRows });
  } catch (err) {
    safeError(res, 'GET /channels error:', err);
  }
});

router.post('/channels', requirePermission('channels.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    code: z.string().min(2).max(40),
    name: z.string().min(2).max(120),
    channelType: z.enum(['direct', 'delivery', 'social', 'corporate']),
    commissionPct: z.number().min(0).max(80),
    markupPct: z.number().min(0).max(100),
    adapterStatus: z.enum(['manual', 'webhook_ready', 'connected']).optional(),
    notes: z.string().max(300).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Data kanal penjualan tidak valid.' }); return; }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const [created] = await db.insert(salesChannels).values({
      companyId: company.id,
      code: parsed.data.code.trim().toUpperCase(),
      name: parsed.data.name.trim(),
      channelType: parsed.data.channelType,
      commissionPct: round2(parsed.data.commissionPct).toFixed(2),
      markupPct: round2(parsed.data.markupPct).toFixed(2),
      adapterStatus: parsed.data.adapterStatus ?? 'manual',
      notes: parsed.data.notes ?? null,
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /channels error:', err);
  }
});

router.post('/channels/mappings', requirePermission('channels.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    channelId: z.number().int().positive(),
    productId: z.number().int().positive(),
    channelPrice: z.number().positive(),
    externalSku: z.string().max(60).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Mapping produk kanal tidak valid.' }); return; }
  try {
    const [row] = await db.insert(channelProductMappings).values({
      channelId: parsed.data.channelId,
      productId: parsed.data.productId,
      channelPrice: round2(parsed.data.channelPrice).toFixed(2),
      externalSku: parsed.data.externalSku ?? null,
      isListed: true,
    }).onConflictDoUpdate({
      target: [channelProductMappings.channelId, channelProductMappings.productId],
      set: {
        channelPrice: round2(parsed.data.channelPrice).toFixed(2),
        externalSku: parsed.data.externalSku ?? null,
        updatedAt: new Date(),
      },
    }).returning();
    res.status(201).json(row);
  } catch (err) {
    safeError(res, 'POST /channels/mappings error:', err);
  }
});

// ============================================================
// 7. M17 TRAINING & COMPETENCY
// ============================================================
router.get('/training/overview', requirePermission('training.manage'), async (_req, res) => {
  try {
    const [programs, enrollments, empRows] = await Promise.all([
      db.select().from(trainingPrograms).orderBy(trainingPrograms.code),
      db.select().from(trainingEnrollments).orderBy(desc(trainingEnrollments.createdAt)),
      db.select({ id: employees.id, employeeCode: employees.employeeCode, fullName: employees.fullName }).from(employees),
    ]);
    const passed = enrollments.filter((e) => e.status === 'passed').length;
    res.json({
      programs,
      enrollments: enrollments.map((e) => ({
        ...e,
        programTitle: programs.find((p) => p.id === e.programId)?.title ?? '-',
        employeeName: empRows.find((em) => em.id === e.employeeId)?.fullName ?? '-',
      })),
      employees: empRows,
      summary: {
        totalPrograms: programs.length,
        totalEnrollments: enrollments.length,
        passedCount: passed,
        completionRatePct: enrollments.length > 0 ? round2((passed / enrollments.length) * 100) : 0,
      },
    });
  } catch (err) {
    safeError(res, 'GET /training/overview error:', err);
  }
});

router.post('/training/programs', requirePermission('training.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    code: z.string().min(2).max(40),
    title: z.string().min(2).max(160),
    category: z.enum(['barista', 'service', 'food_safety', 'management', 'pos']),
    durationHours: z.number().positive().max(200),
    passingScore: z.number().int().min(1).max(100),
    validityMonths: z.number().int().min(1).max(60).optional(),
    description: z.string().max(400).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Data program training tidak valid.' }); return; }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const [created] = await db.insert(trainingPrograms).values({
      companyId: company.id,
      code: parsed.data.code.trim().toUpperCase(),
      title: parsed.data.title.trim(),
      category: parsed.data.category,
      durationHours: parsed.data.durationHours.toFixed(1),
      passingScore: parsed.data.passingScore,
      validityMonths: parsed.data.validityMonths ?? 12,
      description: parsed.data.description ?? null,
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /training/programs error:', err);
  }
});

router.post('/training/enrollments', requirePermission('training.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    programId: z.number().int().positive(),
    employeeId: z.number().int().positive(),
    notes: z.string().max(300).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Data peserta training tidak valid.' }); return; }
  try {
    const [created] = await db.insert(trainingEnrollments).values({
      programId: parsed.data.programId,
      employeeId: parsed.data.employeeId,
      status: 'assigned',
      notes: parsed.data.notes ?? null,
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /training/enrollments error:', err);
  }
});

router.patch('/training/enrollments/:id', requirePermission('training.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  const score = Number(req.body?.score);
  if (!Number.isFinite(score) || score < 0 || score > 100) {
    res.status(400).json({ error: 'Skor harus di antara 0–100.' });
    return;
  }
  try {
    const [enrollment] = await db.select().from(trainingEnrollments).where(eq(trainingEnrollments.id, id));
    if (!enrollment) { res.status(404).json({ error: 'Data enrollment tidak ditemukan.' }); return; }
    const [program] = await db.select().from(trainingPrograms).where(eq(trainingPrograms.id, enrollment.programId));
    const passed = score >= (program?.passingScore ?? 80);
    const today = new Date().toISOString().slice(0, 10);
    const certNo = passed ? `CERT-${program?.code ?? 'TRN'}-${enrollment.id}` : null;
    const [updated] = await db.update(trainingEnrollments).set({
      score: Math.round(score),
      status: passed ? 'passed' : 'failed',
      completedDate: today,
      certificateNo: certNo,
    }).where(eq(trainingEnrollments.id, id)).returning();
    res.json(updated);
  } catch (err) {
    safeError(res, 'PATCH /training/enrollments/:id error:', err);
  }
});

// ============================================================
// 8. M26 FRANCHISE MANAGEMENT
// ============================================================
router.get('/franchise/overview', requirePermission('franchise.manage'), async (_req, res) => {
  try {
    const [partners, royalties, outletRows] = await Promise.all([
      db.select().from(franchisePartners).orderBy(desc(franchisePartners.createdAt)),
      db.select().from(franchiseRoyalties).orderBy(desc(franchiseRoyalties.createdAt)),
      db.select({ id: outlets.id, code: outlets.code, name: outlets.name }).from(outlets).where(isNull(outlets.deletedAt)),
    ]);
    res.json({
      partners,
      royalties: royalties.map((r) => ({
        ...r,
        partnerName: partners.find((p) => p.id === r.partnerId)?.partnerName ?? '-',
      })),
      outlets: outletRows,
      summary: {
        activePartners: partners.filter((p) => p.status === 'active').length,
        totalInitialFees: round2(partners.reduce((s, p) => s + Number(p.initialFee), 0)),
        totalRoyaltyDue: round2(royalties.filter((r) => r.status !== 'paid').reduce((s, r) => s + Number(r.totalDue), 0)),
      },
    });
  } catch (err) {
    safeError(res, 'GET /franchise/overview error:', err);
  }
});

router.post('/franchise/partners', requirePermission('franchise.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    partnerCode: z.string().min(2).max(40),
    partnerName: z.string().min(2).max(160),
    outletId: z.number().int().positive().nullable().optional(),
    contactPhone: z.string().max(40).optional(),
    agreementRef: z.string().max(100).optional(),
    initialFee: z.number().min(0),
    royaltyPct: z.number().min(0).max(50),
    marketingFeePct: z.number().min(0).max(20),
    startDate: z.string().optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Data mitra franchise tidak valid.' }); return; }
  try {
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }
    const [created] = await db.insert(franchisePartners).values({
      companyId: company.id,
      partnerCode: parsed.data.partnerCode.trim().toUpperCase(),
      partnerName: parsed.data.partnerName.trim(),
      outletId: parsed.data.outletId ?? null,
      contactPhone: parsed.data.contactPhone ?? null,
      agreementRef: parsed.data.agreementRef ?? null,
      initialFee: round2(parsed.data.initialFee).toFixed(2),
      royaltyPct: round2(parsed.data.royaltyPct).toFixed(2),
      marketingFeePct: round2(parsed.data.marketingFeePct).toFixed(2),
      startDate: parsed.data.startDate ?? new Date().toISOString().slice(0, 10),
      status: 'active',
    }).returning();
    await logAudit({ userId: req.appUser!.id, userEmail: req.appUser!.email, action: 'create', entity: 'franchise_partners', entityId: created.id, newValue: created });
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /franchise/partners error:', err);
  }
});

router.post('/franchise/royalties/calculate', requirePermission('franchise.manage'), async (req: AuthRequest, res) => {
  const parsed = z.object({
    partnerId: z.number().int().positive(),
    periodCode: z.string().regex(/^\d{4}-\d{2}$/),
    grossSalesOverride: z.number().min(0).optional(),
  }).safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Parameter kalkulasi royalti tidak valid.' }); return; }
  try {
    const [partner] = await db.select().from(franchisePartners).where(eq(franchisePartners.id, parsed.data.partnerId));
    if (!partner) { res.status(404).json({ error: 'Mitra franchise tidak ditemukan.' }); return; }

    let grossSalesBase = parsed.data.grossSalesOverride ?? 0;
    if (parsed.data.grossSalesOverride === undefined && partner.outletId) {
      const { startDate, endDate } = getPeriodRange(parsed.data.periodCode);
      const oOrders = await db.select().from(orders).where(and(
        eq(orders.outletId, partner.outletId),
        gte(orders.createdAt, startDate),
        lte(orders.createdAt, endDate)
      ));
      grossSalesBase = round2(oOrders.filter((o) => ['paid', 'completed'].includes(o.orderStatus)).reduce((s, o) => s + Number(o.subtotal), 0));
    }

    const calc = calcFranchiseRoyalty(grossSalesBase, Number(partner.royaltyPct), Number(partner.marketingFeePct));
    const [created] = await db.insert(franchiseRoyalties).values({
      partnerId: partner.id,
      periodCode: parsed.data.periodCode,
      grossSalesBase: round2(grossSalesBase).toFixed(2),
      royaltyAmount: calc.royaltyAmount.toFixed(2),
      marketingFeeAmount: calc.marketingFeeAmount.toFixed(2),
      totalDue: calc.totalDue.toFixed(2),
      status: 'draft',
    }).returning();
    res.status(201).json(created);
  } catch (err) {
    safeError(res, 'POST /franchise/royalties/calculate error:', err);
  }
});

router.patch('/franchise/royalties/:id/status', requirePermission('franchise.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  const status = req.body?.status;
  if (!['draft', 'invoiced', 'paid'].includes(status)) { res.status(400).json({ error: 'Status tidak valid.' }); return; }
  try {
    const [updated] = await db.update(franchiseRoyalties).set({ status }).where(eq(franchiseRoyalties.id, id)).returning();
    if (!updated) { res.status(404).json({ error: 'Royalti tidak ditemukan.' }); return; }
    res.json(updated);
  } catch (err) {
    safeError(res, 'PATCH /franchise/royalties/:id/status error:', err);
  }
});

// ============================================================
// 9. PHASE 5 — FORECASTING, REORDER, PREDICTIVE MAINTENANCE,
//    AUTOMATION ENGINE & DATA-DRIVEN BUSINESS QUERY
// ============================================================
router.get('/advanced/overview', requirePermission('forecast.view'), async (_req, res) => {
  try {
    const [
      forecasts,
      productRows,
      ingRows,
      balRows,
      eqRows,
      ticketRows,
      rules,
      logs,
    ] = await Promise.all([
      db.select().from(demandForecasts).orderBy(desc(demandForecasts.createdAt)).limit(50),
      db.select({ id: products.id, sku: products.sku, name: products.name }).from(products),
      db.select().from(ingredients),
      db.select().from(inventoryBalances),
      db.select().from(equipmentItems),
      db.select().from(maintenanceTickets).orderBy(desc(maintenanceTickets.createdAt)).limit(50),
      db.select().from(automationRules).orderBy(automationRules.code),
      db.select().from(automationLogs).orderBy(desc(automationLogs.executedAt)).limit(30),
    ]);

    // Intelligent Reorder Suggestions from real inventory balances & thresholds
    const reorderSuggestions = ingRows.map((ing) => {
      const current = round2(balRows.filter((b) => b.ingredientId === ing.id).reduce((s, b) => s + Number(b.currentQty), 0));
      const minStock = Number(ing.minimumStock);
      const maxStock = Number(ing.maxStock ?? 0);
      const estDaily = minStock > 0 ? round2(minStock / 7) : 0; // conservative baseline until 30d history accumulates
      const suggestion = calcReorderSuggestion({
        currentStock: current,
        minStock,
        maxStock,
        dailyConsumption: estDaily,
        leadTimeDays: 3,
      });
      return {
        ingredientId: ing.id,
        sku: ing.code,
        name: ing.name,
        currentStock: current,
        minStock,
        ...suggestion,
      };
    }).sort((a, b) => Number(b.shouldReorder) - Number(a.shouldReorder));

    // Predictive Maintenance health score based on real ticket counts & maintenance schedule
    const equipmentHealth = eqRows.map((eqItem) => {
      const openTickets = ticketRows.filter((t) => t.equipmentId === eqItem.id && t.status !== 'completed' && t.status !== 'closed').length;
      const totalTickets = ticketRows.filter((t) => t.equipmentId === eqItem.id).length;
      const healthScore = Math.max(10, 100 - openTickets * 25 - Math.min(30, totalTickets * 5));
      const riskLevel = healthScore < 50 ? 'high' : healthScore < 80 ? 'medium' : 'low';
      return {
        id: eqItem.id,
        code: eqItem.code,
        name: eqItem.name,
        category: eqItem.category,
        status: eqItem.status,
        openTickets,
        totalTickets,
        healthScore,
        riskLevel,
      };
    });

    res.json({
      forecasts: forecasts.map((f) => ({
        ...f,
        productName: productRows.find((p) => p.id === f.productId)?.name ?? 'Semua Produk',
      })),
      products: productRows,
      reorderSuggestions,
      equipmentHealth,
      automationRules: rules,
      automationLogs: logs.map((l) => ({
        ...l,
        ruleName: rules.find((r) => r.id === l.ruleId)?.name ?? '-',
      })),
    });
  } catch (err) {
    safeError(res, 'GET /advanced/overview error:', err);
  }
});

router.post('/advanced/forecasts/generate', requirePermission('forecast.view'), async (req: AuthRequest, res) => {
  try {
    const periodCode = typeof req.body?.periodCode === 'string' && /^\d{4}-\d{2}$/.test(req.body.periodCode)
      ? req.body.periodCode
      : getCurrentPeriodCode();
    const growthFactor = Math.max(0.5, Math.min(2.5, Number(req.body?.growthFactor ?? 1.05)));
    const [company] = await db.select().from(companies).limit(1);
    if (!company) { res.status(400).json({ error: 'Company belum tersedia.' }); return; }

    const [productRows, allItems] = await Promise.all([
      db.select().from(products),
      db.select().from(orderItems),
    ]);

    const created = [];
    for (const p of productRows) {
      const totalQty = allItems.filter((i) => i.productId === p.id).reduce((s, i) => s + Number(i.quantity), 0);
      const avgMonthly = round2(totalQty);
      const projected = calcMovingAverageForecast([avgMonthly], growthFactor);
      const [row] = await db.insert(demandForecasts).values({
        companyId: company.id,
        productId: p.id,
        periodCode,
        method: 'moving_average',
        historicalAvgQty: avgMonthly.toFixed(2),
        forecastQty: projected.toFixed(2),
        note: totalQty > 0
          ? `Dihitung dari histori penjualan × faktor pertumbuhan ${growthFactor}.`
          : 'Belum ada histori transaksi cukup (butuh data riil penjualan).',
        createdBy: req.appUser!.id,
      }).returning();
      created.push(row);
    }
    res.status(201).json({ generated: created.length, forecasts: created });
  } catch (err) {
    safeError(res, 'POST /advanced/forecasts/generate error:', err);
  }
});

router.patch('/advanced/automation/rules/:id/toggle', requirePermission('automation.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  try {
    const [existing] = await db.select().from(automationRules).where(eq(automationRules.id, id));
    if (!existing) { res.status(404).json({ error: 'Aturan otomasi tidak ditemukan.' }); return; }
    const [updated] = await db.update(automationRules).set({ isEnabled: !existing.isEnabled }).where(eq(automationRules.id, id)).returning();
    res.json(updated);
  } catch (err) {
    safeError(res, 'PATCH /advanced/automation/rules/:id/toggle error:', err);
  }
});

router.post('/advanced/automation/rules/:id/run', requirePermission('automation.manage'), async (req: AuthRequest, res) => {
  const id = Number(req.params['id']);
  try {
    const [rule] = await db.select().from(automationRules).where(eq(automationRules.id, id));
    if (!rule) { res.status(404).json({ error: 'Aturan otomasi tidak ditemukan.' }); return; }
    if (!rule.isEnabled) {
      const [log] = await db.insert(automationLogs).values({
        ruleId: rule.id, status: 'skipped', summary: 'Aturan sedang nonaktif.', itemsFlagged: 0, executedBy: req.appUser!.id,
      }).returning();
      res.json({ rule, log });
      return;
    }

    let flagged = 0;
    let summary = '';
    if (rule.triggerType === 'low_stock') {
      const [ings, bals] = await Promise.all([db.select().from(ingredients), db.select().from(inventoryBalances)]);
      const low = ings.filter((i) => {
        const qty = bals.filter((b) => b.ingredientId === i.id).reduce((s, b) => s + Number(b.currentQty), 0);
        return qty <= Number(i.minimumStock);
      });
      flagged = low.length;
      summary = flagged > 0 ? `${flagged} bahan berada di bawah stok minimum.` : 'Seluruh stok bahan aman di atas batas minimum.';
    } else if (rule.triggerType === 'waste_spike') {
      const wRows = await db.select().from(wasteRecords);
      const totalWaste = round2(wRows.reduce((s, w) => s + Number(w.estimatedValue ?? 0), 0));
      flagged = totalWaste > Number(rule.thresholdValue) ? 1 : 0;
      summary = `Total waste tercatat Rp${totalWaste.toLocaleString('id-ID')} (batas Rp${Number(rule.thresholdValue).toLocaleString('id-ID')}).`;
    } else if (rule.triggerType === 'prime_cost_high') {
      const [{ cnt }] = await db.select({ cnt: sql<number>`count(*)::int` }).from(financialAlerts).where(eq(financialAlerts.status, 'open'));
      flagged = cnt;
      summary = `Terdapat ${cnt} alert finansial berstatus terbuka.`;
    } else {
      summary = `Pemeriksaan aturan ${rule.name} selesai dijalankan.`;
    }

    if (flagged > 0 && rule.actionType === 'notification') {
      await db.insert(notifications).values({
        severity: 'warning',
        category: 'automation',
        title: `Otomasi: ${rule.name}`,
        message: summary,
        refType: 'automation_rule',
        refId: String(rule.id),
      });
    }

    await db.update(automationRules).set({ lastRunAt: new Date() }).where(eq(automationRules.id, rule.id));
    const [log] = await db.insert(automationLogs).values({
      ruleId: rule.id, status: 'success', summary, itemsFlagged: flagged, executedBy: req.appUser!.id,
    }).returning();
    res.json({ rule, log });
  } catch (err) {
    safeError(res, 'POST /advanced/automation/rules/:id/run error:', err);
  }
});

// Safe, deterministic Natural Language-style Business Query grounded strictly in live DB data
router.post('/advanced/business-query', requirePermission('bi.view'), async (req, res) => {
  const queryText = typeof req.body?.query === 'string' ? req.body.query.trim().toLowerCase() : '';
  if (!queryText) {
    res.status(400).json({ error: 'Masukkan pertanyaan bisnis terlebih dahulu.' });
    return;
  }
  try {
    const periodCode = getCurrentPeriodCode();
    const { startDate, endDate } = getPeriodRange(periodCode);
    const [orderRows, itemRows, prodRows, outletRows, wasteRows, ingRows, balRows, payrollRows] = await Promise.all([
      db.select().from(orders).where(and(gte(orders.createdAt, startDate), lte(orders.createdAt, endDate))),
      db.select().from(orderItems),
      db.select().from(products),
      db.select().from(outlets).where(isNull(outlets.deletedAt)),
      db.select().from(wasteRecords),
      db.select().from(ingredients),
      db.select().from(inventoryBalances),
      db.select().from(payrollRuns).where(eq(payrollRuns.periodCode, periodCode)),
    ]);

    const paid = orderRows.filter((o) => ['paid', 'completed', 'preparing', 'ready'].includes(o.orderStatus));
    const paidIds = new Set(paid.map((o) => o.id));
    const netSales = round2(paid.reduce((s, o) => s + Number(o.subtotal) - Number(o.discountAmount), 0));
    const cogs = round2(itemRows.filter((i) => paidIds.has(i.orderId)).reduce((s, i) => s + Number(i.unitCostSnapshot ?? 0) * Number(i.quantity), 0));
    const labor = round2(payrollRows.reduce((s, p) => s + Number(p.totalGross), 0));

    let answer = '';
    let source = '';

    if (queryText.includes('omzet') || queryText.includes('penjualan') || queryText.includes('revenue')) {
      answer = `Omzet bersih periode ${periodCode} adalah Rp${netSales.toLocaleString('id-ID')} dari ${paid.length} transaksi lunas across ${outletRows.length} outlet aktif.`;
      source = 'orders';
    } else if (queryText.includes('margin') || queryText.includes('outlet')) {
      const ranked = outletRows.map((o) => {
        const oOrders = paid.filter((ord) => ord.outletId === o.id);
        const ids = new Set(oOrders.map((ord) => ord.id));
        const sales = round2(oOrders.reduce((s, ord) => s + Number(ord.subtotal) - Number(ord.discountAmount), 0));
        const cost = round2(itemRows.filter((i) => ids.has(i.orderId)).reduce((s, i) => s + Number(i.unitCostSnapshot ?? 0) * Number(i.quantity), 0));
        return { name: o.name, sales, marginPct: calcGrossMarginPct(sales, cost) };
      }).sort((a, b) => a.marginPct - b.marginPct);
      const lowest = ranked[0];
      answer = lowest
        ? `Outlet dengan margin terendah periode ${periodCode} adalah ${lowest.name} (${lowest.marginPct}%, omzet Rp${lowest.sales.toLocaleString('id-ID')}).`
        : 'Belum ada data outlet aktif.';
      source = 'outlets + orders + order_items';
    } else if (queryText.includes('prime') || queryText.includes('labor') || queryText.includes('gaji')) {
      const primePct = calcPrimeCostPct(netSales, cogs, labor);
      answer = `Prime Cost periode ${periodCode}: ${primePct}% (COGS Rp${cogs.toLocaleString('id-ID')} + Payroll Rp${labor.toLocaleString('id-ID')} terhadap omzet Rp${netSales.toLocaleString('id-ID')}).`;
      source = 'orders + order_items + payroll_runs';
    } else if (queryText.includes('waste') || queryText.includes('rusak') || queryText.includes('buang')) {
      const totalWaste = round2(wasteRows.reduce((s, w) => s + Number(w.estimatedValue ?? 0), 0));
      answer = `Total catatan waste yang tersimpan: ${wasteRows.length} kejadian dengan nilai total Rp${totalWaste.toLocaleString('id-ID')}.`;
      source = 'waste_records';
    } else if (queryText.includes('stok') || queryText.includes('bahan') || queryText.includes('reorder')) {
      const low = ingRows.filter((i) => balRows.filter((b) => b.ingredientId === i.id).reduce((s, b) => s + Number(b.currentQty), 0) <= Number(i.minimumStock));
      answer = low.length > 0
        ? `Ada ${low.length} bahan pada/di bawah stok minimum: ${low.slice(0, 5).map((l) => l.name).join(', ')}.`
        : `Seluruh ${ingRows.length} bahan baku berada di atas batas stok minimum.`;
      source = 'ingredients + inventory_balances';
    } else if (queryText.includes('produk') || queryText.includes('menu') || queryText.includes('laris')) {
      const counts = new Map<number, number>();
      for (const i of itemRows) {
        if (!paidIds.has(i.orderId)) continue;
        counts.set(i.productId, (counts.get(i.productId) ?? 0) + Number(i.quantity));
      }
      const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      const bestName = best ? prodRows.find((p) => p.id === best[0])?.name ?? '-' : null;
      answer = bestName
        ? `Produk terlaris periode ${periodCode} adalah ${bestName} (${best![1]} unit terjual).`
        : `Belum ada transaksi lunas pada periode ${periodCode} untuk menentukan produk terlaris.`;
      source = 'order_items + products';
    } else {
      answer = `Ringkasan aktual periode ${periodCode}: Omzet Rp${netSales.toLocaleString('id-ID')}, COGS Rp${cogs.toLocaleString('id-ID')}, Gross Margin ${calcGrossMarginPct(netSales, cogs)}%, ${paid.length} order lunas, ${ingRows.length} bahan master.`;
      source = 'orders + order_items + ingredients';
    }

    res.json({ query: req.body.query, periodCode, source, answer, generatedAt: new Date().toISOString() });
  } catch (err) {
    safeError(res, 'POST /advanced/business-query error:', err);
  }
});

export default router;
