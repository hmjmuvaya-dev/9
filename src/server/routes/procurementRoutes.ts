import { Router } from 'express';
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  approvalRequests,
  goodsReceiptItems,
  goodsReceipts,
  ingredients,
  inventoryBatches,
  outlets,
  purchaseOrderItems,
  purchaseOrders,
  purchaseRequisitionItems,
  purchaseRequisitions,
  supplierEvaluations,
  supplierInvoices,
  supplierItems,
  supplierPriceHistory,
  suppliers,
  unitsOfMeasure,
  warehouses,
} from '../../db/schema.ts';
import { canAccessOutlet, requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import { convertToBaseQty, roundMoney, roundQty, toNum } from '../costing.ts';
import { recordStockMovement } from '../inventory.ts';
import {
  createApprovalRequestForEntity,
  createNotification,
  generateDocNumber,
  getDefaultCompanyId,
  getOutletNameMap,
  getUserNameMap,
  resolveOutletWarehouseId,
  todayDateStr,
} from '../workflow.ts';

const router = Router();

// ============================================================
// SUPPLIERS MASTER, ITEM CATALOG & EVALUATIONS
// ============================================================

router.get('/suppliers', requirePermission('procurement.view'), async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(suppliers)
      .where(isNull(suppliers.deletedAt))
      .orderBy(desc(suppliers.isActive), suppliers.name);

    const itemCounts = await db
      .select({
        supplierId: supplierItems.supplierId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(supplierItems)
      .groupBy(supplierItems.supplierId);
    const countMap = new Map(itemCounts.map((r) => [r.supplierId, r.cnt]));

    const poCounts = await db
      .select({
        supplierId: purchaseOrders.supplierId,
        cnt: sql<number>`count(*)::int`,
        totalSpend: sql<string>`coalesce(sum(${purchaseOrders.grandTotal}), 0)::text`,
      })
      .from(purchaseOrders)
      .where(inArray(purchaseOrders.status, ['approved', 'sent', 'partially_received', 'fully_received', 'closed']))
      .groupBy(purchaseOrders.supplierId);
    const poMap = new Map(poCounts.map((r) => [r.supplierId, r]));

    res.json({
      suppliers: rows.map((s) => ({
        ...s,
        catalogItemCount: countMap.get(s.id) ?? 0,
        poCount: poMap.get(s.id)?.cnt ?? 0,
        totalSpend: toNum(poMap.get(s.id)?.totalSpend),
      })),
    });
  } catch (err) {
    console.error('GET /suppliers error:', err);
    res.status(500).json({ error: 'Gagal memuat daftar supplier.' });
  }
});

router.post('/suppliers', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const {
      code,
      name,
      category,
      contactPerson,
      phone,
      email,
      address,
      city,
      npwp,
      paymentTermsDays,
      leadTimeDays,
      contractNotes,
    } = req.body ?? {};

    if (!name || String(name).trim().length < 2) {
      res.status(400).json({ error: 'Nama supplier wajib diisi.' });
      return;
    }

    const companyId = await getDefaultCompanyId();
    const cleanCode = code ? String(code).trim().toUpperCase() : generateDocNumber('SUP');

    const [created] = await db
      .insert(suppliers)
      .values({
        companyId,
        code: cleanCode,
        name: String(name).trim(),
        category: String(category || 'bahan_baku').trim(),
        contactPerson: contactPerson ? String(contactPerson).trim() : null,
        phone: phone ? String(phone).trim() : null,
        email: email ? String(email).trim() : null,
        address: address ? String(address).trim() : null,
        city: city ? String(city).trim() : null,
        npwp: npwp ? String(npwp).trim() : null,
        paymentTermsDays: Math.max(0, Math.min(365, Number(paymentTermsDays) || 14)),
        leadTimeDays: Math.max(0, Math.min(180, Number(leadTimeDays) || 2)),
        contractNotes: contractNotes ? String(contractNotes).trim() : null,
        createdBy: user.id,
        updatedBy: user.id,
      })
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'supplier.create',
      entity: 'suppliers',
      entityId: created.id,
      newValue: created,
    });

    res.status(201).json({ supplier: created });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === '23505') {
      res.status(409).json({ error: 'Kode supplier sudah digunakan.' });
      return;
    }
    console.error('POST /suppliers error:', err);
    res.status(500).json({ error: 'Gagal menambahkan supplier.' });
  }
});

router.put('/suppliers/:id', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID supplier tidak valid.' });
      return;
    }
    const [existing] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Supplier tidak ditemukan.' });
      return;
    }
    const b = req.body ?? {};
    const [updated] = await db
      .update(suppliers)
      .set({
        name: b.name ? String(b.name).trim() : existing.name,
        category: b.category ? String(b.category).trim() : existing.category,
        contactPerson: b.contactPerson !== undefined ? (b.contactPerson ? String(b.contactPerson).trim() : null) : existing.contactPerson,
        phone: b.phone !== undefined ? (b.phone ? String(b.phone).trim() : null) : existing.phone,
        email: b.email !== undefined ? (b.email ? String(b.email).trim() : null) : existing.email,
        address: b.address !== undefined ? (b.address ? String(b.address).trim() : null) : existing.address,
        city: b.city !== undefined ? (b.city ? String(b.city).trim() : null) : existing.city,
        npwp: b.npwp !== undefined ? (b.npwp ? String(b.npwp).trim() : null) : existing.npwp,
        paymentTermsDays: b.paymentTermsDays !== undefined ? Math.max(0, Math.min(365, Number(b.paymentTermsDays) || 0)) : existing.paymentTermsDays,
        leadTimeDays: b.leadTimeDays !== undefined ? Math.max(0, Math.min(180, Number(b.leadTimeDays) || 0)) : existing.leadTimeDays,
        contractNotes: b.contractNotes !== undefined ? (b.contractNotes ? String(b.contractNotes).trim() : null) : existing.contractNotes,
        isActive: typeof b.isActive === 'boolean' ? b.isActive : existing.isActive,
        updatedBy: user.id,
        updatedAt: new Date(),
      })
      .where(eq(suppliers.id, id))
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'supplier.update',
      entity: 'suppliers',
      entityId: id,
      previousValue: existing,
      newValue: updated,
    });

    res.json({ supplier: updated });
  } catch (err) {
    console.error('PUT /suppliers/:id error:', err);
    res.status(500).json({ error: 'Gagal memperbarui supplier.' });
  }
});

router.get('/suppliers/:id/items', requirePermission('procurement.view'), async (req, res) => {
  try {
    const supplierId = Number(req.params.id);
    const rows = await db
      .select({
        id: supplierItems.id,
        supplierId: supplierItems.supplierId,
        ingredientId: supplierItems.ingredientId,
        ingredientCode: ingredients.code,
        ingredientName: ingredients.name,
        supplierSku: supplierItems.supplierSku,
        purchaseUomId: supplierItems.purchaseUomId,
        uomCode: unitsOfMeasure.code,
        unitPrice: supplierItems.unitPrice,
        minOrderQty: supplierItems.minOrderQty,
        leadTimeDays: supplierItems.leadTimeDays,
        effectiveDate: supplierItems.effectiveDate,
        isAvailable: supplierItems.isAvailable,
      })
      .from(supplierItems)
      .innerJoin(ingredients, eq(supplierItems.ingredientId, ingredients.id))
      .innerJoin(unitsOfMeasure, eq(supplierItems.purchaseUomId, unitsOfMeasure.id))
      .where(eq(supplierItems.supplierId, supplierId));

    const itemIds = rows.map((r) => r.id);
    const priceHistory = itemIds.length
      ? await db
          .select()
          .from(supplierPriceHistory)
          .where(inArray(supplierPriceHistory.supplierItemId, itemIds))
          .orderBy(desc(supplierPriceHistory.createdAt))
          .limit(50)
      : [];

    const evaluations = await db
      .select()
      .from(supplierEvaluations)
      .where(eq(supplierEvaluations.supplierId, supplierId))
      .orderBy(desc(supplierEvaluations.createdAt));

    res.json({ items: rows, priceHistory, evaluations });
  } catch (err) {
    console.error('GET /suppliers/:id/items error:', err);
    res.status(500).json({ error: 'Gagal memuat katalog supplier.' });
  }
});

router.post('/suppliers/:id/items', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const supplierId = Number(req.params.id);
    const { ingredientId, supplierSku, purchaseUomId, unitPrice, minOrderQty, leadTimeDays, reason } = req.body ?? {};
    const price = roundMoney(toNum(unitPrice));
    if (!Number.isInteger(Number(ingredientId)) || !Number.isInteger(Number(purchaseUomId)) || price <= 0) {
      res.status(400).json({ error: 'Bahan baku, satuan beli, dan harga valid wajib diisi.' });
      return;
    }

    const [existing] = await db
      .select()
      .from(supplierItems)
      .where(
        and(
          eq(supplierItems.supplierId, supplierId),
          eq(supplierItems.ingredientId, Number(ingredientId))
        )
      );

    let saved;
    if (existing) {
      const prevPrice = toNum(existing.unitPrice);
      [saved] = await db
        .update(supplierItems)
        .set({
          supplierSku: supplierSku ? String(supplierSku).trim() : existing.supplierSku,
          purchaseUomId: Number(purchaseUomId),
          unitPrice: price.toFixed(2),
          minOrderQty: roundQty(Math.max(0.01, toNum(minOrderQty) || 1)).toFixed(4),
          leadTimeDays: Math.max(0, Number(leadTimeDays) || existing.leadTimeDays),
          effectiveDate: todayDateStr(),
          updatedAt: new Date(),
        })
        .where(eq(supplierItems.id, existing.id))
        .returning();

      if (prevPrice !== price) {
        await db.insert(supplierPriceHistory).values({
          supplierItemId: existing.id,
          previousPrice: prevPrice.toFixed(2),
          newPrice: price.toFixed(2),
          reason: reason ? String(reason).trim() : 'Pembaruan harga katalog supplier',
          changedBy: user.id,
        });
      }
    } else {
      [saved] = await db
        .insert(supplierItems)
        .values({
          supplierId,
          ingredientId: Number(ingredientId),
          supplierSku: supplierSku ? String(supplierSku).trim() : null,
          purchaseUomId: Number(purchaseUomId),
          unitPrice: price.toFixed(2),
          minOrderQty: roundQty(Math.max(0.01, toNum(minOrderQty) || 1)).toFixed(4),
          leadTimeDays: Math.max(0, Number(leadTimeDays) || 2),
          effectiveDate: todayDateStr(),
        })
        .returning();

      await db.insert(supplierPriceHistory).values({
        supplierItemId: saved.id,
        previousPrice: null,
        newPrice: price.toFixed(2),
        reason: reason ? String(reason).trim() : 'Harga awal katalog supplier',
        changedBy: user.id,
      });
    }

    res.status(201).json({ item: saved });
  } catch (err) {
    console.error('POST /suppliers/:id/items error:', err);
    res.status(500).json({ error: 'Gagal menyimpan item katalog supplier.' });
  }
});

router.post('/suppliers/:id/evaluations', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const supplierId = Number(req.params.id);
    const { period, qualityScore, deliveryScore, priceScore, notes } = req.body ?? {};
    const q = Math.max(1, Math.min(5, Math.round(Number(qualityScore) || 0)));
    const d = Math.max(1, Math.min(5, Math.round(Number(deliveryScore) || 0)));
    const p = Math.max(1, Math.min(5, Math.round(Number(priceScore) || 0)));
    if (!q || !d || !p) {
      res.status(400).json({ error: 'Skor kualitas, pengiriman, dan harga (1-5) wajib diisi.' });
      return;
    }

    const [created] = await db
      .insert(supplierEvaluations)
      .values({
        supplierId,
        period: period ? String(period).trim() : todayDateStr().slice(0, 7),
        qualityScore: q,
        deliveryScore: d,
        priceScore: p,
        notes: notes ? String(notes).trim() : null,
        evaluatedBy: user.id,
      })
      .returning();

    // Update average rating on supplier record
    const allEvals = await db
      .select()
      .from(supplierEvaluations)
      .where(eq(supplierEvaluations.supplierId, supplierId));
    const avg =
      allEvals.reduce((acc, e) => acc + (e.qualityScore + e.deliveryScore + e.priceScore) / 3, 0) /
      Math.max(1, allEvals.length);
    await db
      .update(suppliers)
      .set({ rating: avg.toFixed(2), updatedAt: new Date() })
      .where(eq(suppliers.id, supplierId));

    res.status(201).json({ evaluation: created, rating: avg.toFixed(2) });
  } catch (err) {
    console.error('POST /suppliers/:id/evaluations error:', err);
    res.status(500).json({ error: 'Gagal menyimpan evaluasi supplier.' });
  }
});

// ============================================================
// PURCHASE REQUISITIONS (PR)
// ============================================================

router.get('/purchase-requisitions', requirePermission('procurement.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(purchaseRequisitions)
      .orderBy(desc(purchaseRequisitions.createdAt))
      .limit(100);

    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const prIds = visible.map((r) => r.id);
    const items = prIds.length
      ? await db
          .select({
            id: purchaseRequisitionItems.id,
            prId: purchaseRequisitionItems.prId,
            ingredientId: purchaseRequisitionItems.ingredientId,
            ingredientName: ingredients.name,
            ingredientCode: ingredients.code,
            quantity: purchaseRequisitionItems.quantity,
            uomId: purchaseRequisitionItems.uomId,
            uomCode: unitsOfMeasure.code,
            baseQuantity: purchaseRequisitionItems.baseQuantity,
            estimatedUnitPrice: purchaseRequisitionItems.estimatedUnitPrice,
            notes: purchaseRequisitionItems.notes,
          })
          .from(purchaseRequisitionItems)
          .innerJoin(ingredients, eq(purchaseRequisitionItems.ingredientId, ingredients.id))
          .innerJoin(unitsOfMeasure, eq(purchaseRequisitionItems.uomId, unitsOfMeasure.id))
          .where(inArray(purchaseRequisitionItems.prId, prIds))
      : [];

    const outletMap = await getOutletNameMap();
    const userMap = await getUserNameMap();

    res.json({
      requisitions: visible.map((r) => ({
        ...r,
        outletName: outletMap.get(r.outletId) ?? '-',
        requestedByName: userMap.get(r.requestedBy) ?? '-',
        approvedByName: r.approvedBy ? (userMap.get(r.approvedBy) ?? '-') : null,
        items: items.filter((i) => i.prId === r.id),
      })),
    });
  } catch (err) {
    console.error('GET /purchase-requisitions error:', err);
    res.status(500).json({ error: 'Gagal memuat Purchase Requisition.' });
  }
});

router.post('/purchase-requisitions', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { outletId, warehouseId, source, neededDate, reason, isEmergency, submitNow, items } = req.body ?? {};
    const targetOutletId = Number(outletId);
    if (!Number.isInteger(targetOutletId) || !canAccessOutlet(user, targetOutletId)) {
      res.status(403).json({ error: 'Outlet tidak valid atau di luar akses Anda.' });
      return;
    }
    if (!reason || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Alasan dan minimal satu item bahan wajib diisi.' });
      return;
    }

    const companyId = await getDefaultCompanyId();
    const resolvedWhId = warehouseId ? Number(warehouseId) : await resolveOutletWarehouseId(targetOutletId);

    const preparedItems: {
      ingredientId: number;
      quantity: number;
      uomId: number;
      baseQuantity: number;
      estimatedUnitPrice: number;
      notes: string | null;
    }[] = [];

    let estimatedTotal = 0;
    for (const raw of items) {
      const qty = roundQty(toNum(raw.quantity));
      const ingId = Number(raw.ingredientId);
      const uomId = Number(raw.uomId);
      if (!Number.isInteger(ingId) || !Number.isInteger(uomId) || qty <= 0) {
        res.status(400).json({ error: 'Item PR tidak valid: periksa bahan, satuan, dan jumlah.' });
        return;
      }
      const baseQty = await convertToBaseQty(qty, uomId);
      const unitEst = roundMoney(Math.max(0, toNum(raw.estimatedUnitPrice)));
      estimatedTotal += roundMoney(qty * unitEst);
      preparedItems.push({
        ingredientId: ingId,
        quantity: qty,
        uomId,
        baseQuantity: baseQty,
        estimatedUnitPrice: unitEst,
        notes: raw.notes ? String(raw.notes).trim() : null,
      });
    }

    const status = submitNow ? 'pending_approval' : 'draft';
    const prNumber = generateDocNumber('PR');

    const [created] = await db
      .insert(purchaseRequisitions)
      .values({
        prNumber,
        companyId,
        outletId: targetOutletId,
        warehouseId: resolvedWhId,
        source: String(source || 'manual'),
        status,
        neededDate: neededDate ? String(neededDate) : todayDateStr(),
        reason: String(reason).trim(),
        estimatedTotal: roundMoney(estimatedTotal).toFixed(2),
        isEmergency: Boolean(isEmergency),
        requestedBy: user.id,
      })
      .returning();

    for (const it of preparedItems) {
      await db.insert(purchaseRequisitionItems).values({
        prId: created.id,
        ingredientId: it.ingredientId,
        quantity: it.quantity.toFixed(4),
        uomId: it.uomId,
        baseQuantity: it.baseQuantity.toFixed(4),
        estimatedUnitPrice: it.estimatedUnitPrice.toFixed(2),
        notes: it.notes,
      });
    }

    if (submitNow) {
      await createApprovalRequestForEntity({
        transactionType: 'purchase_requisition',
        entityId: created.id,
        refNumber: created.prNumber,
        title: `PR ${created.prNumber}: ${created.reason}`,
        amount: roundMoney(estimatedTotal),
        outletId: targetOutletId,
        requestedBy: user.id,
        fallbackRoleCode: 'procurement_manager',
      });
    }

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: targetOutletId,
      action: 'pr.create',
      entity: 'purchase_requisitions',
      entityId: created.id,
      newValue: { prNumber, status, estimatedTotal },
    });

    res.status(201).json({ requisition: created });
  } catch (err) {
    console.error('POST /purchase-requisitions error:', err);
    res.status(500).json({ error: 'Gagal membuat Purchase Requisition.' });
  }
});

router.post('/purchase-requisitions/:id/submit', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const [pr] = await db.select().from(purchaseRequisitions).where(eq(purchaseRequisitions.id, id));
    if (!pr || !canAccessOutlet(user, pr.outletId)) {
      res.status(404).json({ error: 'PR tidak ditemukan.' });
      return;
    }
    if (!['draft', 'rejected'].includes(pr.status)) {
      res.status(400).json({ error: 'Hanya PR berstatus draft/revisi yang dapat diajukan.' });
      return;
    }

    const [updated] = await db
      .update(purchaseRequisitions)
      .set({ status: 'pending_approval', updatedAt: new Date() })
      .where(eq(purchaseRequisitions.id, id))
      .returning();

    await createApprovalRequestForEntity({
      transactionType: 'purchase_requisition',
      entityId: pr.id,
      refNumber: pr.prNumber,
      title: `PR ${pr.prNumber}: ${pr.reason}`,
      amount: toNum(pr.estimatedTotal),
      outletId: pr.outletId,
      requestedBy: user.id,
      fallbackRoleCode: 'procurement_manager',
    });

    res.json({ requisition: updated });
  } catch (err) {
    console.error('POST /purchase-requisitions/:id/submit error:', err);
    res.status(500).json({ error: 'Gagal mengajukan PR.' });
  }
});

router.post('/purchase-requisitions/:id/approve', requirePermission('procurement.approve'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { decision, reason } = req.body ?? {};
    const [pr] = await db.select().from(purchaseRequisitions).where(eq(purchaseRequisitions.id, id));
    if (!pr) {
      res.status(404).json({ error: 'PR tidak ditemukan.' });
      return;
    }
    if (decision !== 'approve' && decision !== 'reject') {
      res.status(400).json({ error: 'Keputusan harus approve atau reject.' });
      return;
    }

    const nextStatus = decision === 'approve' ? 'approved' : 'rejected';
    const [updated] = await db
      .update(purchaseRequisitions)
      .set({
        status: nextStatus,
        approvedBy: user.id,
        approvedAt: new Date(),
        rejectionReason: decision === 'reject' ? (reason ? String(reason).trim() : 'Ditolak oleh approver') : null,
        updatedAt: new Date(),
      })
      .where(eq(purchaseRequisitions.id, id))
      .returning();

    await db
      .update(approvalRequests)
      .set({
        status: decision === 'approve' ? 'approved' : 'rejected',
        decidedBy: user.id,
        decidedAt: new Date(),
        comment: reason ? String(reason).trim() : null,
      })
      .where(
        and(
          eq(approvalRequests.transactionType, 'purchase_requisition'),
          eq(approvalRequests.entityId, id),
          eq(approvalRequests.status, 'pending')
        )
      );

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: pr.outletId,
      action: `pr.${decision}`,
      entity: 'purchase_requisitions',
      entityId: id,
      reason: reason ?? null,
    });

    res.json({ requisition: updated });
  } catch (err) {
    console.error('POST /purchase-requisitions/:id/approve error:', err);
    res.status(500).json({ error: 'Gagal memproses persetujuan PR.' });
  }
});

// ============================================================
// PURCHASE ORDERS (PO)
// ============================================================

router.get('/purchase-orders', requirePermission('procurement.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(purchaseOrders)
      .orderBy(desc(purchaseOrders.createdAt))
      .limit(100);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const poIds = visible.map((r) => r.id);

    const items = poIds.length
      ? await db
          .select({
            id: purchaseOrderItems.id,
            poId: purchaseOrderItems.poId,
            ingredientId: purchaseOrderItems.ingredientId,
            ingredientCode: ingredients.code,
            ingredientName: ingredients.name,
            quantity: purchaseOrderItems.quantity,
            receivedQty: purchaseOrderItems.receivedQty,
            uomId: purchaseOrderItems.uomId,
            uomCode: unitsOfMeasure.code,
            baseQuantity: purchaseOrderItems.baseQuantity,
            unitPrice: purchaseOrderItems.unitPrice,
            lineTotal: purchaseOrderItems.lineTotal,
          })
          .from(purchaseOrderItems)
          .innerJoin(ingredients, eq(purchaseOrderItems.ingredientId, ingredients.id))
          .innerJoin(unitsOfMeasure, eq(purchaseOrderItems.uomId, unitsOfMeasure.id))
          .where(inArray(purchaseOrderItems.poId, poIds))
      : [];

    const supRows = await db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers);
    const supMap = new Map(supRows.map((s) => [s.id, s.name]));
    const whRows = await db.select({ id: warehouses.id, name: warehouses.name }).from(warehouses);
    const whMap = new Map(whRows.map((w) => [w.id, w.name]));
    const outletMap = await getOutletNameMap();
    const userMap = await getUserNameMap();

    res.json({
      orders: visible.map((po) => ({
        ...po,
        supplierName: supMap.get(po.supplierId) ?? '-',
        outletName: outletMap.get(po.outletId) ?? '-',
        warehouseName: po.warehouseId ? (whMap.get(po.warehouseId) ?? '-') : '-',
        createdByName: userMap.get(po.createdBy) ?? '-',
        items: items.filter((i) => i.poId === po.id),
      })),
    });
  } catch (err) {
    console.error('GET /purchase-orders error:', err);
    res.status(500).json({ error: 'Gagal memuat Purchase Order.' });
  }
});

router.post('/purchase-orders', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const {
      outletId,
      warehouseId,
      prId,
      supplierId,
      expectedDeliveryDate,
      taxRatePercent,
      notes,
      submitNow,
      items,
    } = req.body ?? {};

    const targetOutletId = Number(outletId);
    const targetSupplierId = Number(supplierId);
    if (!Number.isInteger(targetOutletId) || !canAccessOutlet(user, targetOutletId)) {
      res.status(403).json({ error: 'Outlet tidak valid atau di luar akses Anda.' });
      return;
    }
    if (!Number.isInteger(targetSupplierId) || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Supplier dan minimal satu item PO wajib diisi.' });
      return;
    }

    const [sup] = await db.select().from(suppliers).where(eq(suppliers.id, targetSupplierId));
    if (!sup) {
      res.status(404).json({ error: 'Supplier tidak ditemukan.' });
      return;
    }

    const companyId = await getDefaultCompanyId();
    const resolvedWhId = warehouseId ? Number(warehouseId) : await resolveOutletWarehouseId(targetOutletId);

    const preparedItems: {
      ingredientId: number;
      quantity: number;
      uomId: number;
      baseQuantity: number;
      unitPrice: number;
      lineTotal: number;
    }[] = [];

    let subtotal = 0;
    for (const raw of items) {
      const qty = roundQty(toNum(raw.quantity));
      const unitPrice = roundMoney(toNum(raw.unitPrice));
      const ingId = Number(raw.ingredientId);
      const uomId = Number(raw.uomId);
      if (!Number.isInteger(ingId) || !Number.isInteger(uomId) || qty <= 0 || unitPrice < 0) {
        res.status(400).json({ error: 'Item PO tidak valid.' });
        return;
      }
      const baseQty = await convertToBaseQty(qty, uomId);
      const lineTotal = roundMoney(qty * unitPrice);
      subtotal += lineTotal;
      preparedItems.push({ ingredientId: ingId, quantity: qty, uomId, baseQuantity: baseQty, unitPrice, lineTotal });
    }

    const taxRate = Math.max(0, Math.min(30, toNum(taxRatePercent)));
    const taxAmount = roundMoney((subtotal * taxRate) / 100);
    const grandTotal = roundMoney(subtotal + taxAmount);
    const poNumber = generateDocNumber('PO');
    const status = submitNow ? 'pending_approval' : 'draft';

    const [created] = await db
      .insert(purchaseOrders)
      .values({
        poNumber,
        companyId,
        outletId: targetOutletId,
        warehouseId: resolvedWhId,
        prId: prId ? Number(prId) : null,
        supplierId: targetSupplierId,
        status,
        expectedDeliveryDate: expectedDeliveryDate ? String(expectedDeliveryDate) : todayDateStr(),
        subtotal: subtotal.toFixed(2),
        taxRatePercent: taxRate.toFixed(2),
        taxAmount: taxAmount.toFixed(2),
        grandTotal: grandTotal.toFixed(2),
        notes: notes ? String(notes).trim() : null,
        createdBy: user.id,
      })
      .returning();

    for (const it of preparedItems) {
      await db.insert(purchaseOrderItems).values({
        poId: created.id,
        ingredientId: it.ingredientId,
        quantity: it.quantity.toFixed(4),
        receivedQty: '0.0000',
        uomId: it.uomId,
        baseQuantity: it.baseQuantity.toFixed(4),
        unitPrice: it.unitPrice.toFixed(2),
        lineTotal: it.lineTotal.toFixed(2),
      });
    }

    if (prId) {
      await db
        .update(purchaseRequisitions)
        .set({ status: 'converted', updatedAt: new Date() })
        .where(eq(purchaseRequisitions.id, Number(prId)));
    }

    if (submitNow) {
      await createApprovalRequestForEntity({
        transactionType: 'purchase_order',
        entityId: created.id,
        refNumber: poNumber,
        title: `PO ${poNumber} — ${sup.name}`,
        amount: grandTotal,
        outletId: targetOutletId,
        requestedBy: user.id,
        fallbackRoleCode: grandTotal >= 5000000 ? 'owner' : 'procurement_manager',
      });
    }

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: targetOutletId,
      action: 'po.create',
      entity: 'purchase_orders',
      entityId: created.id,
      newValue: { poNumber, supplierId: targetSupplierId, grandTotal, status },
    });

    res.status(201).json({ order: created });
  } catch (err) {
    console.error('POST /purchase-orders error:', err);
    res.status(500).json({ error: 'Gagal membuat Purchase Order.' });
  }
});

router.post('/purchase-orders/:id/status', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { action, reason } = req.body ?? {};
    const [po] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id));
    if (!po || !canAccessOutlet(user, po.outletId)) {
      res.status(404).json({ error: 'PO tidak ditemukan.' });
      return;
    }

    if (action === 'submit') {
      const [updated] = await db
        .update(purchaseOrders)
        .set({ status: 'pending_approval', updatedAt: new Date() })
        .where(eq(purchaseOrders.id, id))
        .returning();
      const [sup] = await db.select().from(suppliers).where(eq(suppliers.id, po.supplierId));
      await createApprovalRequestForEntity({
        transactionType: 'purchase_order',
        entityId: po.id,
        refNumber: po.poNumber,
        title: `PO ${po.poNumber} — ${sup?.name ?? 'Supplier'}`,
        amount: toNum(po.grandTotal),
        outletId: po.outletId,
        requestedBy: user.id,
        fallbackRoleCode: toNum(po.grandTotal) >= 5000000 ? 'owner' : 'procurement_manager',
      });
      res.json({ order: updated });
      return;
    }

    if (action === 'approve' || action === 'reject') {
      if (!user.permissions.has('procurement.approve')) {
        res.status(403).json({ error: 'Anda tidak memiliki izin menyetujui PO.' });
        return;
      }
      const nextStatus = action === 'approve' ? 'approved' : 'cancelled';
      const [updated] = await db
        .update(purchaseOrders)
        .set({
          status: nextStatus,
          approvedBy: user.id,
          approvedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(purchaseOrders.id, id))
        .returning();

      await db
        .update(approvalRequests)
        .set({
          status: action === 'approve' ? 'approved' : 'rejected',
          decidedBy: user.id,
          decidedAt: new Date(),
          comment: reason ? String(reason).trim() : null,
        })
        .where(
          and(
            eq(approvalRequests.transactionType, 'purchase_order'),
            eq(approvalRequests.entityId, id),
            eq(approvalRequests.status, 'pending')
          )
        );

      await logAudit({
        userId: user.id,
        userEmail: user.email,
        outletId: po.outletId,
        action: `po.${action}`,
        entity: 'purchase_orders',
        entityId: id,
        reason: reason ?? null,
      });
      res.json({ order: updated });
      return;
    }

    if (action === 'send') {
      if (po.status !== 'approved') {
        res.status(400).json({ error: 'PO harus disetujui sebelum dikirim ke supplier.' });
        return;
      }
      const [updated] = await db
        .update(purchaseOrders)
        .set({ status: 'sent', sentAt: new Date(), updatedAt: new Date() })
        .where(eq(purchaseOrders.id, id))
        .returning();
      res.json({ order: updated });
      return;
    }

    if (action === 'cancel') {
      if (['fully_received', 'closed'].includes(po.status)) {
        res.status(400).json({ error: 'PO yang sudah diterima penuh tidak dapat dibatalkan.' });
        return;
      }
      const [updated] = await db
        .update(purchaseOrders)
        .set({ status: 'cancelled', updatedAt: new Date() })
        .where(eq(purchaseOrders.id, id))
        .returning();
      res.json({ order: updated });
      return;
    }

    res.status(400).json({ error: 'Aksi PO tidak dikenal.' });
  } catch (err) {
    console.error('POST /purchase-orders/:id/status error:', err);
    res.status(500).json({ error: 'Gagal memperbarui status PO.' });
  }
});

// ============================================================
// GOODS RECEIVING (GR) — Partial receiving, batch/expiry & Stock Ledger
// ============================================================

router.get('/goods-receipts', requirePermission('procurement.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(goodsReceipts)
      .orderBy(desc(goodsReceipts.createdAt))
      .limit(100);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const grIds = visible.map((r) => r.id);

    const items = grIds.length
      ? await db
          .select({
            id: goodsReceiptItems.id,
            grId: goodsReceiptItems.grId,
            ingredientId: goodsReceiptItems.ingredientId,
            ingredientName: ingredients.name,
            orderedQty: goodsReceiptItems.orderedQty,
            acceptedQty: goodsReceiptItems.acceptedQty,
            rejectedQty: goodsReceiptItems.rejectedQty,
            uomCode: unitsOfMeasure.code,
            batchNumber: goodsReceiptItems.batchNumber,
            expiryDate: goodsReceiptItems.expiryDate,
            unitPrice: goodsReceiptItems.unitPrice,
            qualityNote: goodsReceiptItems.qualityNote,
          })
          .from(goodsReceiptItems)
          .innerJoin(ingredients, eq(goodsReceiptItems.ingredientId, ingredients.id))
          .innerJoin(unitsOfMeasure, eq(goodsReceiptItems.uomId, unitsOfMeasure.id))
          .where(inArray(goodsReceiptItems.grId, grIds))
      : [];

    const poRows = await db.select({ id: purchaseOrders.id, poNumber: purchaseOrders.poNumber }).from(purchaseOrders);
    const poMap = new Map(poRows.map((p) => [p.id, p.poNumber]));
    const supRows = await db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers);
    const supMap = new Map(supRows.map((s) => [s.id, s.name]));
    const whRows = await db.select({ id: warehouses.id, name: warehouses.name }).from(warehouses);
    const whMap = new Map(whRows.map((w) => [w.id, w.name]));

    res.json({
      receipts: visible.map((r) => ({
        ...r,
        poNumber: poMap.get(r.poId) ?? '-',
        supplierName: supMap.get(r.supplierId) ?? '-',
        warehouseName: whMap.get(r.warehouseId) ?? '-',
        items: items.filter((i) => i.grId === r.id),
      })),
    });
  } catch (err) {
    console.error('GET /goods-receipts error:', err);
    res.status(500).json({ error: 'Gagal memuat riwayat penerimaan barang.' });
  }
});

router.post('/goods-receipts', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const {
      poId,
      warehouseId,
      receivedDate,
      deliveryNoteNo,
      temperatureC,
      qcStatus,
      notes,
      idempotencyKey,
      items,
    } = req.body ?? {};

    if (idempotencyKey) {
      const [dup] = await db
        .select()
        .from(goodsReceipts)
        .where(eq(goodsReceipts.idempotencyKey, String(idempotencyKey)));
      if (dup) {
        res.json({ receipt: dup, duplicated: true });
        return;
      }
    }

    const [po] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, Number(poId)));
    if (!po || !canAccessOutlet(user, po.outletId)) {
      res.status(404).json({ error: 'PO tidak ditemukan atau di luar akses Anda.' });
      return;
    }
    if (!['approved', 'sent', 'partially_received'].includes(po.status)) {
      res.status(400).json({ error: 'Barang hanya dapat diterima untuk PO yang sudah disetujui/dikirim.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Minimal satu item penerimaan harus diisi.' });
      return;
    }

    const targetWhId = warehouseId
      ? Number(warehouseId)
      : po.warehouseId ?? (await resolveOutletWarehouseId(po.outletId));
    if (!targetWhId) {
      res.status(400).json({ error: 'Gudang penerima belum tersedia.' });
      return;
    }

    const poLines = await db
      .select()
      .from(purchaseOrderItems)
      .where(eq(purchaseOrderItems.poId, po.id));
    const poLineMap = new Map(poLines.map((l) => [l.id, l]));

    const grNumber = generateDocNumber('GR');
    const companyId = await getDefaultCompanyId();
    const cleanQc = ['passed', 'partial', 'quarantine', 'failed'].includes(qcStatus) ? qcStatus : 'passed';

    const [createdGr] = await db
      .insert(goodsReceipts)
      .values({
        grNumber,
        idempotencyKey: idempotencyKey ? String(idempotencyKey) : null,
        poId: po.id,
        outletId: po.outletId,
        warehouseId: targetWhId,
        supplierId: po.supplierId,
        receivedDate: receivedDate ? String(receivedDate) : todayDateStr(),
        deliveryNoteNo: deliveryNoteNo ? String(deliveryNoteNo).trim() : null,
        temperatureC: temperatureC !== undefined && temperatureC !== '' ? toNum(temperatureC).toFixed(2) : null,
        qcStatus: cleanQc,
        notes: notes ? String(notes).trim() : null,
        receivedBy: user.id,
      })
      .returning();

    for (const raw of items) {
      const poLine = poLineMap.get(Number(raw.poItemId));
      if (!poLine) continue;

      const acceptedQty = roundQty(Math.max(0, toNum(raw.acceptedQty)));
      const rejectedQty = roundQty(Math.max(0, toNum(raw.rejectedQty)));
      if (acceptedQty <= 0 && rejectedQty <= 0) continue;

      const acceptedBaseQty = await convertToBaseQty(acceptedQty, poLine.uomId);
      const batchNo = raw.batchNumber ? String(raw.batchNumber).trim() : `${grNumber}-${poLine.ingredientId}`;
      const unitBaseCost =
        toNum(poLine.baseQuantity) > 0
          ? roundMoney((toNum(poLine.unitPrice) * toNum(poLine.quantity)) / toNum(poLine.baseQuantity))
          : toNum(poLine.unitPrice);

      let batchId: number | null = null;
      if (acceptedBaseQty > 0) {
        const [batch] = await db
          .insert(inventoryBatches)
          .values({
            companyId,
            warehouseId: targetWhId,
            outletId: po.outletId,
            ingredientId: poLine.ingredientId,
            supplierId: po.supplierId,
            batchNumber: batchNo,
            sourceType: 'goods_receipt',
            sourceRef: grNumber,
            receivedDate: receivedDate ? String(receivedDate) : todayDateStr(),
            expiryDate: raw.expiryDate ? String(raw.expiryDate) : null,
            initialQty: acceptedBaseQty.toFixed(4),
            remainingQty: acceptedBaseQty.toFixed(4),
            unitCost: unitBaseCost.toFixed(4),
            status: cleanQc === 'quarantine' ? 'quarantine' : 'available',
            notes: raw.qualityNote ? String(raw.qualityNote).trim() : null,
          })
          .returning();
        batchId = batch.id;

        // Post Stock Ledger entry only if not failed QC
        if (cleanQc !== 'failed') {
          await recordStockMovement({
            outletId: po.outletId,
            warehouseId: targetWhId,
            batchId,
            ingredientId: poLine.ingredientId,
            transactionType: 'goods_receipt',
            qtyDelta: acceptedBaseQty,
            unitCostOverride: unitBaseCost,
            refType: 'goods_receipt',
            refId: grNumber,
            idempotencyKey: `gr:${createdGr.id}:item:${poLine.id}`,
            reason: `Penerimaan ${grNumber} dari PO ${po.poNumber}`,
            recordedBy: user.id,
          });
        }

        // Update received qty on PO line
        const nextReceived = roundQty(toNum(poLine.receivedQty) + acceptedQty);
        await db
          .update(purchaseOrderItems)
          .set({ receivedQty: nextReceived.toFixed(4) })
          .where(eq(purchaseOrderItems.id, poLine.id));
      }

      await db.insert(goodsReceiptItems).values({
        grId: createdGr.id,
        poItemId: poLine.id,
        ingredientId: poLine.ingredientId,
        orderedQty: poLine.quantity,
        acceptedQty: acceptedQty.toFixed(4),
        rejectedQty: rejectedQty.toFixed(4),
        uomId: poLine.uomId,
        acceptedBaseQty: acceptedBaseQty.toFixed(4),
        unitPrice: poLine.unitPrice,
        batchNumber: batchNo,
        expiryDate: raw.expiryDate ? String(raw.expiryDate) : null,
        qualityNote: raw.qualityNote ? String(raw.qualityNote).trim() : null,
        batchId,
      });
    }

    // Re-evaluate PO receiving completion
    const updatedLines = await db
      .select()
      .from(purchaseOrderItems)
      .where(eq(purchaseOrderItems.poId, po.id));
    const allReceived = updatedLines.every((l) => toNum(l.receivedQty) >= toNum(l.quantity) - 0.0001);
    const anyReceived = updatedLines.some((l) => toNum(l.receivedQty) > 0);
    const nextPoStatus = allReceived ? 'fully_received' : anyReceived ? 'partially_received' : po.status;
    await db
      .update(purchaseOrders)
      .set({ status: nextPoStatus, updatedAt: new Date() })
      .where(eq(purchaseOrders.id, po.id));

    if (cleanQc === 'quarantine' || cleanQc === 'failed') {
      await createNotification({
        outletId: po.outletId,
        severity: 'warning',
        category: 'qc',
        title: `QC ${cleanQc.toUpperCase()} pada ${grNumber}`,
        message: `Penerimaan dari PO ${po.poNumber} memerlukan inspeksi mutu lanjutan.`,
        refType: 'goods_receipt',
        refId: createdGr.id,
      });
    }

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: po.outletId,
      action: 'goods_receipt.create',
      entity: 'goods_receipts',
      entityId: createdGr.id,
      newValue: { grNumber, poNumber: po.poNumber, qcStatus: cleanQc, nextPoStatus },
    });

    res.status(201).json({ receipt: createdGr, poStatus: nextPoStatus });
  } catch (err) {
    console.error('POST /goods-receipts error:', err);
    res.status(500).json({ error: 'Gagal memproses penerimaan barang.' });
  }
});

// ============================================================
// THREE-WAY MATCHING (SUPPLIER INVOICES) & PROCUREMENT REPORTS
// ============================================================

router.get('/supplier-invoices', requirePermission('procurement.view'), async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(supplierInvoices)
      .orderBy(desc(supplierInvoices.createdAt))
      .limit(100);
    const poRows = await db.select({ id: purchaseOrders.id, poNumber: purchaseOrders.poNumber }).from(purchaseOrders);
    const poMap = new Map(poRows.map((p) => [p.id, p.poNumber]));
    const supRows = await db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers);
    const supMap = new Map(supRows.map((s) => [s.id, s.name]));
    const grRows = await db.select({ id: goodsReceipts.id, grNumber: goodsReceipts.grNumber }).from(goodsReceipts);
    const grMap = new Map(grRows.map((g) => [g.id, g.grNumber]));

    res.json({
      invoices: rows.map((inv) => ({
        ...inv,
        poNumber: poMap.get(inv.poId) ?? '-',
        grNumber: inv.grId ? (grMap.get(inv.grId) ?? '-') : '-',
        supplierName: supMap.get(inv.supplierId) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /supplier-invoices error:', err);
    res.status(500).json({ error: 'Gagal memuat data invoice & three-way matching.' });
  }
});

router.post('/supplier-invoices', requirePermission('procurement.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { invoiceNumber, poId, grId, invoiceDate, invoicedAmount, notes } = req.body ?? {};
    if (!invoiceNumber || !poId) {
      res.status(400).json({ error: 'Nomor invoice dan PO wajib diisi.' });
      return;
    }

    const [po] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, Number(poId)));
    if (!po) {
      res.status(404).json({ error: 'PO tidak ditemukan.' });
      return;
    }

    const poLines = await db
      .select()
      .from(purchaseOrderItems)
      .where(eq(purchaseOrderItems.poId, po.id));
    const receivedValue = roundMoney(
      poLines.reduce((acc, l) => acc + toNum(l.receivedQty) * toNum(l.unitPrice), 0)
    );
    const taxMultiplier = 1 + toNum(po.taxRatePercent) / 100;
    const receivedAmount = roundMoney(receivedValue * taxMultiplier);
    const poAmount = toNum(po.grandTotal);
    const invAmount = roundMoney(toNum(invoicedAmount));
    const varianceAmount = roundMoney(invAmount - receivedAmount);
    const matchStatus = Math.abs(varianceAmount) <= 1000 ? 'matched' : 'variance_flagged';

    const [created] = await db
      .insert(supplierInvoices)
      .values({
        invoiceNumber: String(invoiceNumber).trim().toUpperCase(),
        poId: po.id,
        grId: grId ? Number(grId) : null,
        supplierId: po.supplierId,
        invoiceDate: invoiceDate ? String(invoiceDate) : todayDateStr(),
        invoicedAmount: invAmount.toFixed(2),
        poAmount: poAmount.toFixed(2),
        receivedAmount: receivedAmount.toFixed(2),
        varianceAmount: varianceAmount.toFixed(2),
        matchStatus,
        notes: notes ? String(notes).trim() : null,
        recordedBy: user.id,
      })
      .returning();

    if (matchStatus === 'variance_flagged') {
      await createNotification({
        outletId: po.outletId,
        severity: 'warning',
        category: 'procurement',
        title: `Selisih 3-Way Match: ${created.invoiceNumber}`,
        message: `Selisih Rp ${varianceAmount.toLocaleString('id-ID')} terhadap nilai penerimaan PO ${po.poNumber}.`,
        refType: 'supplier_invoice',
        refId: created.id,
      });
    }

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: po.outletId,
      action: 'supplier_invoice.match',
      entity: 'supplier_invoices',
      entityId: created.id,
      newValue: { invoiceNumber: created.invoiceNumber, matchStatus, varianceAmount },
    });

    res.status(201).json({ invoice: created });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === '23505') {
      res.status(409).json({ error: 'Nomor invoice supplier sudah tercatat.' });
      return;
    }
    console.error('POST /supplier-invoices error:', err);
    res.status(500).json({ error: 'Gagal menyimpan verifikasi invoice.' });
  }
});

router.get('/procurement/reports', requirePermission('procurement.view'), async (_req, res) => {
  try {
    const poRows = await db.select().from(purchaseOrders);
    const invRows = await db.select().from(supplierInvoices);
    const supRows = await db.select().from(suppliers).where(isNull(suppliers.deletedAt));
    const supMap = new Map(supRows.map((s) => [s.id, s.name]));

    const spendBySupplier = new Map<number, { supplierId: number; supplierName: string; poCount: number; totalSpend: number }>();
    let totalCommittedSpend = 0;
    let openPoCount = 0;
    for (const po of poRows) {
      if (['approved', 'sent', 'partially_received', 'fully_received', 'closed'].includes(po.status)) {
        const amt = toNum(po.grandTotal);
        totalCommittedSpend += amt;
        const cur = spendBySupplier.get(po.supplierId) ?? {
          supplierId: po.supplierId,
          supplierName: supMap.get(po.supplierId) ?? '-',
          poCount: 0,
          totalSpend: 0,
        };
        cur.poCount += 1;
        cur.totalSpend = roundMoney(cur.totalSpend + amt);
        spendBySupplier.set(po.supplierId, cur);
      }
      if (['approved', 'sent', 'partially_received'].includes(po.status)) {
        openPoCount += 1;
      }
    }

    const totalVariance = roundMoney(
      invRows.reduce((acc, inv) => acc + Math.abs(toNum(inv.varianceAmount)), 0)
    );
    const flaggedInvoices = invRows.filter((i) => i.matchStatus === 'variance_flagged').length;

    const outletCount = (await db.select({ cnt: sql<number>`count(*)::int` }).from(outlets))[0]?.cnt ?? 0;

    res.json({
      totalCommittedSpend: roundMoney(totalCommittedSpend),
      openPoCount,
      activeSupplierCount: supRows.filter((s) => s.isActive).length,
      flaggedInvoices,
      totalVariance,
      outletCount,
      spendBySupplier: Array.from(spendBySupplier.values()).sort((a, b) => b.totalSpend - a.totalSpend),
    });
  } catch (err) {
    console.error('GET /procurement/reports error:', err);
    res.status(500).json({ error: 'Gagal memuat laporan procurement.' });
  }
});

export default router;
