import crypto from 'crypto';
import { Router } from 'express';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  cashierShifts,
  cashMovements,
  discountConfigs,
  modifierGroups,
  modifierOptions,
  orderItemModifiers,
  orderItems,
  orderPayments,
  orders,
  outlets,
  paymentMethods,
  productCategories,
  products,
  recipes,
  recipeVersions,
  syncConflicts,
  users,
} from '../../db/schema.ts';
import {
  canAccessOutlet,
  requirePermission,
  verifySupervisorPin,
  type AuthRequest,
} from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import { convertToBaseQty, roundMoney, roundQty, toNum } from '../costing.ts';
import { consumeStockForPaidOrder, reverseStockForOrder } from '../inventory.ts';

const router = Router();

function safeError(res: { status: (c: number) => { json: (b: unknown) => void } }, label: string, err: unknown) {
  console.error(label, err);
  res.status(500).json({ error: 'Terjadi kesalahan sistem saat memproses transaksi POS.' });
}

function getBusinessDate(dateInput?: string | Date): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  // Format in Asia/Jakarta (WIB, UTC+7)
  const jakarta = new Date(valid.getTime() + 7 * 60 * 60 * 1000);
  return jakarta.toISOString().slice(0, 10);
}

async function recalcShiftExpectedCash(shiftId: number) {
  const [shift] = await db.select().from(cashierShifts).where(eq(cashierShifts.id, shiftId));
  if (!shift) return null;
  const expected = roundMoney(
    toNum(shift.openingCash) +
      toNum(shift.cashSales) +
      toNum(shift.cashIn) -
      toNum(shift.cashOut) -
      toNum(shift.refundCash)
  );
  const [updated] = await db
    .update(cashierShifts)
    .set({ expectedCash: expected.toFixed(2) })
    .where(eq(cashierShifts.id, shiftId))
    .returning();
  return updated;
}

// ============================================================
// CASHIER SHIFTS
// ============================================================

router.get('/shifts', requirePermission('order.view'), async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const outletIdParam = req.query.outletId ? Number(req.query.outletId) : null;
    if (outletIdParam && !canAccessOutlet(u, outletIdParam)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }

    const rows = outletIdParam
      ? await db
          .select()
          .from(cashierShifts)
          .where(eq(cashierShifts.outletId, outletIdParam))
          .orderBy(desc(cashierShifts.openedAt))
          .limit(50)
      : u.allOutlets
        ? await db.select().from(cashierShifts).orderBy(desc(cashierShifts.openedAt)).limit(50)
        : u.outletIds.length > 0
          ? await db
              .select()
              .from(cashierShifts)
              .where(inArray(cashierShifts.outletId, u.outletIds))
              .orderBy(desc(cashierShifts.openedAt))
              .limit(50)
          : [];

    const userRows = await db.select({ id: users.id, fullName: users.fullName }).from(users);
    const outletRows = await db.select({ id: outlets.id, name: outlets.name }).from(outlets);

    res.json({
      shifts: rows.map((s) => ({
        ...s,
        cashierName: userRows.find((usr) => usr.id === s.userId)?.fullName || '-',
        outletName: outletRows.find((o) => o.id === s.outletId)?.name || '-',
      })),
    });
  } catch (err) {
    safeError(res, 'GET /shifts error:', err);
  }
});

router.get('/shifts/current', requirePermission('pos.sell'), async (req: AuthRequest, res) => {
  const outletId = Number(req.query.outletId);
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
    const [shift] = await db
      .select()
      .from(cashierShifts)
      .where(
        and(
          eq(cashierShifts.outletId, outletId),
          eq(cashierShifts.status, 'open')
        )
      )
      .orderBy(desc(cashierShifts.openedAt))
      .limit(1);

    if (!shift) {
      res.json({ shift: null, movements: [] });
      return;
    }
    const movements = await db
      .select()
      .from(cashMovements)
      .where(eq(cashMovements.shiftId, shift.id))
      .orderBy(desc(cashMovements.createdAt));
    res.json({ shift, movements });
  } catch (err) {
    safeError(res, 'GET /shifts/current error:', err);
  }
});

router.post('/shifts/open', requirePermission('shift.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    outletId: z.number().int().positive(),
    openingCash: z.number().min(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data pembukaan shift tidak valid.' });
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
      .from(cashierShifts)
      .where(
        and(
          eq(cashierShifts.outletId, parsed.data.outletId),
          eq(cashierShifts.status, 'open')
        )
      );
    if (existing[0]) {
      res.status(409).json({ error: 'Masih ada shift terbuka di outlet ini. Tutup shift sebelumnya terlebih dahulu.' });
      return;
    }

    const openingCash = roundMoney(parsed.data.openingCash);
    const shiftNumber = `SHF-${getBusinessDate().replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const [created] = await db
      .insert(cashierShifts)
      .values({
        shiftNumber,
        outletId: parsed.data.outletId,
        userId: u.id,
        status: 'open',
        openingCash: openingCash.toFixed(2),
        expectedCash: openingCash.toFixed(2),
      })
      .returning();

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: parsed.data.outletId,
      action: 'open_shift',
      entity: 'cashier_shift',
      entityId: created.id,
      newValue: { shiftNumber, openingCash },
      ipAddress: req.ip,
    });

    res.status(201).json({ shift: created });
  } catch (err) {
    safeError(res, 'POST /shifts/open error:', err);
  }
});

router.post('/shifts/:id/cash-movement', requirePermission('shift.manage'), async (req: AuthRequest, res) => {
  const shiftId = Number(req.params.id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    res.status(400).json({ error: 'ID shift tidak valid.' });
    return;
  }
  const schema = z.object({
    type: z.enum(['cash_in', 'cash_out']),
    amount: z.number().positive(),
    category: z.string().min(2).max(50),
    reason: z.string().min(3).max(250),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Nominal dan alasan kas masuk/keluar wajib diisi.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [shift] = await db.select().from(cashierShifts).where(eq(cashierShifts.id, shiftId));
    if (!shift) {
      res.status(404).json({ error: 'Shift tidak ditemukan.' });
      return;
    }
    if (!canAccessOutlet(u, shift.outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet shift ini.' });
      return;
    }
    if (shift.status !== 'open') {
      res.status(400).json({ error: 'Shift sudah ditutup dan tidak dapat diubah.' });
      return;
    }

    const amount = roundMoney(parsed.data.amount);
    const [movement] = await db
      .insert(cashMovements)
      .values({
        outletId: shift.outletId,
        shiftId: shift.id,
        type: parsed.data.type,
        amount: amount.toFixed(2),
        category: parsed.data.category,
        reason: parsed.data.reason.trim(),
        recordedBy: u.id,
      })
      .returning();

    if (parsed.data.type === 'cash_in') {
      await db
        .update(cashierShifts)
        .set({ cashIn: roundMoney(toNum(shift.cashIn) + amount).toFixed(2) })
        .where(eq(cashierShifts.id, shift.id));
    } else {
      await db
        .update(cashierShifts)
        .set({ cashOut: roundMoney(toNum(shift.cashOut) + amount).toFixed(2) })
        .where(eq(cashierShifts.id, shift.id));
    }

    const updatedShift = await recalcShiftExpectedCash(shift.id);

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: shift.outletId,
      action: parsed.data.type,
      entity: 'cash_movement',
      entityId: movement.id,
      newValue: { amount, category: parsed.data.category, reason: parsed.data.reason },
      reason: parsed.data.reason,
      ipAddress: req.ip,
    });

    res.status(201).json({ movement, shift: updatedShift });
  } catch (err) {
    safeError(res, 'POST /shifts/:id/cash-movement error:', err);
  }
});

router.post('/shifts/:id/close', requirePermission('shift.manage'), async (req: AuthRequest, res) => {
  const shiftId = Number(req.params.id);
  if (!Number.isInteger(shiftId) || shiftId <= 0) {
    res.status(400).json({ error: 'ID shift tidak valid.' });
    return;
  }
  const schema = z.object({
    actualCash: z.number().min(0),
    varianceNote: z.string().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Nominal kas fisik tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [shift] = await db.select().from(cashierShifts).where(eq(cashierShifts.id, shiftId));
    if (!shift) {
      res.status(404).json({ error: 'Shift tidak ditemukan.' });
      return;
    }
    if (!canAccessOutlet(u, shift.outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet shift ini.' });
      return;
    }
    if (shift.status !== 'open') {
      res.status(400).json({ error: 'Shift sudah ditutup sebelumnya.' });
      return;
    }

    const recalced = (await recalcShiftExpectedCash(shift.id))!;
    const expectedCash = toNum(recalced.expectedCash);
    const actualCash = roundMoney(parsed.data.actualCash);
    const variance = roundMoney(actualCash - expectedCash);

    if (Math.abs(variance) > 0 && !parsed.data.varianceNote?.trim()) {
      res.status(400).json({ error: 'Terdapat selisih kas. Wajib mengisi catatan penjelasan selisih.' });
      return;
    }

    const [closed] = await db
      .update(cashierShifts)
      .set({
        status: 'closed',
        actualCash: actualCash.toFixed(2),
        cashVariance: variance.toFixed(2),
        varianceNote: parsed.data.varianceNote?.trim() || null,
        closedBy: u.id,
        closedAt: new Date(),
      })
      .where(eq(cashierShifts.id, shift.id))
      .returning();

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      outletId: shift.outletId,
      action: 'close_shift',
      entity: 'cashier_shift',
      entityId: shift.id,
      newValue: { expectedCash, actualCash, variance, varianceNote: parsed.data.varianceNote },
      reason: parsed.data.varianceNote,
      ipAddress: req.ip,
    });

    res.json({ shift: closed });
  } catch (err) {
    safeError(res, 'POST /shifts/:id/close error:', err);
  }
});

// ============================================================
// ORDERS (ONLINE & OFFLINE SYNC)
// ============================================================

const orderItemInputSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().positive().max(999),
  modifierOptionIds: z.array(z.number().int().positive()).default([]),
  notes: z.string().max(200).optional(),
  clientUnitPrice: z.number().min(0).optional(),
});

const createOrderSchema = z.object({
  clientUuid: z.string().min(8).max(80),
  outletId: z.number().int().positive(),
  shiftId: z.number().int().positive().nullable().optional(),
  customerName: z.string().max(100).optional(),
  notes: z.string().max(300).optional(),
  discountCode: z.string().max(40).optional().nullable(),
  discountAmount: z.number().min(0).optional(),
  discountReason: z.string().max(200).optional(),
  supervisorPin: z.string().max(12).optional(),
  paymentMethodId: z.number().int().positive(),
  amountTendered: z.number().min(0),
  referenceNo: z.string().max(100).optional(),
  isOfflineOrigin: z.boolean().optional(),
  clientCreatedAt: z.string().optional(),
  items: z.array(orderItemInputSchema).min(1),
});

async function processOrderCreation(
  payload: z.infer<typeof createOrderSchema>,
  userId: number,
  userEmail: string,
  userPermissions: Set<string>,
  ipAddress?: string
): Promise<{ status: number; body: Record<string, unknown> }> {
  // 1. Strict Idempotency Check by clientUuid
  const existingOrder = await db
    .select()
    .from(orders)
    .where(eq(orders.clientUuid, payload.clientUuid));

  if (existingOrder[0]) {
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, existingOrder[0].id));
    const payments = await db.select().from(orderPayments).where(eq(orderPayments.orderId, existingOrder[0].id));
    return {
      status: 200,
      body: { order: existingOrder[0], items, payments, duplicated: true },
    };
  }

  const [outlet] = await db.select().from(outlets).where(eq(outlets.id, payload.outletId));
  if (!outlet) {
    return { status: 404, body: { error: 'Outlet tidak ditemukan.' } };
  }

  const [pm] = await db.select().from(paymentMethods).where(eq(paymentMethods.id, payload.paymentMethodId));
  if (!pm) {
    return { status: 404, body: { error: 'Metode pembayaran tidak valid.' } };
  }

  // Reject offline non-cash payments if flagged offline origin
  if (payload.isOfflineOrigin && !pm.isCash) {
    await db.insert(syncConflicts).values({
      outletId: outlet.id,
      clientUuid: payload.clientUuid,
      conflictType: 'offline_digital_payment',
      detail: `Transaksi offline menggunakan ${pm.name} tanpa konfirmasi provider.`,
      payload,
    });
  }

  // Load current master records
  const productIds = Array.from(new Set(payload.items.map((i) => i.productId)));
  const prodRows = await db.select().from(products).where(inArray(products.id, productIds));
  const catRows = await db.select().from(productCategories);
  const modOptRows = await db.select().from(modifierOptions);
  const modGrpRows = await db.select().from(modifierGroups);
  const recRows = await db.select().from(recipes);
  const rvRows = await db.select().from(recipeVersions);

  let subtotal = 0;
  let totalRecipeCost = 0;
  let orderCostComplete = true;
  const conflicts: string[] = [];

  const preparedItems: {
    productId: number;
    sku: string;
    name: string;
    categoryName: string;
    recipeVersionId: number | null;
    quantity: number;
    unitPrice: number;
    modifiersTotal: number;
    lineTotal: number;
    unitCost: number | null;
    isCostComplete: boolean;
    notes: string | null;
    modifiers: {
      optionId: number;
      groupName: string;
      optionName: string;
      additionalPrice: number;
      ingredientId: number | null;
      ingredientBaseQty: number | null;
    }[];
  }[] = [];

  for (const item of payload.items) {
    const prod = prodRows.find((p) => p.id === item.productId);
    if (!prod) {
      return { status: 400, body: { error: `Produk ID ${item.productId} tidak ditemukan.` } };
    }
    if (prod.status !== 'active' || !prod.isAvailable) {
      if (payload.isOfflineOrigin) {
        conflicts.push(`Produk ${prod.name} dinonaktifkan saat POS offline.`);
      } else {
        return { status: 400, body: { error: `Produk "${prod.name}" sedang tidak tersedia.` } };
      }
    }

    const masterPrice = toNum(prod.sellingPrice);
    // Preserve offline snapshot price if changed during offline window, while recording conflict
    let unitPrice = masterPrice;
    if (
      payload.isOfflineOrigin &&
      item.clientUnitPrice !== undefined &&
      roundMoney(item.clientUnitPrice) !== roundMoney(masterPrice)
    ) {
      unitPrice = roundMoney(item.clientUnitPrice);
      conflicts.push(`Perubahan harga ${prod.name}: snapshot offline Rp${unitPrice} vs master Rp${masterPrice}.`);
    }

    const modDetails: (typeof preparedItems)[number]['modifiers'] = [];
    let modsPerUnit = 0;
    for (const optId of item.modifierOptionIds) {
      const opt = modOptRows.find((o) => o.id === optId);
      if (!opt) continue;
      const grp = modGrpRows.find((g) => g.id === opt.groupId);
      const addPrice = toNum(opt.additionalPrice);
      modsPerUnit += addPrice;
      let ingBaseQty: number | null = null;
      if (opt.ingredientId && opt.ingredientQty && opt.ingredientUomId) {
        ingBaseQty = await convertToBaseQty(toNum(opt.ingredientQty), opt.ingredientUomId);
      }
      modDetails.push({
        optionId: opt.id,
        groupName: grp?.name || 'Modifier',
        optionName: opt.name,
        additionalPrice: addPrice,
        ingredientId: opt.ingredientId ?? null,
        ingredientBaseQty: ingBaseQty,
      });
    }

    const qty = roundQty(item.quantity);
    const modifiersTotal = roundMoney(modsPerUnit * qty);
    const lineTotal = roundMoney((unitPrice + modsPerUnit) * qty);
    subtotal = roundMoney(subtotal + lineTotal);

    const rec = recRows.find((r) => r.productId === prod.id);
    const activeRv = rec?.activeVersionId ? rvRows.find((v) => v.id === rec.activeVersionId) : null;
    const itemCostComplete = Boolean(activeRv?.isCostComplete && activeRv.estimatedCost != null);
    const unitCost = itemCostComplete ? toNum(activeRv!.estimatedCost) : null;
    if (itemCostComplete && unitCost != null) {
      totalRecipeCost = roundMoney(totalRecipeCost + unitCost * qty);
    } else {
      orderCostComplete = false;
    }

    const cat = catRows.find((c) => c.id === prod.categoryId);
    preparedItems.push({
      productId: prod.id,
      sku: prod.sku,
      name: prod.name,
      categoryName: cat?.name || '-',
      recipeVersionId: activeRv?.id ?? null,
      quantity: qty,
      unitPrice,
      modifiersTotal,
      lineTotal,
      unitCost,
      isCostComplete: itemCostComplete,
      notes: item.notes?.trim() || null,
      modifiers: modDetails,
    });
  }

  // Discount computation & control
  let discountAmount = 0;
  let discountApprovedBy: number | null = null;
  let requiresApproval = false;

  if (payload.discountCode) {
    const [disc] = await db
      .select()
      .from(discountConfigs)
      .where(eq(discountConfigs.code, payload.discountCode));
    if (disc && disc.isActive) {
      if (disc.type === 'percent') {
        discountAmount = roundMoney((subtotal * toNum(disc.value)) / 100);
        if (disc.maxAmount != null) {
          discountAmount = Math.min(discountAmount, toNum(disc.maxAmount));
        }
      } else {
        discountAmount = roundMoney(toNum(disc.value));
      }
      requiresApproval = disc.requiresApproval;
    }
  } else if (payload.discountAmount && payload.discountAmount > 0) {
    discountAmount = Math.min(roundMoney(payload.discountAmount), subtotal);
    const discPct = subtotal > 0 ? (discountAmount / subtotal) * 100 : 0;
    if (discPct > toNum(outlet.maxCashierDiscountPct)) {
      requiresApproval = true;
    }
  }

  if (requiresApproval && !payload.isOfflineOrigin) {
    if (userPermissions.has('pos.void') || userPermissions.has('pos.refund')) {
      discountApprovedBy = userId;
    } else if (payload.supervisorPin) {
      const sup = await verifySupervisorPin(outlet.id, payload.supervisorPin, 'pos.void');
      if (!sup) {
        return { status: 403, body: { error: 'PIN otorisasi Supervisor tidak valid untuk diskon di atas batas.' } };
      }
      discountApprovedBy = sup.id;
    } else {
      return { status: 403, body: { error: 'Diskon melebihi batas kasir dan memerlukan otorisasi PIN Supervisor.' } };
    }
  }

  const netBeforeTax = roundMoney(Math.max(0, subtotal - discountAmount));
  const taxRate = toNum(outlet.taxRatePercent);
  const taxAmount = roundMoney((netBeforeTax * taxRate) / 100);
  const grandTotal = roundMoney(netBeforeTax + taxAmount);

  const amountTendered = roundMoney(payload.amountTendered);
  if (pm.isCash && amountTendered < grandTotal) {
    return { status: 400, body: { error: `Nominal tunai kurang dari total tagihan (Rp${grandTotal.toLocaleString('id-ID')}).` } };
  }
  const changeAmount = pm.isCash ? roundMoney(Math.max(0, amountTendered - grandTotal)) : 0;

  const businessDate = getBusinessDate(payload.clientCreatedAt);
  const datePart = businessDate.replace(/-/g, '');
  const [{ cnt }] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(orders)
    .where(and(eq(orders.outletId, outlet.id), eq(orders.businessDate, businessDate)));
  const seq = String(cnt + 1).padStart(4, '0');
  const orderNumber = `${outlet.code}-${datePart}-${seq}-${crypto.randomBytes(1).toString('hex').toUpperCase()}`;

  // Attach to active open shift if present
  let activeShiftId = payload.shiftId ?? null;
  if (!activeShiftId && !payload.isOfflineOrigin) {
    const [openShift] = await db
      .select()
      .from(cashierShifts)
      .where(and(eq(cashierShifts.outletId, outlet.id), eq(cashierShifts.status, 'open')))
      .limit(1);
    activeShiftId = openShift?.id ?? null;
  }

  const [createdOrder] = await db
    .insert(orders)
    .values({
      clientUuid: payload.clientUuid,
      orderNumber,
      outletId: outlet.id,
      shiftId: activeShiftId,
      cashierUserId: userId,
      channel: 'pos',
      customerName: payload.customerName?.trim() || null,
      notes: payload.notes?.trim() || null,
      orderStatus: 'paid',
      paymentStatus: 'paid',
      subtotal: subtotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      discountCode: payload.discountCode || null,
      discountReason: payload.discountReason || null,
      discountApprovedBy,
      taxRatePercent: taxRate.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      grandTotal: grandTotal.toFixed(2),
      totalRecipeCost: orderCostComplete ? totalRecipeCost.toFixed(2) : null,
      isCostComplete: orderCostComplete,
      isOfflineOrigin: Boolean(payload.isOfflineOrigin),
      clientCreatedAt: payload.clientCreatedAt ? new Date(payload.clientCreatedAt) : new Date(),
      syncStatus: conflicts.length > 0 ? 'conflict' : 'synced',
      conflictNote: conflicts.length > 0 ? conflicts.join(' | ') : null,
      paidAt: new Date(),
      businessDate,
    })
    .returning();

  const savedItems = [];
  for (const pi of preparedItems) {
    const [oi] = await db
      .insert(orderItems)
      .values({
        orderId: createdOrder.id,
        productId: pi.productId,
        productSkuSnapshot: pi.sku,
        productNameSnapshot: pi.name,
        categoryNameSnapshot: pi.categoryName,
        recipeVersionId: pi.recipeVersionId,
        quantity: pi.quantity.toFixed(2),
        unitPriceSnapshot: pi.unitPrice.toFixed(2),
        modifiersTotal: pi.modifiersTotal.toFixed(2),
        lineTotal: pi.lineTotal.toFixed(2),
        unitCostSnapshot: pi.unitCost != null ? pi.unitCost.toFixed(2) : null,
        isCostComplete: pi.isCostComplete,
        notes: pi.notes,
      })
      .returning();

    for (const m of pi.modifiers) {
      await db.insert(orderItemModifiers).values({
        orderItemId: oi.id,
        modifierOptionId: m.optionId,
        groupNameSnapshot: m.groupName,
        optionNameSnapshot: m.optionName,
        additionalPriceSnapshot: m.additionalPrice.toFixed(2),
        ingredientId: m.ingredientId,
        ingredientBaseQty: m.ingredientBaseQty != null ? m.ingredientBaseQty.toFixed(4) : null,
      });
    }
    savedItems.push(oi);
  }

  const [savedPayment] = await db
    .insert(orderPayments)
    .values({
      orderId: createdOrder.id,
      paymentMethodId: pm.id,
      paymentCodeSnapshot: pm.code,
      paymentNameSnapshot: pm.name,
      amount: grandTotal.toFixed(2),
      amountTendered: pm.isCash ? amountTendered.toFixed(2) : grandTotal.toFixed(2),
      changeAmount: changeAmount.toFixed(2),
      referenceNo: payload.referenceNo?.trim() || null,
      status: 'paid',
      paidAt: new Date(),
      recordedBy: userId,
    })
    .returning();

  // Record conflicts if offline drift happened
  if (conflicts.length > 0) {
    await db.insert(syncConflicts).values({
      outletId: outlet.id,
      clientUuid: payload.clientUuid,
      conflictType: 'offline_catalog_drift',
      detail: conflicts.join(' | '),
      payload,
    });
  }

  // Update open shift sales totals
  if (activeShiftId) {
    const [shift] = await db.select().from(cashierShifts).where(eq(cashierShifts.id, activeShiftId));
    if (shift && shift.status === 'open') {
      if (pm.isCash) {
        await db
          .update(cashierShifts)
          .set({ cashSales: roundMoney(toNum(shift.cashSales) + grandTotal).toFixed(2) })
          .where(eq(cashierShifts.id, shift.id));
      } else {
        await db
          .update(cashierShifts)
          .set({ nonCashSales: roundMoney(toNum(shift.nonCashSales) + grandTotal).toFixed(2) })
          .where(eq(cashierShifts.id, shift.id));
      }
      await recalcShiftExpectedCash(shift.id);
    }
  }

  // Flow 2: Automatic idempotent theoretical stock deduction via Stock Ledger!
  await consumeStockForPaidOrder(createdOrder.id, outlet.id, createdOrder.orderNumber, userId);

  if (discountAmount > 0) {
    await logAudit({
      userId,
      userEmail,
      outletId: outlet.id,
      action: 'apply_discount',
      entity: 'order',
      entityId: createdOrder.id,
      newValue: { orderNumber, discountAmount, discountCode: payload.discountCode, approvedBy: discountApprovedBy },
      reason: payload.discountReason,
      ipAddress,
    });
  }

  return {
    status: 201,
    body: {
      order: createdOrder,
      items: savedItems,
      payments: [savedPayment],
      duplicated: false,
      conflicts,
    },
  };
}

router.post('/orders', requirePermission('pos.sell'), async (req: AuthRequest, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pesanan tidak valid.' });
    return;
  }
  const u = req.appUser!;
  if (!canAccessOutlet(u, parsed.data.outletId)) {
    res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
    return;
  }
  try {
    const result = await processOrderCreation(parsed.data, u.id, u.email, u.permissions, req.ip);
    res.status(result.status).json(result.body);
  } catch (err) {
    safeError(res, 'POST /orders error:', err);
  }
});

// Offline POS Batch Sync endpoint (idempotent!)
router.post('/orders/sync', requirePermission('pos.sell'), async (req: AuthRequest, res) => {
  const schema = z.object({
    orders: z.array(createOrderSchema).min(1).max(50),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Format batch sinkronisasi tidak valid.' });
    return;
  }
  const u = req.appUser!;
  const results: {
    clientUuid: string;
    ok: boolean;
    duplicated?: boolean;
    orderNumber?: string;
    conflicts?: string[];
    error?: string;
  }[] = [];

  for (const ord of parsed.data.orders) {
    if (!canAccessOutlet(u, ord.outletId)) {
      results.push({ clientUuid: ord.clientUuid, ok: false, error: 'Akses outlet ditolak.' });
      continue;
    }
    try {
      const resOrd = await processOrderCreation(
        { ...ord, isOfflineOrigin: true },
        u.id,
        u.email,
        u.permissions,
        req.ip
      );
      if (resOrd.status >= 200 && resOrd.status < 300) {
        const orderObj = resOrd.body.order as { orderNumber: string };
        results.push({
          clientUuid: ord.clientUuid,
          ok: true,
          duplicated: Boolean(resOrd.body.duplicated),
          orderNumber: orderObj.orderNumber,
          conflicts: (resOrd.body.conflicts as string[]) || [],
        });
      } else {
        results.push({
          clientUuid: ord.clientUuid,
          ok: false,
          error: String(resOrd.body.error || 'Gagal menyinkronkan order.'),
        });
      }
    } catch (err) {
      console.error('Sync order item error:', ord.clientUuid, err);
      results.push({
        clientUuid: ord.clientUuid,
        ok: false,
        error: 'Kesalahan server saat sinkronisasi order.',
      });
    }
  }

  res.json({ results });
});

router.get('/orders', requirePermission('order.view'), async (req: AuthRequest, res) => {
  try {
    const u = req.appUser!;
    const outletIdParam = req.query.outletId ? Number(req.query.outletId) : null;
    if (outletIdParam && !canAccessOutlet(u, outletIdParam)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet ini.' });
      return;
    }
    const dateParam = typeof req.query.date === 'string' && req.query.date.trim() ? req.query.date.trim() : null;

    const rows = outletIdParam
      ? dateParam
        ? await db
            .select()
            .from(orders)
            .where(and(eq(orders.outletId, outletIdParam), eq(orders.businessDate, dateParam)))
            .orderBy(desc(orders.createdAt))
            .limit(150)
        : await db
            .select()
            .from(orders)
            .where(eq(orders.outletId, outletIdParam))
            .orderBy(desc(orders.createdAt))
            .limit(150)
      : u.allOutlets
        ? dateParam
          ? await db.select().from(orders).where(eq(orders.businessDate, dateParam)).orderBy(desc(orders.createdAt)).limit(150)
          : await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(150)
        : u.outletIds.length > 0
          ? await db.select().from(orders).where(inArray(orders.outletId, u.outletIds)).orderBy(desc(orders.createdAt)).limit(150)
          : [];

    const orderIds = rows.map((r) => r.id);
    const payments = orderIds.length > 0
      ? await db.select().from(orderPayments).where(inArray(orderPayments.orderId, orderIds))
      : [];
    const items = orderIds.length > 0
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
      : [];
    const userRows = await db.select({ id: users.id, fullName: users.fullName }).from(users);
    const outletRows = await db.select({ id: outlets.id, name: outlets.name }).from(outlets);

    res.json({
      orders: rows.map((o) => ({
        ...o,
        cashierName: userRows.find((usr) => usr.id === o.cashierUserId)?.fullName || '-',
        outletName: outletRows.find((out) => out.id === o.outletId)?.name || '-',
        items: items.filter((i) => i.orderId === o.id),
        payments: payments.filter((p) => p.orderId === o.id),
      })),
    });
  } catch (err) {
    safeError(res, 'GET /orders error:', err);
  }
});

// Void Order (NEVER delete — immutable reversal!)
router.post('/orders/:id/void', requirePermission('order.view'), async (req: AuthRequest, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    res.status(400).json({ error: 'ID order tidak valid.' });
    return;
  }
  const schema = z.object({
    reason: z.string().min(3, 'Alasan void wajib diisi.').max(250),
    supervisorPin: z.string().max(12).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Alasan void wajib diisi.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    if (!order) {
      res.status(404).json({ error: 'Order tidak ditemukan.' });
      return;
    }
    if (!canAccessOutlet(u, order.outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet order ini.' });
      return;
    }
    if (order.orderStatus === 'cancelled' || order.orderStatus === 'refunded') {
      res.status(400).json({ error: 'Order sudah dibatalkan atau direfund.' });
      return;
    }

    let approverId = u.id;
    if (!u.permissions.has('pos.void')) {
      const sup = await verifySupervisorPin(order.outletId, parsed.data.supervisorPin || '', 'pos.void');
      if (!sup) {
        res.status(403).json({ error: 'Void memerlukan izin pos.void atau PIN otorisasi Supervisor.' });
        return;
      }
      approverId = sup.id;
    }

    const [updated] = await db
      .update(orders)
      .set({
        orderStatus: 'cancelled',
        paymentStatus: 'refunded',
        voidReason: parsed.data.reason.trim(),
        voidedBy: approverId,
        voidedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    // Reverse stock ledger idempotently
    await reverseStockForOrder(order.id, order.outletId, order.orderNumber, `Void: ${parsed.data.reason}`, approverId);

    // Adjust open shift cash if still open
    if (order.shiftId) {
      const [pmRow] = await db.select().from(orderPayments).where(eq(orderPayments.orderId, order.id)).limit(1);
      const [shift] = await db.select().from(cashierShifts).where(eq(cashierShifts.id, order.shiftId));
      if (shift && shift.status === 'open' && pmRow) {
        const amt = toNum(order.grandTotal);
        if (pmRow.paymentCodeSnapshot === 'cash') {
          await db
            .update(cashierShifts)
            .set({ refundCash: roundMoney(toNum(shift.refundCash) + amt).toFixed(2) })
            .where(eq(cashierShifts.id, shift.id));
          await recalcShiftExpectedCash(shift.id);
        }
      }
    }

    await logAudit({
      userId: approverId,
      userEmail: u.email,
      outletId: order.outletId,
      action: 'void_order',
      entity: 'order',
      entityId: order.id,
      previousValue: { orderStatus: order.orderStatus, grandTotal: order.grandTotal },
      newValue: { orderStatus: 'cancelled', voidReason: parsed.data.reason },
      reason: parsed.data.reason,
      ipAddress: req.ip,
    });

    res.json({ order: updated });
  } catch (err) {
    safeError(res, 'POST /orders/:id/void error:', err);
  }
});

// Refund Order
router.post('/orders/:id/refund', requirePermission('order.view'), async (req: AuthRequest, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    res.status(400).json({ error: 'ID order tidak valid.' });
    return;
  }
  const schema = z.object({
    reason: z.string().min(3, 'Alasan refund wajib diisi.').max(250),
    supervisorPin: z.string().max(12).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Alasan refund wajib diisi.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    if (!order) {
      res.status(404).json({ error: 'Order tidak ditemukan.' });
      return;
    }
    if (!canAccessOutlet(u, order.outletId)) {
      res.status(403).json({ error: 'Tidak memiliki akses ke outlet order ini.' });
      return;
    }
    if (order.orderStatus !== 'paid') {
      res.status(400).json({ error: 'Hanya order berstatus Paid yang dapat direfund.' });
      return;
    }

    let approverId = u.id;
    if (!u.permissions.has('pos.refund')) {
      const sup = await verifySupervisorPin(order.outletId, parsed.data.supervisorPin || '', 'pos.refund');
      if (!sup) {
        res.status(403).json({ error: 'Refund memerlukan izin pos.refund atau PIN otorisasi Manajer.' });
        return;
      }
      approverId = sup.id;
    }

    const [updated] = await db
      .update(orders)
      .set({
        orderStatus: 'refunded',
        paymentStatus: 'refunded',
        refundReason: parsed.data.reason.trim(),
        refundedBy: approverId,
        refundedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    await db
      .update(orderPayments)
      .set({ status: 'refunded' })
      .where(eq(orderPayments.orderId, order.id));

    if (order.shiftId) {
      const [pmRow] = await db.select().from(orderPayments).where(eq(orderPayments.orderId, order.id)).limit(1);
      const [shift] = await db.select().from(cashierShifts).where(eq(cashierShifts.id, order.shiftId));
      if (shift && shift.status === 'open' && pmRow && pmRow.paymentCodeSnapshot === 'cash') {
        await db
          .update(cashierShifts)
          .set({ refundCash: roundMoney(toNum(shift.refundCash) + toNum(order.grandTotal)).toFixed(2) })
          .where(eq(cashierShifts.id, shift.id));
        await recalcShiftExpectedCash(shift.id);
      }
    }

    await reverseStockForOrder(order.id, order.outletId, order.orderNumber, `Refund: ${parsed.data.reason}`, approverId);

    await logAudit({
      userId: approverId,
      userEmail: u.email,
      outletId: order.outletId,
      action: 'refund_order',
      entity: 'order',
      entityId: order.id,
      previousValue: { orderStatus: 'paid', grandTotal: order.grandTotal },
      newValue: { orderStatus: 'refunded', refundReason: parsed.data.reason },
      reason: parsed.data.reason,
      ipAddress: req.ip,
    });

    res.json({ order: updated });
  } catch (err) {
    safeError(res, 'POST /orders/:id/refund error:', err);
  }
});

export default router;
