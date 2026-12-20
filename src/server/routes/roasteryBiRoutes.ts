import { Router } from 'express';
import { and, asc, desc, eq, gte, inArray, isNull, lte } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  attendanceRecords,
  customers,
  employees,
  expenseTransactions,
  greenBeanLots,
  ingredients,
  inventoryBatches,
  kpiDefinitions,
  marketingCampaigns,
  orders,
  outletBudgets,
  outlets,
  payrollRuns,
  productionOrders,
  roastBatches,
  roastProfiles,
  stockLedger,
  suppliers,
  warehouses,
  wasteRecords,
} from '../../db/schema.ts';
import { type AuthRequest, canAccessOutlet, requirePermission } from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import { roundMoney, roundQty, toNum } from '../costing.ts';
import {
  generateDocNumber,
  getDefaultCompanyId,
  getOutletNameMap,
  getUserNameMap,
  todayDateStr,
} from '../workflow.ts';

const router = Router();

// ============================================================
// ROASTERY MANAGEMENT
// ============================================================

router.get('/roastery/overview', requirePermission('roastery.manage'), async (_req, res) => {
  try {
    const [lots, profiles, batches, supRows, whRows, ingRows] = await Promise.all([
      db.select().from(greenBeanLots).orderBy(desc(greenBeanLots.createdAt)),
      db.select().from(roastProfiles).orderBy(asc(roastProfiles.code)),
      db.select().from(roastBatches).orderBy(desc(roastBatches.roastDate), desc(roastBatches.id)).limit(100),
      db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers),
      db.select({ id: warehouses.id, name: warehouses.name }).from(warehouses),
      db.select({ id: ingredients.id, name: ingredients.name, code: ingredients.code }).from(ingredients).where(isNull(ingredients.deletedAt)),
    ]);

    const supMap = new Map(supRows.map((s) => [s.id, s.name]));
    const whMap = new Map(whRows.map((w) => [w.id, w.name]));
    const ingMap = new Map(ingRows.map((i) => [i.id, i.name]));
    const lotMap = new Map(lots.map((l) => [l.id, l]));
    const prfMap = new Map(profiles.map((p) => [p.id, p.name]));
    const userMap = await getUserNameMap();

    const totalGreenKg = roundQty(lots.reduce((s, l) => s + toNum(l.remainingWeightKg), 0));
    const avgLossPct = batches.length
      ? roundMoney(batches.reduce((s, b) => s + toNum(b.weightLossPct), 0) / batches.length)
      : 0;
    const avgYieldPct = batches.length
      ? roundMoney(batches.reduce((s, b) => s + toNum(b.roastYieldPct), 0) / batches.length)
      : 0;

    res.json({
      summary: {
        activeLots: lots.filter((l) => l.status === 'available').length,
        totalGreenKg,
        totalBatches: batches.length,
        avgLossPct,
        avgYieldPct,
      },
      lots: lots.map((l) => ({
        ...l,
        supplierName: l.supplierId ? (supMap.get(l.supplierId) ?? '-') : '-',
        warehouseName: l.warehouseId ? (whMap.get(l.warehouseId) ?? '-') : '-',
      })),
      profiles,
      batches: batches.map((b) => ({
        ...b,
        lotNumber: lotMap.get(b.greenBeanLotId)?.lotNumber ?? '-',
        origin: lotMap.get(b.greenBeanLotId)?.origin ?? '-',
        profileName: prfMap.get(b.profileId) ?? '-',
        outputIngredientName: b.outputIngredientId ? (ingMap.get(b.outputIngredientId) ?? '-') : '-',
        roastedByName: userMap.get(b.roastedBy) ?? '-',
      })),
      options: { suppliers: supRows, warehouses: whRows, ingredients: ingRows },
    });
  } catch (err) {
    console.error('GET /roastery/overview error:', err);
    res.status(500).json({ error: 'Gagal memuat data roastery.' });
  }
});

router.post('/roastery/lots', requirePermission('roastery.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { lotNumber, origin, variety, process, supplierId, warehouseId, initialWeightKg, costPerKg, moisturePct, receivedDate, notes } =
      req.body ?? {};
    const wt = roundQty(toNum(initialWeightKg));
    const cost = roundMoney(toNum(costPerKg));
    if (!origin || wt <= 0 || cost <= 0) {
      res.status(400).json({ error: 'Origin, berat awal (kg), dan harga per kg wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(greenBeanLots)
      .values({
        companyId,
        lotNumber: lotNumber ? String(lotNumber).trim().toUpperCase() : generateDocNumber('GBL'),
        origin: String(origin).trim(),
        variety: variety ? String(variety).trim() : null,
        process: process ? String(process).trim() : 'washed',
        supplierId: supplierId ? Number(supplierId) : null,
        warehouseId: warehouseId ? Number(warehouseId) : null,
        initialWeightKg: wt.toFixed(3),
        remainingWeightKg: wt.toFixed(3),
        costPerKg: cost.toFixed(2),
        moisturePct: moisturePct != null && moisturePct !== '' ? roundMoney(toNum(moisturePct)).toFixed(2) : null,
        receivedDate: receivedDate ? String(receivedDate) : todayDateStr(),
        status: 'available',
        notes: notes ? String(notes).trim() : null,
      })
      .returning();
    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'roastery.lot_create',
      entity: 'green_bean_lots',
      entityId: created.id,
      newValue: { lotNumber: created.lotNumber, origin: created.origin, wt },
    });
    res.status(201).json({ lot: created });
  } catch (err: any) {
    if (err?.code === '23505') {
      res.status(409).json({ error: 'Nomor lot green bean sudah digunakan.' });
      return;
    }
    console.error('POST /roastery/lots error:', err);
    res.status(500).json({ error: 'Gagal menambahkan lot green bean.' });
  }
});

router.post('/roastery/batches', requirePermission('roastery.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const {
      greenBeanLotId,
      profileId,
      outletId,
      warehouseId,
      outputIngredientId,
      roastDate,
      greenWeightKg,
      roastedWeightKg,
      durationSec,
      dropTempC,
      roastingFeeCost,
      cuppingScore,
      qcStatus,
      notes,
    } = req.body ?? {};

    const gWt = roundQty(toNum(greenWeightKg));
    const rWt = roundQty(toNum(roastedWeightKg));
    if (!greenBeanLotId || !profileId || gWt <= 0 || rWt <= 0 || rWt > gWt) {
      res.status(400).json({ error: 'Lot, profil, berat green bean, dan berat roasted (<= green) wajib valid.' });
      return;
    }

    const [lot] = await db.select().from(greenBeanLots).where(eq(greenBeanLots.id, Number(greenBeanLotId)));
    if (!lot) {
      res.status(404).json({ error: 'Lot green bean tidak ditemukan.' });
      return;
    }
    if (toNum(lot.remainingWeightKg) < gWt) {
      res.status(400).json({ error: `Sisa lot ${lot.lotNumber} tidak mencukupi (${lot.remainingWeightKg} kg).` });
      return;
    }

    const lossPct = roundMoney(((gWt - rWt) / gWt) * 100);
    const yieldPct = roundMoney((rWt / gWt) * 100);
    const fee = roundMoney(Math.max(0, toNum(roastingFeeCost)));
    const totalBatchCost = roundMoney(gWt * toNum(lot.costPerKg) + fee);
    const costPerRoastedKg = roundMoney(totalBatchCost / rWt);

    const companyId = await getDefaultCompanyId();
    const batchNumber = generateDocNumber('RST');
    const targetOutletId = outletId ? Number(outletId) : null;
    const targetWhId = warehouseId ? Number(warehouseId) : lot.warehouseId;

    const [created] = await db
      .insert(roastBatches)
      .values({
        batchNumber,
        companyId,
        outletId: targetOutletId,
        warehouseId: targetWhId,
        greenBeanLotId: lot.id,
        profileId: Number(profileId),
        outputIngredientId: outputIngredientId ? Number(outputIngredientId) : null,
        roastDate: roastDate ? String(roastDate) : todayDateStr(),
        greenWeightKg: gWt.toFixed(3),
        roastedWeightKg: rWt.toFixed(3),
        weightLossPct: lossPct.toFixed(2),
        roastYieldPct: yieldPct.toFixed(2),
        durationSec: durationSec ? Number(durationSec) : null,
        dropTempC: dropTempC != null && dropTempC !== '' ? Number(dropTempC).toFixed(1) : null,
        roastingFeeCost: fee.toFixed(2),
        totalBatchCost: totalBatchCost.toFixed(2),
        costPerRoastedKg: costPerRoastedKg.toFixed(2),
        cuppingScore: cuppingScore != null && cuppingScore !== '' ? Number(cuppingScore).toFixed(2) : null,
        qcStatus: ['pending', 'passed', 'quarantine', 'failed'].includes(qcStatus) ? qcStatus : 'passed',
        notes: notes ? String(notes).trim() : null,
        roastedBy: user.id,
      })
      .returning();

    // Deduct remaining green bean weight
    const remaining = roundQty(toNum(lot.remainingWeightKg) - gWt);
    await db
      .update(greenBeanLots)
      .set({
        remainingWeightKg: remaining.toFixed(3),
        status: remaining <= 0 ? 'depleted' : lot.status,
      })
      .where(eq(greenBeanLots.id, lot.id));

    // Optional output into inventory_batches & stock_ledger (grams = kg * 1000 for base UOM)
    if (outputIngredientId && targetWhId) {
      const outputQtyGrams = roundQty(rWt * 1000);
      await db.insert(inventoryBatches).values({
        companyId,
        warehouseId: targetWhId,
        outletId: targetOutletId,
        ingredientId: Number(outputIngredientId),
        batchNumber,
        sourceType: 'roastery',
        sourceRef: batchNumber,
        receivedDate: created.roastDate,
        initialQty: outputQtyGrams.toFixed(4),
        remainingQty: outputQtyGrams.toFixed(4),
        unitCost: roundMoney(costPerRoastedKg / 1000).toFixed(4),
        status: created.qcStatus === 'passed' ? 'available' : 'quarantine',
      });

      if (targetOutletId) {
        await db.insert(stockLedger).values({
          outletId: targetOutletId,
          warehouseId: targetWhId,
          ingredientId: Number(outputIngredientId),
          transactionType: 'production_in',
          qtyDelta: outputQtyGrams.toFixed(4),
          unitCostSnapshot: roundMoney(costPerRoastedKg / 1000).toFixed(4),
          balanceAfter: outputQtyGrams.toFixed(4),
          refType: 'roast_batch',
          refId: batchNumber,
          idempotencyKey: `RST-IN-${created.id}`,
          reason: `Output roasting ${batchNumber} (yield ${yieldPct}%)`,
          recordedBy: user.id,
        });
      }
    }

    res.status(201).json({ batch: created });
  } catch (err) {
    console.error('POST /roastery/batches error:', err);
    res.status(500).json({ error: 'Gagal mencatat batch roasting.' });
  }
});

// Keep unauthenticated probe path matching verification plan
router.get('/roastery/batches', requirePermission('roastery.manage'), async (_req, res) => {
  try {
    const rows = await db.select().from(roastBatches).orderBy(desc(roastBatches.roastDate)).limit(100);
    res.json({ batches: rows });
  } catch (err) {
    console.error('GET /roastery/batches error:', err);
    res.status(500).json({ error: 'Gagal memuat batch roasting.' });
  }
});

// ============================================================
// MULTI-OUTLET BUDGETS & BUSINESS INTELLIGENCE (M24)
// ============================================================

router.put('/bi/budgets', requirePermission('accounting.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { outletId, periodCode, salesTarget, cogsBudgetPct, laborBudgetPct, opexBudget, notes } = req.body ?? {};
    const oId = Number(outletId);
    const pCode = String(periodCode ?? todayDateStr().slice(0, 7)).trim();
    if (!oId || !/^\d{4}-\d{2}$/.test(pCode)) {
      res.status(400).json({ error: 'Outlet dan periode (YYYY-MM) wajib valid.' });
      return;
    }
    if (!canAccessOutlet(user, oId)) {
      res.status(403).json({ error: 'Outlet di luar akses Anda.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const [existing] = await db
      .select()
      .from(outletBudgets)
      .where(and(eq(outletBudgets.outletId, oId), eq(outletBudgets.periodCode, pCode)));

    const payload = {
      companyId,
      outletId: oId,
      periodCode: pCode,
      salesTarget: roundMoney(Math.max(0, toNum(salesTarget))).toFixed(2),
      cogsBudgetPct: roundMoney(Math.max(0, Math.min(100, toNum(cogsBudgetPct)))).toFixed(2),
      laborBudgetPct: roundMoney(Math.max(0, Math.min(100, toNum(laborBudgetPct)))).toFixed(2),
      opexBudget: roundMoney(Math.max(0, toNum(opexBudget))).toFixed(2),
      notes: notes ? String(notes).trim() : null,
      updatedBy: user.id,
      updatedAt: new Date(),
    };

    const [saved] = existing
      ? await db.update(outletBudgets).set(payload).where(eq(outletBudgets.id, existing.id)).returning()
      : await db.insert(outletBudgets).values(payload).returning();

    res.json({ budget: saved });
  } catch (err) {
    console.error('PUT /bi/budgets error:', err);
    res.status(500).json({ error: 'Gagal menyimpan budget outlet.' });
  }
});

router.get('/bi/dashboard', requirePermission('bi.view'), async (req: AuthRequest, res) => {
  try {
    const periodCode = req.query.periodCode ? String(req.query.periodCode) : todayDateStr().slice(0, 7);
    const [yStr, mStr] = periodCode.split('-');
    const lastDay = new Date(Number(yStr), Number(mStr), 0).getDate();
    const startDate = `${periodCode}-01`;
    const endDate = `${periodCode}-${String(lastDay).padStart(2, '0')}`;

    const [
      outletRows,
      budgetRows,
      orderRows,
      wasteRows,
      expRows,
      payrollRows,
      empRows,
      attRows,
      custRows,
      campRows,
      roastRows,
      prodRows,
      kpis,
    ] = await Promise.all([
      db.select().from(outlets).where(isNull(outlets.deletedAt)).orderBy(asc(outlets.code)),
      db.select().from(outletBudgets).where(eq(outletBudgets.periodCode, periodCode)),
      db
        .select()
        .from(orders)
        .where(and(eq(orders.orderStatus, 'paid'), gte(orders.businessDate, startDate), lte(orders.businessDate, endDate))),
      db.select().from(wasteRecords).where(and(gte(wasteRecords.wasteDate, startDate), lte(wasteRecords.wasteDate, endDate))),
      db
        .select()
        .from(expenseTransactions)
        .where(and(gte(expenseTransactions.expenseDate, startDate), lte(expenseTransactions.expenseDate, endDate))),
      db.select().from(payrollRuns).where(eq(payrollRuns.periodCode, periodCode)),
      db.select().from(employees).where(and(eq(employees.status, 'active'), isNull(employees.deletedAt))),
      db
        .select()
        .from(attendanceRecords)
        .where(and(gte(attendanceRecords.attendanceDate, startDate), lte(attendanceRecords.attendanceDate, endDate))),
      db.select().from(customers).where(eq(customers.status, 'active')),
      db.select().from(marketingCampaigns),
      db.select().from(roastBatches).where(and(gte(roastBatches.roastDate, startDate), lte(roastBatches.roastDate, endDate))),
      db.select().from(productionOrders),
      db.select().from(kpiDefinitions).orderBy(asc(kpiDefinitions.domain), asc(kpiDefinitions.code)),
    ]);

    const netSales = roundMoney(orderRows.reduce((s, o) => s + toNum(o.grandTotal) - toNum(o.taxAmount), 0));
    const grossSales = roundMoney(orderRows.reduce((s, o) => s + toNum(o.subtotal), 0));
    const totalOrders = orderRows.length;
    const totalCogs = roundMoney(orderRows.reduce((s, o) => s + toNum(o.totalRecipeCost), 0));
    const wasteValue = roundMoney(wasteRows.reduce((s, w) => s + toNum(w.estimatedValue), 0));
    const opexApproved = roundMoney(
      expRows.filter((e) => e.status === 'approved' || e.status === 'paid').reduce((s, e) => s + toNum(e.amount), 0)
    );
    const laborCost = roundMoney(payrollRows.reduce((s, r) => s + toNum(r.totalGross), 0));
    const primeCost = roundMoney(totalCogs + laborCost);
    const grossProfit = roundMoney(netSales - totalCogs);
    const grossMarginPct = netSales > 0 ? roundMoney((grossProfit / netSales) * 100) : 0;
    const foodCostPct = netSales > 0 ? roundMoney((totalCogs / netSales) * 100) : 0;
    const laborRatioPct = netSales > 0 ? roundMoney((laborCost / netSales) * 100) : 0;
    const primeCostPct = netSales > 0 ? roundMoney((primeCost / netSales) * 100) : 0;
    const operatingProfit = roundMoney(grossProfit - opexApproved - laborCost - wasteValue);

    const budgetMap = new Map(budgetRows.map((b) => [b.outletId, b]));
    const outletComparison = outletRows.map((o) => {
      const oOrders = orderRows.filter((r) => r.outletId === o.id);
      const oSales = roundMoney(oOrders.reduce((s, r) => s + toNum(r.grandTotal) - toNum(r.taxAmount), 0));
      const oCogs = roundMoney(oOrders.reduce((s, r) => s + toNum(r.totalRecipeCost), 0));
      const oWaste = roundMoney(wasteRows.filter((w) => w.outletId === o.id).reduce((s, w) => s + toNum(w.estimatedValue), 0));
      const oOpex = roundMoney(
        expRows
          .filter((e) => e.outletId === o.id && (e.status === 'approved' || e.status === 'paid'))
          .reduce((s, e) => s + toNum(e.amount), 0)
      );
      const b = budgetMap.get(o.id);
      const target = b ? toNum(b.salesTarget) : 0;
      const achievementPct = target > 0 ? roundMoney((oSales / target) * 100) : 0;
      return {
        outletId: o.id,
        code: o.code,
        name: o.name,
        orders: oOrders.length,
        netSales: oSales,
        avgTicket: oOrders.length > 0 ? roundMoney(oSales / oOrders.length) : 0,
        cogs: oCogs,
        foodCostPct: oSales > 0 ? roundMoney((oCogs / oSales) * 100) : 0,
        wasteValue: oWaste,
        opex: oOpex,
        budgetSalesTarget: target,
        budgetOpex: b ? toNum(b.opexBudget) : 0,
        achievementPct,
        cogsBudgetPct: b ? toNum(b.cogsBudgetPct) : 32,
        laborBudgetPct: b ? toNum(b.laborBudgetPct) : 22,
      };
    });

    const repeatMembers = custRows.filter((c) => c.visitCount >= 2).length;
    const totalCampaignCost = roundMoney(campRows.reduce((s, c) => s + (toNum(c.actualCost) || toNum(c.budgetAmount)), 0));
    const totalAttributedSales = roundMoney(campRows.reduce((s, c) => s + toNum(c.attributedSales), 0));
    const avgRoastYield = roastRows.length
      ? roundMoney(roastRows.reduce((s, r) => s + toNum(r.roastYieldPct), 0) / roastRows.length)
      : 0;
    const totalRoastedKg = roundQty(roastRows.reduce((s, r) => s + toNum(r.roastedWeightKg), 0));

    const outletNameMap = await getOutletNameMap();
    void outletNameMap;
    void inArray;

    res.json({
      periodCode,
      dateRange: { startDate, endDate },
      executive: {
        grossSales,
        netSales,
        totalOrders,
        avgOrderValue: totalOrders > 0 ? roundMoney(netSales / totalOrders) : 0,
        grossProfit,
        grossMarginPct,
        operatingProfit,
        primeCost,
        primeCostPct,
      },
      finance: {
        totalCogs,
        foodCostPct,
        opexApproved,
        wasteValue,
        totalBudgetSales: roundMoney(budgetRows.reduce((s, b) => s + toNum(b.salesTarget), 0)),
      },
      hr: {
        activeEmployees: empRows.length,
        attendanceLogs: attRows.length,
        lateLogs: attRows.filter((a) => (a.lateMinutes ?? 0) > 0).length,
        laborCost,
        laborRatioPct,
      },
      marketing: {
        activeMembers: custRows.length,
        repeatRatePct: custRows.length > 0 ? roundMoney((repeatMembers / custRows.length) * 100) : 0,
        totalCampaigns: campRows.length,
        totalCampaignCost,
        totalAttributedSales,
        marketingRoiPct: totalCampaignCost > 0 ? roundMoney(((totalAttributedSales - totalCampaignCost) / totalCampaignCost) * 100) : 0,
      },
      roasteryProduction: {
        roastBatchesCount: roastRows.length,
        totalRoastedKg,
        avgRoastYieldPct: avgRoastYield,
        productionOrdersCount: prodRows.length,
        completedProductionOrders: prodRows.filter((p) => p.status === 'completed').length,
      },
      outletComparison,
      kpiDefinitions: kpis,
    });
  } catch (err) {
    console.error('GET /bi/dashboard error:', err);
    res.status(500).json({ error: 'Gagal memuat dashboard Business Intelligence.' });
  }
});

export default router;
