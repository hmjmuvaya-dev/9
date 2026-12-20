import crypto from 'crypto';
import { Router } from 'express';
import { and, asc, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  cashierShifts,
  cashMovements,
  dailyClosings,
  ingredients,
  inventoryBalances,
  journalExports,
  orderItems,
  orderPayments,
  orders,
  outlets,
  stockCountItems,
  stockCounts,
  stockLedger,
  unitsOfMeasure,
  users,
  wasteRecords,
} from '../../db/schema.ts';
import { canAccessOutlet, requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import { convertToBaseQty, roundMoney, roundQty, toNum } from '../costing.ts';
import { recordStockMovement } from '../inventory.ts';

const router = Router();

function safeError(res: { status: (c: number) => { json: (b: unknown) => void } }, label: string, err: unknown) {
  console.error(label, err);
  res.status(500).json({ error: 'Terjadi kesalahan sistem saat memproses data.' });
}

function getBusinessDate(): string {
  const jakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return jakarta.toISOString().slice(0, 10);
}

// ============================================================
// INVENTORY (M09)
// ============================================================

router.get('/inventory/balances', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const outletId = Number(req.query.outletId);
    if (!Number.isInteger(outletId) || outletId <= 0) {
      res.status(400).json({ error: 'Parameter outletId wajib diisi.' });
      return;
    }
    if (!canAccessOutlet(u, outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }

    const [ingRows, balRows, uomRows] = await Promise.all([
      db.select().from(ingredients).orderBy(asc(ingredients.name)),
      db.select().from(inventoryBalances).where(eq(inventoryBalances.outletId, outletId)),
      db.select().from(unitsOfMeasure),
    ]);

    const balances = ingRows.map((ing) => {
      const bal = balRows.find((b) => b.ingredientId === ing.id);
      const uom = uomRows.find((m) => m.id === ing.baseUomId);
      const currentQty = bal ? toNum(bal.currentQty) : 0;
      const minStock = toNum(ing.minimumStock);
      const unitCost = ing.standardCost != null ? toNum(ing.standardCost) : null;
      const stockValue = unitCost != null ? roundMoney(currentQty * unitCost) : null;
      return {
        ingredientId: ing.id,
        code: ing.code,
        name: ing.name,
        uomCode: uom?.code || '-',
        baseUomId: ing.baseUomId,
        currentQty,
        minimumStock: minStock,
        isLowStock: currentQty <= minStock,
        standardCost: unitCost,
        stockValue,
      };
    });

    res.json({ balances });
  } catch (err) {
    safeError(res, 'GET /inventory/balances error:', err);
  }
});

router.get('/inventory/ledger', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const outletId = Number(req.query.outletId);
    if (!Number.isInteger(outletId) || outletId <= 0) {
      res.status(400).json({ error: 'Parameter outletId wajib diisi.' });
      return;
    }
    if (!canAccessOutlet(u, outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }

    const [rows, ingRows, uomRows, usrRows] = await Promise.all([
      db
        .select()
        .from(stockLedger)
        .where(eq(stockLedger.outletId, outletId))
        .orderBy(desc(stockLedger.createdAt))
        .limit(200),
      db.select().from(ingredients),
      db.select().from(unitsOfMeasure),
      db.select({ id: users.id, fullName: users.fullName }).from(users),
    ]);

    res.json({
      ledger: rows.map((r) => {
        const ing = ingRows.find((i) => i.id === r.ingredientId);
        const uom = uomRows.find((m) => m.id === ing?.baseUomId);
        const usr = usrRows.find((x) => x.id === r.recordedBy);
        return {
          ...r,
          ingredientName: ing?.name || '-',
          ingredientCode: ing?.code || '-',
          uomCode: uom?.code || '-',
          recordedByName: usr?.fullName || 'Sistem',
        };
      }),
    });
  } catch (err) {
    safeError(res, 'GET /inventory/ledger error:', err);
  }
});

router.post('/inventory/adjust', requirePermission('inventory.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    outletId: z.number().int().positive(),
    ingredientId: z.number().int().positive(),
    transactionType: z.enum(['opening_balance', 'stock_adjustment']),
    quantity: z.number().refine((v) => v !== 0, 'Kuantitas tidak boleh 0.'),
    uomId: z.number().int().positive(),
    reason: z.string().min(3, 'Alasan wajib diisi.').max(250),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data penyesuaian tidak valid.' });
    return;
  }
  const u = req.appUser!;
  if (!canAccessOutlet(u, parsed.data.outletId)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  try {
    const baseDelta = await convertToBaseQty(parsed.data.quantity, parsed.data.uomId);
    const refId = `ADJ-${getBusinessDate().replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const result = await recordStockMovement({
      outletId: parsed.data.outletId,
      ingredientId: parsed.data.ingredientId,
      transactionType: parsed.data.transactionType,
      qtyDelta: baseDelta,
      refType: parsed.data.transactionType === 'opening_balance' ? 'opening' : 'adjustment',
      refId,
      reason: parsed.data.reason.trim(),
      recordedBy: u.id,
    });

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: parsed.data.outletId,
      action: parsed.data.transactionType,
      entity: 'stock_ledger',
      entityId: result.entry.id,
      newValue: { ingredientId: parsed.data.ingredientId, qtyDelta: baseDelta, refId },
      reason: parsed.data.reason,
      ipAddress: req.ip,
    });

    res.status(201).json({ movement: result.entry });
  } catch (err) {
    safeError(res, 'POST /inventory/adjust error:', err);
  }
});

// Waste records
router.get('/inventory/waste', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const outletId = Number(req.query.outletId);
    if (!Number.isInteger(outletId) || outletId <= 0) {
      res.status(400).json({ error: 'Parameter outletId wajib diisi.' });
      return;
    }
    if (!canAccessOutlet(u, outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }
    const [rows, ingRows, uomRows, usrRows] = await Promise.all([
      db.select().from(wasteRecords).where(eq(wasteRecords.outletId, outletId)).orderBy(desc(wasteRecords.createdAt)).limit(100),
      db.select().from(ingredients),
      db.select().from(unitsOfMeasure),
      db.select({ id: users.id, fullName: users.fullName }).from(users),
    ]);
    res.json({
      waste: rows.map((w) => ({
        ...w,
        ingredientName: ingRows.find((i) => i.id === w.ingredientId)?.name || '-',
        uomCode: uomRows.find((m) => m.id === w.uomId)?.code || '-',
        recordedByName: usrRows.find((x) => x.id === w.recordedBy)?.fullName || '-',
      })),
    });
  } catch (err) {
    safeError(res, 'GET /inventory/waste error:', err);
  }
});

router.post('/inventory/waste', requirePermission('inventory.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    outletId: z.number().int().positive(),
    ingredientId: z.number().int().positive(),
    quantity: z.number().positive(),
    uomId: z.number().int().positive(),
    reason: z.enum(['expired', 'spillage', 'preparation_error', 'product_defect', 'operational_waste', 'other']),
    notes: z.string().max(250).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data pencatatan waste tidak valid.' });
    return;
  }
  const u = req.appUser!;
  if (!canAccessOutlet(u, parsed.data.outletId)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  try {
    const [ing] = await db.select().from(ingredients).where(eq(ingredients.id, parsed.data.ingredientId));
    if (!ing) {
      res.status(404).json({ error: 'Bahan baku tidak ditemukan.' });
      return;
    }
    const baseQty = await convertToBaseQty(parsed.data.quantity, parsed.data.uomId);
    const estValue = ing.standardCost != null ? roundMoney(baseQty * toNum(ing.standardCost)) : null;
    const wasteDate = getBusinessDate();

    const [created] = await db
      .insert(wasteRecords)
      .values({
        outletId: parsed.data.outletId,
        ingredientId: ing.id,
        quantity: parsed.data.quantity.toFixed(4),
        uomId: parsed.data.uomId,
        baseQuantity: baseQty.toFixed(4),
        estimatedValue: estValue != null ? estValue.toFixed(2) : null,
        reason: parsed.data.reason,
        notes: parsed.data.notes?.trim() || null,
        wasteDate,
        recordedBy: u.id,
      })
      .returning();

    await recordStockMovement({
      outletId: parsed.data.outletId,
      ingredientId: ing.id,
      transactionType: 'waste',
      qtyDelta: -baseQty,
      refType: 'waste',
      refId: `WST-${created.id}`,
      idempotencyKey: `waste:${created.id}`,
      reason: `Waste (${parsed.data.reason}): ${parsed.data.notes || ''}`.trim(),
      recordedBy: u.id,
    });

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: parsed.data.outletId,
      action: 'record_waste',
      entity: 'waste_record',
      entityId: created.id,
      newValue: { ingredient: ing.name, baseQty, estimatedValue: estValue, reason: parsed.data.reason },
      reason: parsed.data.reason,
      ipAddress: req.ip,
    });

    res.status(201).json({ waste: created });
  } catch (err) {
    safeError(res, 'POST /inventory/waste error:', err);
  }
});

// Stock Opname
router.get('/inventory/stock-counts', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const outletId = Number(req.query.outletId);
    if (!Number.isInteger(outletId) || outletId <= 0) {
      res.status(400).json({ error: 'Parameter outletId wajib diisi.' });
      return;
    }
    if (!canAccessOutlet(u, outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }
    const counts = await db
      .select()
      .from(stockCounts)
      .where(eq(stockCounts.outletId, outletId))
      .orderBy(desc(stockCounts.createdAt))
      .limit(50);

    const countIds = counts.map((c) => c.id);
    const items = countIds.length > 0
      ? await db.select().from(stockCountItems).where(inArray(stockCountItems.stockCountId, countIds))
      : [];
    const ingRows = await db.select().from(ingredients);
    const uomRows = await db.select().from(unitsOfMeasure);

    res.json({
      stockCounts: counts.map((c) => ({
        ...c,
        items: items
          .filter((i) => i.stockCountId === c.id)
          .map((i) => {
            const ing = ingRows.find((x) => x.id === i.ingredientId);
            const uom = uomRows.find((m) => m.id === ing?.baseUomId);
            return { ...i, ingredientName: ing?.name || '-', uomCode: uom?.code || '-' };
          }),
      })),
    });
  } catch (err) {
    safeError(res, 'GET /inventory/stock-counts error:', err);
  }
});

router.post('/inventory/stock-counts', requirePermission('inventory.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    outletId: z.number().int().positive(),
    notes: z.string().max(300).optional(),
    items: z
      .array(
        z.object({
          ingredientId: z.number().int().positive(),
          physicalQty: z.number().min(0),
          notes: z.string().max(200).optional(),
        })
      )
      .min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data stock opname tidak valid.' });
    return;
  }
  const u = req.appUser!;
  if (!canAccessOutlet(u, parsed.data.outletId)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  try {
    const countNumber = `OPN-${getBusinessDate().replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const [sc] = await db
      .insert(stockCounts)
      .values({
        countNumber,
        outletId: parsed.data.outletId,
        status: 'draft',
        notes: parsed.data.notes?.trim() || null,
        countedBy: u.id,
      })
      .returning();

    const balRows = await db
      .select()
      .from(inventoryBalances)
      .where(eq(inventoryBalances.outletId, parsed.data.outletId));
    const ingRows = await db.select().from(ingredients);

    for (const line of parsed.data.items) {
      const bal = balRows.find((b) => b.ingredientId === line.ingredientId);
      const ing = ingRows.find((x) => x.id === line.ingredientId);
      const systemQty = bal ? toNum(bal.currentQty) : 0;
      const physicalQty = roundQty(line.physicalQty);
      const varianceQty = roundQty(physicalQty - systemQty);
      const unitCost = ing?.standardCost != null ? toNum(ing.standardCost) : null;
      const varianceValue = unitCost != null ? roundMoney(varianceQty * unitCost) : null;

      await db.insert(stockCountItems).values({
        stockCountId: sc.id,
        ingredientId: line.ingredientId,
        systemQty: systemQty.toFixed(4),
        physicalQty: physicalQty.toFixed(4),
        varianceQty: varianceQty.toFixed(4),
        unitCostSnapshot: unitCost != null ? unitCost.toFixed(4) : null,
        varianceValue: varianceValue != null ? varianceValue.toFixed(2) : null,
        notes: line.notes?.trim() || null,
      });
    }

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: parsed.data.outletId,
      action: 'create_stock_count',
      entity: 'stock_count',
      entityId: sc.id,
      newValue: { countNumber, itemCount: parsed.data.items.length },
      ipAddress: req.ip,
    });

    res.status(201).json({ stockCount: sc });
  } catch (err) {
    safeError(res, 'POST /inventory/stock-counts error:', err);
  }
});

router.post('/inventory/stock-counts/:id/finalize', requirePermission('inventory.approve'), async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID opname tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [sc] = await db.select().from(stockCounts).where(eq(stockCounts.id, id));
    if (!sc) {
      res.status(404).json({ error: 'Dokumen stock opname tidak ditemukan.' });
      return;
    }
    if (!canAccessOutlet(u, sc.outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }
    if (sc.status === 'finalized') {
      res.status(400).json({ error: 'Stock opname sudah difinalisasi dan tidak dapat diubah.' });
      return;
    }

    const items = await db.select().from(stockCountItems).where(eq(stockCountItems.stockCountId, sc.id));
    for (const item of items) {
      const variance = toNum(item.varianceQty);
      if (variance === 0) continue;
      await recordStockMovement({
        outletId: sc.outletId,
        ingredientId: item.ingredientId,
        transactionType: 'stock_count_adjustment',
        qtyDelta: variance,
        refType: 'stock_count',
        refId: sc.countNumber,
        idempotencyKey: `stock-count:${sc.id}:item:${item.id}`,
        reason: `Penyesuaian opname ${sc.countNumber}`,
        recordedBy: u.id,
      });
    }

    const [updated] = await db
      .update(stockCounts)
      .set({ status: 'finalized', approvedBy: u.id, finalizedAt: new Date() })
      .where(eq(stockCounts.id, sc.id))
      .returning();

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: sc.outletId,
      action: 'finalize_stock_count',
      entity: 'stock_count',
      entityId: sc.id,
      newValue: { countNumber: sc.countNumber, status: 'finalized' },
      ipAddress: req.ip,
    });

    res.json({ stockCount: updated });
  } catch (err) {
    safeError(res, 'POST /inventory/stock-counts/:id/finalize error:', err);
  }
});

// ============================================================
// FINANCE & DAILY CLOSING (M22)
// ============================================================

async function computeOutletDaySummary(outletId: number, businessDate: string) {
  const [ordRows, movRows, wasteRows] = await Promise.all([
    db.select().from(orders).where(and(eq(orders.outletId, outletId), eq(orders.businessDate, businessDate))),
    db.select().from(cashMovements).where(eq(cashMovements.outletId, outletId)),
    db.select().from(wasteRecords).where(and(eq(wasteRecords.outletId, outletId), eq(wasteRecords.wasteDate, businessDate))),
  ]);

  const paidOrders = ordRows.filter((o) => o.orderStatus === 'paid');
  const refundedOrders = ordRows.filter((o) => o.orderStatus === 'refunded');
  const voidedOrders = ordRows.filter((o) => o.orderStatus === 'cancelled');

  const grossSales = roundMoney(paidOrders.reduce((s, o) => s + toNum(o.subtotal), 0));
  const discountTotal = roundMoney(paidOrders.reduce((s, o) => s + toNum(o.discountAmount), 0));
  const taxTotal = roundMoney(paidOrders.reduce((s, o) => s + toNum(o.taxAmount), 0));
  const refundTotal = roundMoney(refundedOrders.reduce((s, o) => s + toNum(o.grandTotal), 0));
  const voidTotal = roundMoney(voidedOrders.reduce((s, o) => s + toNum(o.grandTotal), 0));
  const netSales = roundMoney(grossSales - discountTotal);

  const paidIds = paidOrders.map((o) => o.id);
  const payRows = paidIds.length > 0
    ? await db.select().from(orderPayments).where(inArray(orderPayments.orderId, paidIds))
    : [];

  let cashSales = 0;
  let nonCashSales = 0;
  const byMethod: Record<string, number> = {};
  for (const p of payRows) {
    const amt = toNum(p.amount);
    byMethod[p.paymentNameSnapshot] = roundMoney((byMethod[p.paymentNameSnapshot] || 0) + amt);
    if (p.paymentCodeSnapshot === 'cash') cashSales += amt;
    else nonCashSales += amt;
  }

  const dayMovs = movRows.filter((m) => {
    const jakarta = new Date(new Date(m.createdAt).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return jakarta === businessDate;
  });
  const cashIn = roundMoney(dayMovs.filter((m) => m.type === 'cash_in').reduce((s, m) => s + toNum(m.amount), 0));
  const cashOut = roundMoney(dayMovs.filter((m) => m.type === 'cash_out').reduce((s, m) => s + toNum(m.amount), 0));
  const wasteValue = roundMoney(wasteRows.reduce((s, w) => s + toNum(w.estimatedValue), 0));

  const shiftRows = await db.select().from(cashierShifts).where(eq(cashierShifts.outletId, outletId));
  const dayShifts = shiftRows.filter((sh) => {
    const d = new Date(new Date(sh.openedAt).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
    return d === businessDate;
  });
  const openingCashTotal = roundMoney(dayShifts.reduce((s, sh) => s + toNum(sh.openingCash), 0));
  const expectedCash = roundMoney(openingCashTotal + cashSales + cashIn - cashOut);

  return {
    outletId,
    businessDate,
    orderCount: paidOrders.length,
    grossSales,
    discountTotal,
    taxTotal,
    refundTotal,
    voidTotal,
    netSales,
    cashSales: roundMoney(cashSales),
    nonCashSales: roundMoney(nonCashSales),
    cashIn,
    cashOut,
    openingCashTotal,
    expectedCash,
    wasteValue,
    paymentBreakdown: Object.entries(byMethod).map(([name, amount]) => ({ name, amount })),
  };
}

router.get('/finance/summary', requirePermission('finance.view'), async (req: AuthRequest, res) => {
  const outletId = Number(req.query.outletId);
  const businessDate = typeof req.query.date === 'string' && req.query.date ? req.query.date : getBusinessDate();
  if (!Number.isInteger(outletId) || outletId <= 0) {
    res.status(400).json({ error: 'Parameter outletId wajib diisi.' });
    return;
  }
  const u = req.appUser!;
  if (!canAccessOutlet(u, outletId)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  try {
    const summary = await computeOutletDaySummary(outletId, businessDate);
    const movements = await db
      .select()
      .from(cashMovements)
      .where(eq(cashMovements.outletId, outletId))
      .orderBy(desc(cashMovements.createdAt))
      .limit(50);
    const closings = await db
      .select()
      .from(dailyClosings)
      .where(eq(dailyClosings.outletId, outletId))
      .orderBy(desc(dailyClosings.businessDate))
      .limit(30);
    res.json({ summary, movements, closings });
  } catch (err) {
    safeError(res, 'GET /finance/summary error:', err);
  }
});

router.post('/finance/daily-closings', requirePermission('finance.close'), async (req: AuthRequest, res) => {
  const schema = z.object({
    outletId: z.number().int().positive(),
    businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    actualCash: z.number().min(0),
    notes: z.string().max(400).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data daily closing tidak valid.' });
    return;
  }
  const u = req.appUser!;
  if (!canAccessOutlet(u, parsed.data.outletId)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  try {
    const existing = await db
      .select()
      .from(dailyClosings)
      .where(
        and(
          eq(dailyClosings.outletId, parsed.data.outletId),
          eq(dailyClosings.businessDate, parsed.data.businessDate)
        )
      );
    if (existing[0]) {
      res.status(409).json({ error: 'Daily closing untuk tanggal dan outlet ini sudah difinalisasi.' });
      return;
    }

    const summary = await computeOutletDaySummary(parsed.data.outletId, parsed.data.businessDate);
    const actualCash = roundMoney(parsed.data.actualCash);
    const cashVariance = roundMoney(actualCash - summary.expectedCash);

    const [created] = await db
      .insert(dailyClosings)
      .values({
        outletId: parsed.data.outletId,
        businessDate: parsed.data.businessDate,
        status: 'closed',
        orderCount: summary.orderCount,
        grossSales: summary.grossSales.toFixed(2),
        discountTotal: summary.discountTotal.toFixed(2),
        taxTotal: summary.taxTotal.toFixed(2),
        refundTotal: summary.refundTotal.toFixed(2),
        voidTotal: summary.voidTotal.toFixed(2),
        netSales: summary.netSales.toFixed(2),
        cashSales: summary.cashSales.toFixed(2),
        nonCashSales: summary.nonCashSales.toFixed(2),
        cashIn: summary.cashIn.toFixed(2),
        cashOut: summary.cashOut.toFixed(2),
        expectedCash: summary.expectedCash.toFixed(2),
        actualCash: actualCash.toFixed(2),
        cashVariance: cashVariance.toFixed(2),
        wasteValue: summary.wasteValue.toFixed(2),
        notes: parsed.data.notes?.trim() || null,
        closedBy: u.id,
      })
      .returning();

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: parsed.data.outletId,
      action: 'daily_closing',
      entity: 'daily_closing',
      entityId: created.id,
      newValue: { businessDate: parsed.data.businessDate, netSales: summary.netSales, cashVariance },
      reason: parsed.data.notes,
      ipAddress: req.ip,
    });

    res.status(201).json({ closing: created });
  } catch (err) {
    safeError(res, 'POST /finance/daily-closings error:', err);
  }
});

router.get('/finance/journal-export', requirePermission('finance.export'), async (req: AuthRequest, res) => {
  const startDate = typeof req.query.startDate === 'string' && req.query.startDate ? req.query.startDate : getBusinessDate();
  const endDate = typeof req.query.endDate === 'string' && req.query.endDate ? req.query.endDate : startDate;
  const outletIdParam = req.query.outletId ? Number(req.query.outletId) : null;
  const u = req.appUser!;
  if (outletIdParam && !canAccessOutlet(u, outletIdParam)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  try {
    const conds = [gte(orders.businessDate, startDate), lte(orders.businessDate, endDate), eq(orders.orderStatus, 'paid')];
    if (outletIdParam) conds.push(eq(orders.outletId, outletIdParam));

    const ordRows = await db.select().from(orders).where(and(...conds));
    const filteredOrders = u.allOutlets ? ordRows : ordRows.filter((o) => u.outletIds.includes(o.outletId));
    const ordIds = filteredOrders.map((o) => o.id);
    const payRows = ordIds.length > 0
      ? await db.select().from(orderPayments).where(inArray(orderPayments.orderId, ordIds))
      : [];

    const entries: { date: string; account: string; description: string; debit: number; credit: number }[] = [];
    for (const o of filteredOrders) {
      const pm = payRows.find((p) => p.orderId === o.id);
      const debitAcct = pm?.paymentCodeSnapshot === 'cash' ? '1110 - Kas Outlet' : '1120 - Piutang Settlement Non-Tunai';
      entries.push({ date: o.businessDate, account: debitAcct, description: `Penjualan ${o.orderNumber} (${pm?.paymentNameSnapshot || '-'})`, debit: toNum(o.grandTotal), credit: 0 });
      entries.push({ date: o.businessDate, account: '4100 - Penjualan Kotor', description: `Gross Sales ${o.orderNumber}`, debit: 0, credit: toNum(o.subtotal) });
      if (toNum(o.discountAmount) > 0) {
        entries.push({ date: o.businessDate, account: '4150 - Diskon Penjualan', description: `Diskon ${o.orderNumber}`, debit: toNum(o.discountAmount), credit: 0 });
      }
      if (toNum(o.taxAmount) > 0) {
        entries.push({ date: o.businessDate, account: '2150 - Utang Pajak PB1 [ASUMSI]', description: `Pajak ${o.orderNumber}`, debit: 0, credit: toNum(o.taxAmount) });
      }
    }

    const totalDebit = roundMoney(entries.reduce((s, e) => s + e.debit, 0));
    const totalCredit = roundMoney(entries.reduce((s, e) => s + e.credit, 0));

    await db.insert(journalExports).values({
      outletId: outletIdParam,
      startDate,
      endDate,
      rowCount: entries.length,
      totalDebit: totalDebit.toFixed(2),
      totalCredit: totalCredit.toFixed(2),
      exportedBy: u.id,
    });

    res.json({ entries, totalDebit, totalCredit, startDate, endDate });
  } catch (err) {
    safeError(res, 'GET /finance/journal-export error:', err);
  }
});

// ============================================================
// OWNER DASHBOARD (M24) — 100% REAL DATABASE KPIs
// ============================================================

router.get('/dashboard', requirePermission('dashboard.view'), async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const today = getBusinessDate();
    const startDate = typeof req.query.startDate === 'string' && req.query.startDate ? req.query.startDate : today;
    const endDate = typeof req.query.endDate === 'string' && req.query.endDate ? req.query.endDate : today;
    const outletIdParam = req.query.outletId ? Number(req.query.outletId) : null;

    if (outletIdParam && !canAccessOutlet(u, outletIdParam)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }

    const outletRows = await db.select().from(outlets);
    const allowedOutlets = u.allOutlets ? outletRows : outletRows.filter((o) => u.outletIds.includes(o.id));
    const targetOutletIds = outletIdParam ? [outletIdParam] : allowedOutlets.map((o) => o.id);

    if (targetOutletIds.length === 0) {
      res.json({ empty: true, kpis: null });
      return;
    }

    // Compute equivalent previous period range for MoM/WoW/DoD KPI comparison
    const sDateObj = new Date(`${startDate}T00:00:00Z`);
    const eDateObj = new Date(`${endDate}T00:00:00Z`);
    const spanDays = Math.max(1, Math.round((eDateObj.getTime() - sDateObj.getTime()) / 86400000) + 1);
    const prevEndObj = new Date(sDateObj.getTime() - 86400000);
    const prevStartObj = new Date(prevEndObj.getTime() - (spanDays - 1) * 86400000);
    const prevStartDate = prevStartObj.toISOString().slice(0, 10);
    const prevEndDate = prevEndObj.toISOString().slice(0, 10);

    const [ordRows, balRows, ingRows, wasteRows, shiftRows, prevOrdRows, prevWasteRows] = await Promise.all([
      db
        .select()
        .from(orders)
        .where(
          and(
            inArray(orders.outletId, targetOutletIds),
            gte(orders.businessDate, startDate),
            lte(orders.businessDate, endDate)
          )
        ),
      db.select().from(inventoryBalances).where(inArray(inventoryBalances.outletId, targetOutletIds)),
      db.select().from(ingredients),
      db
        .select()
        .from(wasteRecords)
        .where(
          and(
            inArray(wasteRecords.outletId, targetOutletIds),
            gte(wasteRecords.wasteDate, startDate),
            lte(wasteRecords.wasteDate, endDate)
          )
        ),
      db.select().from(cashierShifts).where(inArray(cashierShifts.outletId, targetOutletIds)),
      db
        .select()
        .from(orders)
        .where(
          and(
            inArray(orders.outletId, targetOutletIds),
            gte(orders.businessDate, prevStartDate),
            lte(orders.businessDate, prevEndDate)
          )
        ),
      db
        .select()
        .from(wasteRecords)
        .where(
          and(
            inArray(wasteRecords.outletId, targetOutletIds),
            gte(wasteRecords.wasteDate, prevStartDate),
            lte(wasteRecords.wasteDate, prevEndDate)
          )
        ),
    ]);

    const paidOrders = ordRows.filter((o) => o.orderStatus === 'paid');
    const grossSales = roundMoney(paidOrders.reduce((s, o) => s + toNum(o.subtotal), 0));
    const discountTotal = roundMoney(paidOrders.reduce((s, o) => s + toNum(o.discountAmount), 0));
    const taxTotal = roundMoney(paidOrders.reduce((s, o) => s + toNum(o.taxAmount), 0));
    const netSales = roundMoney(grossSales - discountTotal);
    const transactionCount = paidOrders.length;
    const avgOrderValue = transactionCount > 0 ? roundMoney(netSales / transactionCount) : 0;

    // Honest costing KPIs — only report profit/margin if all paid orders have complete recipe cost!
    const allCostsComplete = paidOrders.length > 0 && paidOrders.every((o) => o.isCostComplete && o.totalRecipeCost != null);
    const totalCogs = allCostsComplete
      ? roundMoney(paidOrders.reduce((s, o) => s + toNum(o.totalRecipeCost), 0))
      : null;
    const grossProfit = totalCogs != null ? roundMoney(netSales - totalCogs) : null;
    const grossMarginPct = grossProfit != null && netSales > 0 ? roundMoney((grossProfit / netSales) * 100) : null;
    const foodCostPct = totalCogs != null && netSales > 0 ? roundMoney((totalCogs / netSales) * 100) : null;

    // Cash balance (latest open shifts expected cash)
    const openShifts = shiftRows.filter((sh) => sh.status === 'open');
    const expectedCash = roundMoney(openShifts.reduce((s, sh) => s + toNum(sh.expectedCash), 0));
    const totalCashVariance = roundMoney(
      shiftRows
        .filter((sh) => sh.status === 'closed' && sh.cashVariance != null)
        .reduce((s, sh) => s + toNum(sh.cashVariance), 0)
    );

    // Stock value & alerts
    let stockValue = 0;
    let lowStockCount = 0;
    const lowStockAlerts: { ingredientName: string; currentQty: number; minimumStock: number; outletId: number }[] = [];
    for (const b of balRows) {
      const ing = ingRows.find((i) => i.id === b.ingredientId);
      if (!ing) continue;
      const qty = toNum(b.currentQty);
      if (ing.standardCost != null) stockValue += qty * toNum(ing.standardCost);
      if (qty <= toNum(ing.minimumStock)) {
        lowStockCount += 1;
        lowStockAlerts.push({
          ingredientName: ing.name,
          currentQty: qty,
          minimumStock: toNum(ing.minimumStock),
          outletId: b.outletId,
        });
      }
    }

    const wasteValue = roundMoney(wasteRows.reduce((s, w) => s + toNum(w.estimatedValue), 0));

    // Product, category & payment breakdown
    const paidIds = paidOrders.map((o) => o.id);
    const [oiRows, payRows] = await Promise.all([
      paidIds.length > 0 ? db.select().from(orderItems).where(inArray(orderItems.orderId, paidIds)) : Promise.resolve([]),
      paidIds.length > 0 ? db.select().from(orderPayments).where(inArray(orderPayments.orderId, paidIds)) : Promise.resolve([]),
    ]);

    const productAgg = new Map<string, { name: string; sku: string; qty: number; revenue: number }>();
    const categoryAgg = new Map<string, number>();
    for (const oi of oiRows) {
      const prev = productAgg.get(oi.productSkuSnapshot) || { name: oi.productNameSnapshot, sku: oi.productSkuSnapshot, qty: 0, revenue: 0 };
      prev.qty = roundQty(prev.qty + toNum(oi.quantity));
      prev.revenue = roundMoney(prev.revenue + toNum(oi.lineTotal));
      productAgg.set(oi.productSkuSnapshot, prev);
      const cat = oi.categoryNameSnapshot || 'Lainnya';
      categoryAgg.set(cat, roundMoney((categoryAgg.get(cat) || 0) + toNum(oi.lineTotal)));
    }

    const topProducts = Array.from(productAgg.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
    const categorySales = Array.from(categoryAgg.entries()).map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue);

    const paymentAgg = new Map<string, number>();
    for (const p of payRows) {
      paymentAgg.set(p.paymentNameSnapshot, roundMoney((paymentAgg.get(p.paymentNameSnapshot) || 0) + toNum(p.amount)));
    }
    const paymentBreakdown = Array.from(paymentAgg.entries()).map(([name, amount]) => ({ name, amount }));

    const outletSales = targetOutletIds.map((oid) => {
      const o = outletRows.find((x) => x.id === oid);
      const ords = paidOrders.filter((ord) => ord.outletId === oid);
      const sales = roundMoney(ords.reduce((s, ord) => s + toNum(ord.subtotal) - toNum(ord.discountAmount), 0));
      return { outletId: oid, name: o?.name || '-', orders: ords.length, netSales: sales };
    });

    const dailyAgg = new Map<string, { date: string; netSales: number; orders: number; cogs: number; allComplete: boolean }>();
    const channelAgg = new Map<string, { channel: string; revenue: number; orders: number }>();
    for (const o of paidOrders) {
      const orderNet = roundMoney(toNum(o.subtotal) - toNum(o.discountAmount));
      const cur = dailyAgg.get(o.businessDate) || { date: o.businessDate, netSales: 0, orders: 0, cogs: 0, allComplete: true };
      cur.netSales = roundMoney(cur.netSales + orderNet);
      cur.orders += 1;
      if (o.isCostComplete && o.totalRecipeCost != null) {
        cur.cogs = roundMoney(cur.cogs + toNum(o.totalRecipeCost));
      } else {
        cur.allComplete = false;
      }
      dailyAgg.set(o.businessDate, cur);

      const chKey = o.channel || 'pos';
      const chCur = channelAgg.get(chKey) || { channel: chKey, revenue: 0, orders: 0 };
      chCur.revenue = roundMoney(chCur.revenue + orderNet);
      chCur.orders += 1;
      channelAgg.set(chKey, chCur);
    }
    const dailyTrend = Array.from(dailyAgg.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({
        date: d.date,
        netSales: d.netSales,
        orders: d.orders,
        cogs: d.allComplete ? d.cogs : null,
        grossProfit: d.allComplete ? roundMoney(d.netSales - d.cogs) : null,
      }));
    const channelSales = Array.from(channelAgg.values()).sort((a, b) => b.revenue - a.revenue);

    const prevPaidOrders = prevOrdRows.filter((o) => o.orderStatus === 'paid');
    const prevGrossSales = roundMoney(prevPaidOrders.reduce((s, o) => s + toNum(o.subtotal), 0));
    const prevDiscountTotal = roundMoney(prevPaidOrders.reduce((s, o) => s + toNum(o.discountAmount), 0));
    const prevNetSales = roundMoney(prevGrossSales - prevDiscountTotal);
    const prevTxnCount = prevPaidOrders.length;
    const prevAvgOrderValue = prevTxnCount > 0 ? roundMoney(prevNetSales / prevTxnCount) : 0;
    const prevAllCostsComplete = prevPaidOrders.length > 0 && prevPaidOrders.every((o) => o.isCostComplete && o.totalRecipeCost != null);
    const prevTotalCogs = prevAllCostsComplete
      ? roundMoney(prevPaidOrders.reduce((s, o) => s + toNum(o.totalRecipeCost), 0))
      : null;
    const prevGrossProfit = prevTotalCogs != null ? roundMoney(prevNetSales - prevTotalCogs) : null;
    const prevGrossMarginPct = prevGrossProfit != null && prevNetSales > 0 ? roundMoney((prevGrossProfit / prevNetSales) * 100) : null;
    const prevWasteValue = roundMoney(prevWasteRows.reduce((s, w) => s + toNum(w.estimatedValue), 0));

    const calcDeltaPct = (curr: number | null, prev: number | null): number | null => {
      if (curr == null || prev == null || prev === 0) return null;
      return roundMoney(((curr - prev) / Math.abs(prev)) * 100);
    };

    res.json({
      empty: false,
      period: { startDate, endDate },
      comparison: {
        prevPeriod: { startDate: prevStartDate, endDate: prevEndDate, days: spanDays },
        netSales: prevNetSales,
        transactionCount: prevTxnCount,
        avgOrderValue: prevAvgOrderValue,
        grossProfit: prevGrossProfit,
        grossMarginPct: prevGrossMarginPct,
        wasteValue: prevWasteValue,
        deltas: {
          netSalesPct: calcDeltaPct(netSales, prevNetSales),
          transactionCountPct: calcDeltaPct(transactionCount, prevTxnCount),
          avgOrderValuePct: calcDeltaPct(avgOrderValue, prevAvgOrderValue),
          grossProfitPct: calcDeltaPct(grossProfit, prevGrossProfit),
          grossMarginDiffPts:
            grossMarginPct != null && prevGrossMarginPct != null
              ? roundMoney(grossMarginPct - prevGrossMarginPct)
              : null,
          wasteValuePct: calcDeltaPct(wasteValue, prevWasteValue),
        },
      },
      kpis: {
        grossSales,
        discountTotal,
        taxTotal,
        netSales,
        transactionCount,
        avgOrderValue,
        totalCogs,
        grossProfit,
        grossMarginPct,
        foodCostPct,
        isCostComplete: allCostsComplete,
        expectedCash,
        openShiftCount: openShifts.length,
        totalCashVariance,
        stockValue: roundMoney(stockValue),
        lowStockCount,
        wasteValue,
      },
      lowStockAlerts: lowStockAlerts.slice(0, 8),
      topProducts,
      categorySales,
      paymentBreakdown,
      outletSales,
      channelSales,
      dailyTrend,
    });
  } catch (err) {
    safeError(res, 'GET /dashboard error:', err);
  }
});

export default router;
