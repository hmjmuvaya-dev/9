import { Router } from 'express';
import { and, asc, desc, eq, inArray, isNull, lte, sql } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  approvalRequests,
  ingredients,
  inventoryBatches,
  nonConformances,
  productionBomItems,
  productionBoms,
  productionOrders,
  qualityInspections,
  stockTransferItems,
  stockTransfers,
  unitsOfMeasure,
  warehouseLocations,
  warehouses,
  warehouseStockBalances,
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
  todayDateStr,
} from '../workflow.ts';

const router = Router();

// ============================================================
// WAREHOUSES, LOCATIONS & BALANCES
// ============================================================

router.get('/warehouses', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(warehouses)
      .where(isNull(warehouses.deletedAt))
      .orderBy(asc(warehouses.type), asc(warehouses.name));

    const visible = rows.filter((w) => !w.outletId || canAccessOutlet(user, w.outletId) || user.allOutlets);
    const locations = await db.select().from(warehouseLocations).where(eq(warehouseLocations.isActive, true));
    const balances = await db
      .select({
        warehouseId: warehouseStockBalances.warehouseId,
        ingredientId: warehouseStockBalances.ingredientId,
        ingredientCode: ingredients.code,
        ingredientName: ingredients.name,
        uomCode: unitsOfMeasure.code,
        currentQty: warehouseStockBalances.currentQty,
        standardCost: ingredients.standardCost,
      })
      .from(warehouseStockBalances)
      .innerJoin(ingredients, eq(warehouseStockBalances.ingredientId, ingredients.id))
      .innerJoin(unitsOfMeasure, eq(ingredients.baseUomId, unitsOfMeasure.id));

    const outletMap = await getOutletNameMap();

    res.json({
      warehouses: visible.map((w) => {
        const whBals = balances.filter((b) => b.warehouseId === w.id);
        const totalValue = roundMoney(
          whBals.reduce((acc, b) => acc + Math.max(0, toNum(b.currentQty)) * toNum(b.standardCost), 0)
        );
        return {
          ...w,
          outletName: w.outletId ? (outletMap.get(w.outletId) ?? '-') : 'Pusat',
          locations: locations.filter((l) => l.warehouseId === w.id),
          balances: whBals,
          totalValue,
        };
      }),
    });
  } catch (err) {
    console.error('GET /warehouses error:', err);
    res.status(500).json({ error: 'Gagal memuat data gudang.' });
  }
});

router.post('/warehouses', requirePermission('warehouse.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { code, name, type, outletId, address } = req.body ?? {};
    if (!name || String(name).trim().length < 2) {
      res.status(400).json({ error: 'Nama gudang wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const cleanType = ['central', 'outlet', 'production', 'storage'].includes(type) ? type : 'storage';
    const [created] = await db
      .insert(warehouses)
      .values({
        companyId,
        outletId: outletId ? Number(outletId) : null,
        code: code ? String(code).trim().toUpperCase() : generateDocNumber('WH'),
        name: String(name).trim(),
        type: cleanType,
        address: address ? String(address).trim() : null,
      })
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: created.outletId,
      action: 'warehouse.create',
      entity: 'warehouses',
      entityId: created.id,
      newValue: created,
    });
    res.status(201).json({ warehouse: created });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === '23505') {
      res.status(409).json({ error: 'Kode gudang sudah digunakan.' });
      return;
    }
    console.error('POST /warehouses error:', err);
    res.status(500).json({ error: 'Gagal membuat gudang.' });
  }
});

router.post('/warehouses/:id/locations', requirePermission('warehouse.manage'), async (req, res) => {
  try {
    const warehouseId = Number(req.params.id);
    const { code, name, zone } = req.body ?? {};
    if (!code || !name) {
      res.status(400).json({ error: 'Kode dan nama lokasi rak wajib diisi.' });
      return;
    }
    const [created] = await db
      .insert(warehouseLocations)
      .values({
        warehouseId,
        code: String(code).trim().toUpperCase(),
        name: String(name).trim(),
        zone: ['dry', 'chilled', 'frozen', 'packaging'].includes(zone) ? zone : 'dry',
      })
      .returning();
    res.status(201).json({ location: created });
  } catch (err) {
    console.error('POST /warehouses/:id/locations error:', err);
    res.status(500).json({ error: 'Gagal menambahkan lokasi gudang.' });
  }
});

// ============================================================
// BATCHES, EXPIRY (FEFO) & QUARANTINE
// ============================================================

router.get('/batches', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const daysAhead = Math.max(1, Math.min(365, Number(req.query.days) || 14));
    const cutoff = new Date(Date.now() + daysAhead * 86400 * 1000).toISOString().slice(0, 10);
    const today = todayDateStr();

    const rows = await db
      .select({
        id: inventoryBatches.id,
        warehouseId: inventoryBatches.warehouseId,
        warehouseName: warehouses.name,
        outletId: inventoryBatches.outletId,
        ingredientId: inventoryBatches.ingredientId,
        ingredientCode: ingredients.code,
        ingredientName: ingredients.name,
        uomCode: unitsOfMeasure.code,
        batchNumber: inventoryBatches.batchNumber,
        sourceType: inventoryBatches.sourceType,
        sourceRef: inventoryBatches.sourceRef,
        receivedDate: inventoryBatches.receivedDate,
        expiryDate: inventoryBatches.expiryDate,
        initialQty: inventoryBatches.initialQty,
        remainingQty: inventoryBatches.remainingQty,
        unitCost: inventoryBatches.unitCost,
        status: inventoryBatches.status,
        notes: inventoryBatches.notes,
      })
      .from(inventoryBatches)
      .innerJoin(warehouses, eq(inventoryBatches.warehouseId, warehouses.id))
      .innerJoin(ingredients, eq(inventoryBatches.ingredientId, ingredients.id))
      .innerJoin(unitsOfMeasure, eq(ingredients.baseUomId, unitsOfMeasure.id))
      .orderBy(asc(inventoryBatches.expiryDate), asc(inventoryBatches.receivedDate))
      .limit(200);

    const enriched = rows.map((b) => {
      const rem = toNum(b.remainingQty);
      const isExpired = Boolean(b.expiryDate && b.expiryDate < today && rem > 0);
      const isExpiringSoon = Boolean(b.expiryDate && b.expiryDate >= today && b.expiryDate <= cutoff && rem > 0);
      return {
        ...b,
        isExpired,
        isExpiringSoon,
        remainingValue: roundMoney(rem * toNum(b.unitCost)),
      };
    });

    res.json({
      batches: enriched,
      summary: {
        totalActive: enriched.filter((b) => b.status === 'available' && toNum(b.remainingQty) > 0).length,
        quarantineCount: enriched.filter((b) => b.status === 'quarantine').length,
        expiredCount: enriched.filter((b) => b.isExpired).length,
        expiringSoonCount: enriched.filter((b) => b.isExpiringSoon).length,
      },
    });
  } catch (err) {
    console.error('GET /batches error:', err);
    res.status(500).json({ error: 'Gagal memuat data batch & kedaluwarsa.' });
  }
});

router.post('/batches/:id/status', requirePermission('quality.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { status, notes } = req.body ?? {};
    if (!['available', 'quarantine', 'expired', 'recalled'].includes(status)) {
      res.status(400).json({ error: 'Status batch tidak valid.' });
      return;
    }
    const [existing] = await db.select().from(inventoryBatches).where(eq(inventoryBatches.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Batch tidak ditemukan.' });
      return;
    }
    const [updated] = await db
      .update(inventoryBatches)
      .set({
        status,
        notes: notes !== undefined ? String(notes).trim() : existing.notes,
      })
      .where(eq(inventoryBatches.id, id))
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: existing.outletId,
      action: 'batch.status',
      entity: 'inventory_batches',
      entityId: id,
      previousValue: { status: existing.status },
      newValue: { status },
      reason: notes ?? null,
    });
    res.json({ batch: updated });
  } catch (err) {
    console.error('POST /batches/:id/status error:', err);
    res.status(500).json({ error: 'Gagal memperbarui status batch.' });
  }
});

// ============================================================
// TWO-STEP STOCK TRANSFERS
// ============================================================

router.get('/stock-transfers', requirePermission('inventory.view'), async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(stockTransfers)
      .orderBy(desc(stockTransfers.createdAt))
      .limit(100);
    const ids = rows.map((r) => r.id);
    const items = ids.length
      ? await db
          .select({
            id: stockTransferItems.id,
            transferId: stockTransferItems.transferId,
            ingredientId: stockTransferItems.ingredientId,
            ingredientCode: ingredients.code,
            ingredientName: ingredients.name,
            uomCode: unitsOfMeasure.code,
            batchId: stockTransferItems.batchId,
            requestedQty: stockTransferItems.requestedQty,
            dispatchedQty: stockTransferItems.dispatchedQty,
            receivedQty: stockTransferItems.receivedQty,
            varianceNote: stockTransferItems.varianceNote,
          })
          .from(stockTransferItems)
          .innerJoin(ingredients, eq(stockTransferItems.ingredientId, ingredients.id))
          .innerJoin(unitsOfMeasure, eq(ingredients.baseUomId, unitsOfMeasure.id))
          .where(inArray(stockTransferItems.transferId, ids))
      : [];

    const whRows = await db.select({ id: warehouses.id, name: warehouses.name }).from(warehouses);
    const whMap = new Map(whRows.map((w) => [w.id, w.name]));
    const userMap = await getUserNameMap();

    res.json({
      transfers: rows.map((t) => ({
        ...t,
        fromWarehouseName: whMap.get(t.fromWarehouseId) ?? '-',
        toWarehouseName: whMap.get(t.toWarehouseId) ?? '-',
        requestedByName: userMap.get(t.requestedBy) ?? '-',
        items: items.filter((i) => i.transferId === t.id),
      })),
    });
  } catch (err) {
    console.error('GET /stock-transfers error:', err);
    res.status(500).json({ error: 'Gagal memuat transfer stok.' });
  }
});

router.post('/stock-transfers', requirePermission('transfer.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { fromWarehouseId, toWarehouseId, notes, submitNow, items } = req.body ?? {};
    const fromId = Number(fromWarehouseId);
    const toId = Number(toWarehouseId);
    if (!Number.isInteger(fromId) || !Number.isInteger(toId) || fromId === toId) {
      res.status(400).json({ error: 'Gudang asal dan tujuan harus berbeda dan valid.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Minimal satu bahan untuk transfer harus dipilih.' });
      return;
    }

    const [fromWh] = await db.select().from(warehouses).where(eq(warehouses.id, fromId));
    const [toWh] = await db.select().from(warehouses).where(eq(warehouses.id, toId));
    if (!fromWh || !toWh) {
      res.status(404).json({ error: 'Gudang asal atau tujuan tidak ditemukan.' });
      return;
    }

    const transferNumber = generateDocNumber('TRF');
    const status = submitNow ? 'pending_approval' : 'draft';

    const [created] = await db
      .insert(stockTransfers)
      .values({
        transferNumber,
        fromWarehouseId: fromId,
        toWarehouseId: toId,
        fromOutletId: fromWh.outletId,
        toOutletId: toWh.outletId,
        status,
        notes: notes ? String(notes).trim() : null,
        requestedBy: user.id,
      })
      .returning();

    for (const raw of items) {
      const qty = roundQty(toNum(raw.requestedQty));
      if (!Number.isInteger(Number(raw.ingredientId)) || qty <= 0) continue;
      await db.insert(stockTransferItems).values({
        transferId: created.id,
        ingredientId: Number(raw.ingredientId),
        batchId: raw.batchId ? Number(raw.batchId) : null,
        requestedQty: qty.toFixed(4),
      });
    }

    if (submitNow) {
      await createApprovalRequestForEntity({
        transactionType: 'stock_transfer',
        entityId: created.id,
        refNumber: transferNumber,
        title: `Transfer ${fromWh.name} → ${toWh.name}`,
        amount: 0,
        outletId: toWh.outletId ?? fromWh.outletId,
        requestedBy: user.id,
        fallbackRoleCode: 'inventory_manager',
      });
    }

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: fromWh.outletId,
      action: 'transfer.create',
      entity: 'stock_transfers',
      entityId: created.id,
      newValue: { transferNumber, fromId, toId, status },
    });

    res.status(201).json({ transfer: created });
  } catch (err) {
    console.error('POST /stock-transfers error:', err);
    res.status(500).json({ error: 'Gagal membuat dokumen transfer stok.' });
  }
});

router.post('/stock-transfers/:id/action', requirePermission('transfer.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { action, receivedItems, notes } = req.body ?? {};
    const [trf] = await db.select().from(stockTransfers).where(eq(stockTransfers.id, id));
    if (!trf) {
      res.status(404).json({ error: 'Transfer tidak ditemukan.' });
      return;
    }

    const lines = await db.select().from(stockTransferItems).where(eq(stockTransferItems.transferId, id));
    const [fromWh] = await db.select().from(warehouses).where(eq(warehouses.id, trf.fromWarehouseId));
    const [toWh] = await db.select().from(warehouses).where(eq(warehouses.id, trf.toWarehouseId));

    if (action === 'approve') {
      if (!user.permissions.has('transfer.approve')) {
        res.status(403).json({ error: 'Anda tidak memiliki izin menyetujui transfer stok.' });
        return;
      }
      const [updated] = await db
        .update(stockTransfers)
        .set({ status: 'approved', approvedBy: user.id })
        .where(eq(stockTransfers.id, id))
        .returning();
      await db
        .update(approvalRequests)
        .set({ status: 'approved', decidedBy: user.id, decidedAt: new Date() })
        .where(
          and(
            eq(approvalRequests.transactionType, 'stock_transfer'),
            eq(approvalRequests.entityId, id),
            eq(approvalRequests.status, 'pending')
          )
        );
      res.json({ transfer: updated });
      return;
    }

    if (action === 'dispatch') {
      if (!['approved', 'draft'].includes(trf.status)) {
        res.status(400).json({ error: 'Transfer harus disetujui terlebih dahulu sebelum dikirim.' });
        return;
      }
      const fallbackOutletId = fromWh?.outletId ?? toWh?.outletId;
      if (!fallbackOutletId) {
        res.status(400).json({ error: 'Outlet referensi untuk ledger tidak ditemukan.' });
        return;
      }
      for (const line of lines) {
        const qty = roundQty(toNum(line.requestedQty));
        if (qty <= 0) continue;
        await recordStockMovement({
          outletId: fromWh?.outletId ?? fallbackOutletId,
          warehouseId: trf.fromWarehouseId,
          batchId: line.batchId,
          ingredientId: line.ingredientId,
          transactionType: 'transfer_out',
          qtyDelta: -qty,
          refType: 'transfer',
          refId: trf.transferNumber,
          idempotencyKey: `trf:${id}:out:${line.id}`,
          reason: `Kirim transfer ${trf.transferNumber} ke ${toWh?.name ?? 'tujuan'}`,
          recordedBy: user.id,
        });
        await db
          .update(stockTransferItems)
          .set({ dispatchedQty: qty.toFixed(4) })
          .where(eq(stockTransferItems.id, line.id));
      }
      const [updated] = await db
        .update(stockTransfers)
        .set({ status: 'in_transit', dispatchedBy: user.id, dispatchedAt: new Date() })
        .where(eq(stockTransfers.id, id))
        .returning();
      res.json({ transfer: updated });
      return;
    }

    if (action === 'receive') {
      if (trf.status !== 'in_transit') {
        res.status(400).json({ error: 'Hanya transfer berstatus In Transit yang dapat diterima.' });
        return;
      }
      const fallbackOutletId = toWh?.outletId ?? fromWh?.outletId;
      if (!fallbackOutletId) {
        res.status(400).json({ error: 'Outlet penerima tidak valid.' });
        return;
      }
      const recvMap = new Map<number, { receivedQty: number; varianceNote?: string }>();
      if (Array.isArray(receivedItems)) {
        for (const r of receivedItems) {
          recvMap.set(Number(r.id), {
            receivedQty: roundQty(Math.max(0, toNum(r.receivedQty))),
            varianceNote: r.varianceNote ? String(r.varianceNote).trim() : undefined,
          });
        }
      }

      let hasVariance = false;
      for (const line of lines) {
        const dispatched = toNum(line.dispatchedQty) || toNum(line.requestedQty);
        const override = recvMap.get(line.id);
        const recvQty = override ? override.receivedQty : dispatched;
        if (Math.abs(recvQty - dispatched) > 0.0001) hasVariance = true;

        if (recvQty > 0) {
          await recordStockMovement({
            outletId: toWh?.outletId ?? fallbackOutletId,
            warehouseId: trf.toWarehouseId,
            batchId: line.batchId,
            ingredientId: line.ingredientId,
            transactionType: 'transfer_in',
            qtyDelta: recvQty,
            refType: 'transfer',
            refId: trf.transferNumber,
            idempotencyKey: `trf:${id}:in:${line.id}`,
            reason: `Terima transfer ${trf.transferNumber} dari ${fromWh?.name ?? 'asal'}`,
            recordedBy: user.id,
          });
        }
        await db
          .update(stockTransferItems)
          .set({
            receivedQty: recvQty.toFixed(4),
            varianceNote: override?.varianceNote ?? line.varianceNote,
          })
          .where(eq(stockTransferItems.id, line.id));
      }

      const [updated] = await db
        .update(stockTransfers)
        .set({
          status: hasVariance ? 'partially_received' : 'received',
          receivedBy: user.id,
          receivedAt: new Date(),
          notes: notes ? `${trf.notes ?? ''} | Terima: ${String(notes).trim()}` : trf.notes,
        })
        .where(eq(stockTransfers.id, id))
        .returning();

      await logAudit({
        userId: user.id,
        userEmail: user.email,
        outletId: toWh?.outletId,
        action: 'transfer.receive',
        entity: 'stock_transfers',
        entityId: id,
        newValue: { status: updated.status, hasVariance },
      });

      res.json({ transfer: updated });
      return;
    }

    res.status(400).json({ error: 'Aksi transfer tidak dikenal.' });
  } catch (err) {
    console.error('POST /stock-transfers/:id/action error:', err);
    res.status(500).json({ error: 'Gagal memproses transfer stok.' });
  }
});

// ============================================================
// REPLENISHMENT / REORDER SUGGESTIONS
// ============================================================

router.get('/replenishment/suggestions', requirePermission('inventory.view'), async (_req, res) => {
  try {
    const ings = await db
      .select({
        id: ingredients.id,
        code: ingredients.code,
        name: ingredients.name,
        minimumStock: ingredients.minimumStock,
        reorderPoint: ingredients.reorderPoint,
        safetyStock: ingredients.safetyStock,
        maxStock: ingredients.maxStock,
        standardCost: ingredients.standardCost,
        conversionFactor: ingredients.conversionFactor,
        baseUomId: ingredients.baseUomId,
        purchaseUomId: ingredients.purchaseUomId,
        uomCode: unitsOfMeasure.code,
      })
      .from(ingredients)
      .innerJoin(unitsOfMeasure, eq(ingredients.baseUomId, unitsOfMeasure.id))
      .where(and(eq(ingredients.isActive, true), isNull(ingredients.deletedAt)));

    const whTotals = await db
      .select({
        ingredientId: warehouseStockBalances.ingredientId,
        totalQty: sql<string>`coalesce(sum(${warehouseStockBalances.currentQty}), 0)::text`,
      })
      .from(warehouseStockBalances)
      .groupBy(warehouseStockBalances.ingredientId);
    const totalMap = new Map(whTotals.map((t) => [t.ingredientId, toNum(t.totalQty)]));

    const suggestions = ings
      .map((ing) => {
        const currentQty = totalMap.get(ing.id) ?? 0;
        const threshold = toNum(ing.reorderPoint) > 0 ? toNum(ing.reorderPoint) : toNum(ing.minimumStock);
        const targetStock = toNum(ing.maxStock) > threshold ? toNum(ing.maxStock) : Math.max(threshold * 2, 1);
        if (currentQty > threshold) return null;
        const recommendedBaseQty = roundQty(Math.max(0, targetStock - currentQty));
        return {
          ingredientId: ing.id,
          code: ing.code,
          name: ing.name,
          uomCode: ing.uomCode,
          baseUomId: ing.baseUomId,
          purchaseUomId: ing.purchaseUomId,
          currentQty,
          reorderPoint: threshold,
          safetyStock: toNum(ing.safetyStock),
          recommendedQty: recommendedBaseQty,
          estimatedUnitCost: toNum(ing.standardCost),
          estimatedOrderValue: roundMoney(recommendedBaseQty * toNum(ing.standardCost)),
          urgency: currentQty <= 0 ? 'critical' : currentQty <= threshold * 0.5 ? 'high' : 'medium',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.currentQty - b.currentQty);

    res.json({ suggestions });
  } catch (err) {
    console.error('GET /replenishment/suggestions error:', err);
    res.status(500).json({ error: 'Gagal menghitung rekomendasi pembelian ulang.' });
  }
});

// ============================================================
// SIMPLE PRODUCTION MANAGEMENT (M11)
// ============================================================

router.get('/production/boms', requirePermission('production.view'), async (_req, res) => {
  try {
    const boms = await db.select().from(productionBoms).orderBy(productionBoms.name);
    const bomIds = boms.map((b) => b.id);
    const items = bomIds.length
      ? await db
          .select({
            id: productionBomItems.id,
            bomId: productionBomItems.bomId,
            ingredientId: productionBomItems.ingredientId,
            ingredientCode: ingredients.code,
            ingredientName: ingredients.name,
            quantity: productionBomItems.quantity,
            uomId: productionBomItems.uomId,
            uomCode: unitsOfMeasure.code,
            baseQuantity: productionBomItems.baseQuantity,
          })
          .from(productionBomItems)
          .innerJoin(ingredients, eq(productionBomItems.ingredientId, ingredients.id))
          .innerJoin(unitsOfMeasure, eq(productionBomItems.uomId, unitsOfMeasure.id))
          .where(inArray(productionBomItems.bomId, bomIds))
      : [];

    const ingRows = await db.select({ id: ingredients.id, name: ingredients.name }).from(ingredients);
    const ingMap = new Map(ingRows.map((i) => [i.id, i.name]));

    res.json({
      boms: boms.map((b) => ({
        ...b,
        outputIngredientName: ingMap.get(b.outputIngredientId) ?? '-',
        items: items.filter((i) => i.bomId === b.id),
      })),
    });
  } catch (err) {
    console.error('GET /production/boms error:', err);
    res.status(500).json({ error: 'Gagal memuat BOM produksi.' });
  }
});

router.post('/production/boms', requirePermission('production.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { code, name, outputIngredientId, standardYieldQty, shelfLifeDays, instructions, items } = req.body ?? {};
    if (!name || !outputIngredientId || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Nama BOM, bahan hasil, dan komposisi bahan baku wajib diisi.' });
      return;
    }
    const companyId = await getDefaultCompanyId();
    const [created] = await db
      .insert(productionBoms)
      .values({
        companyId,
        code: code ? String(code).trim().toUpperCase() : generateDocNumber('BOM'),
        name: String(name).trim(),
        outputIngredientId: Number(outputIngredientId),
        standardYieldQty: roundQty(Math.max(0.01, toNum(standardYieldQty) || 1)).toFixed(4),
        shelfLifeDays: Math.max(1, Math.min(365, Number(shelfLifeDays) || 7)),
        instructions: instructions ? String(instructions).trim() : null,
        createdBy: user.id,
      })
      .returning();

    for (const raw of items) {
      const qty = roundQty(toNum(raw.quantity));
      if (!Number.isInteger(Number(raw.ingredientId)) || !Number.isInteger(Number(raw.uomId)) || qty <= 0) continue;
      const baseQty = await convertToBaseQty(qty, Number(raw.uomId));
      await db.insert(productionBomItems).values({
        bomId: created.id,
        ingredientId: Number(raw.ingredientId),
        quantity: qty.toFixed(4),
        uomId: Number(raw.uomId),
        baseQuantity: baseQty.toFixed(4),
      });
    }

    res.status(201).json({ bom: created });
  } catch (err) {
    console.error('POST /production/boms error:', err);
    res.status(500).json({ error: 'Gagal menyimpan BOM produksi.' });
  }
});

router.get('/production/orders', requirePermission('production.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(productionOrders)
      .orderBy(desc(productionOrders.createdAt))
      .limit(100);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const boms = await db.select({ id: productionBoms.id, name: productionBoms.name }).from(productionBoms);
    const bomMap = new Map(boms.map((b) => [b.id, b.name]));
    const whs = await db.select({ id: warehouses.id, name: warehouses.name }).from(warehouses);
    const whMap = new Map(whs.map((w) => [w.id, w.name]));
    const outletMap = await getOutletNameMap();

    res.json({
      orders: visible.map((o) => ({
        ...o,
        bomName: bomMap.get(o.bomId) ?? '-',
        warehouseName: whMap.get(o.warehouseId) ?? '-',
        outletName: outletMap.get(o.outletId) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /production/orders error:', err);
    res.status(500).json({ error: 'Gagal memuat order produksi.' });
  }
});

router.post('/production/orders', requirePermission('production.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { bomId, outletId, warehouseId, plannedQty, notes } = req.body ?? {};
    const targetOutletId = Number(outletId);
    if (!Number.isInteger(targetOutletId) || !canAccessOutlet(user, targetOutletId)) {
      res.status(403).json({ error: 'Outlet tidak valid atau di luar akses Anda.' });
      return;
    }
    const [bom] = await db.select().from(productionBoms).where(eq(productionBoms.id, Number(bomId)));
    if (!bom) {
      res.status(404).json({ error: 'BOM produksi tidak ditemukan.' });
      return;
    }
    const plan = roundQty(toNum(plannedQty));
    if (plan <= 0) {
      res.status(400).json({ error: 'Jumlah rencana produksi harus lebih besar dari 0.' });
      return;
    }

    const [created] = await db
      .insert(productionOrders)
      .values({
        prodNumber: generateDocNumber('PRD'),
        bomId: bom.id,
        outletId: targetOutletId,
        warehouseId: Number(warehouseId),
        status: 'planned',
        plannedQty: plan.toFixed(4),
        notes: notes ? String(notes).trim() : null,
        createdBy: user.id,
      })
      .returning();

    res.status(201).json({ order: created });
  } catch (err) {
    console.error('POST /production/orders error:', err);
    res.status(500).json({ error: 'Gagal membuat order produksi.' });
  }
});

router.post('/production/orders/:id/complete', requirePermission('production.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const id = Number(req.params.id);
    const { actualQty, wasteQty, qcStatus, notes } = req.body ?? {};
    const [order] = await db.select().from(productionOrders).where(eq(productionOrders.id, id));
    if (!order || !canAccessOutlet(user, order.outletId)) {
      res.status(404).json({ error: 'Order produksi tidak ditemukan.' });
      return;
    }
    if (['completed', 'cancelled'].includes(order.status)) {
      res.status(400).json({ error: 'Order produksi ini sudah selesai atau dibatalkan.' });
      return;
    }

    const [bom] = await db.select().from(productionBoms).where(eq(productionBoms.id, order.bomId));
    if (!bom) {
      res.status(404).json({ error: 'BOM terkait tidak ditemukan.' });
      return;
    }
    const bomItems = await db.select().from(productionBomItems).where(eq(productionBomItems.bomId, bom.id));
    const planned = toNum(order.plannedQty);
    const actual = roundQty(Math.max(0, toNum(actualQty) || planned));
    const waste = roundQty(Math.max(0, toNum(wasteQty)));
    const scale = toNum(bom.standardYieldQty) > 0 ? planned / toNum(bom.standardYieldQty) : 1;
    const yieldPct = planned > 0 ? roundMoney((actual / planned) * 100) : 0;

    // Consume raw materials via Stock Ledger
    let totalRawCost = 0;
    for (const item of bomItems) {
      const consumeQty = roundQty(toNum(item.baseQuantity) * scale);
      if (consumeQty <= 0) continue;
      const [ing] = await db.select({ standardCost: ingredients.standardCost }).from(ingredients).where(eq(ingredients.id, item.ingredientId));
      totalRawCost += consumeQty * toNum(ing?.standardCost);

      await recordStockMovement({
        outletId: order.outletId,
        warehouseId: order.warehouseId,
        ingredientId: item.ingredientId,
        transactionType: 'production_consumption',
        qtyDelta: -consumeQty,
        refType: 'production',
        refId: order.prodNumber,
        idempotencyKey: `prod:${order.id}:in:${item.ingredientId}`,
        reason: `Konsumsi produksi ${order.prodNumber} (${bom.name})`,
        recordedBy: user.id,
      });
    }

    const unitOutputCost = actual > 0 ? roundMoney(totalRawCost / actual) : 0;
    const expiryDate = new Date(Date.now() + bom.shelfLifeDays * 86400 * 1000).toISOString().slice(0, 10);
    const batchNumber = `${order.prodNumber}-B1`;
    const companyId = await getDefaultCompanyId();
    const cleanQc = qcStatus === 'passed' ? 'passed' : qcStatus === 'failed' ? 'failed' : 'pending';

    const [batch] = await db
      .insert(inventoryBatches)
      .values({
        companyId,
        warehouseId: order.warehouseId,
        outletId: order.outletId,
        ingredientId: bom.outputIngredientId,
        batchNumber,
        sourceType: 'production',
        sourceRef: order.prodNumber,
        productionDate: todayDateStr(),
        receivedDate: todayDateStr(),
        expiryDate,
        initialQty: actual.toFixed(4),
        remainingQty: actual.toFixed(4),
        unitCost: unitOutputCost.toFixed(4),
        status: cleanQc === 'passed' ? 'available' : 'quarantine',
      })
      .returning();

    if (cleanQc !== 'failed' && actual > 0) {
      await recordStockMovement({
        outletId: order.outletId,
        warehouseId: order.warehouseId,
        batchId: batch.id,
        ingredientId: bom.outputIngredientId,
        transactionType: 'production_output',
        qtyDelta: actual,
        unitCostOverride: unitOutputCost,
        refType: 'production',
        refId: order.prodNumber,
        idempotencyKey: `prod:${order.id}:out:${bom.outputIngredientId}`,
        reason: `Hasil produksi ${order.prodNumber} (yield ${yieldPct}%)`,
        recordedBy: user.id,
      });
    }

    const [updated] = await db
      .update(productionOrders)
      .set({
        status: cleanQc === 'failed' ? 'rejected' : cleanQc === 'passed' ? 'completed' : 'qc_pending',
        actualQty: actual.toFixed(4),
        wasteQty: waste.toFixed(4),
        yieldPct: yieldPct.toFixed(2),
        totalCost: roundMoney(totalRawCost).toFixed(2),
        batchNumber,
        expiryDate,
        outputBatchId: batch.id,
        qcStatus: cleanQc,
        notes: notes ? String(notes).trim() : order.notes,
        completedBy: user.id,
        completedAt: new Date(),
      })
      .where(eq(productionOrders.id, id))
      .returning();

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      outletId: order.outletId,
      action: 'production.complete',
      entity: 'production_orders',
      entityId: id,
      newValue: { prodNumber: order.prodNumber, actual, waste, yieldPct, qcStatus: cleanQc },
    });

    res.json({ order: updated, batch });
  } catch (err) {
    console.error('POST /production/orders/:id/complete error:', err);
    res.status(500).json({ error: 'Gagal menyelesaikan order produksi.' });
  }
});

// ============================================================
// QUALITY CONTROL & NON-CONFORMANCES (M12)
// ============================================================

router.get('/quality/inspections', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(qualityInspections)
      .orderBy(desc(qualityInspections.inspectedAt))
      .limit(100);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const userMap = await getUserNameMap();
    const outletMap = await getOutletNameMap();

    res.json({
      inspections: visible.map((r) => ({
        ...r,
        inspectedByName: userMap.get(r.inspectedBy) ?? '-',
        outletName: outletMap.get(r.outletId) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /quality/inspections error:', err);
    res.status(500).json({ error: 'Gagal memuat data inspeksi mutu.' });
  }
});

router.post('/quality/inspections', requirePermission('quality.manage'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const { outletId, refType, refId, batchId, templateName, result, checklistJson, notes } = req.body ?? {};
    const targetOutletId = Number(outletId);
    if (!Number.isInteger(targetOutletId) || !canAccessOutlet(user, targetOutletId)) {
      res.status(403).json({ error: 'Outlet tidak valid atau di luar akses Anda.' });
      return;
    }
    if (!['passed', 'failed', 'quarantine'].includes(result)) {
      res.status(400).json({ error: 'Hasil inspeksi harus passed, failed, atau quarantine.' });
      return;
    }

    const [created] = await db
      .insert(qualityInspections)
      .values({
        inspectionNumber: generateDocNumber('QC'),
        outletId: targetOutletId,
        refType: String(refType || 'batch'),
        refId: String(refId || '-'),
        batchId: batchId ? Number(batchId) : null,
        templateName: String(templateName || 'Inspeksi Mutu Standar').trim(),
        result,
        checklistJson: checklistJson ?? [],
        notes: notes ? String(notes).trim() : null,
        inspectedBy: user.id,
      })
      .returning();

    if (batchId) {
      await db
        .update(inventoryBatches)
        .set({ status: result === 'passed' ? 'available' : result === 'quarantine' ? 'quarantine' : 'expired' })
        .where(eq(inventoryBatches.id, Number(batchId)));
    }

    if (result !== 'passed') {
      await db.insert(nonConformances).values({
        ncNumber: generateDocNumber('NC'),
        inspectionId: created.id,
        outletId: targetOutletId,
        severity: result === 'failed' ? 'high' : 'medium',
        description: `Temuan QC ${created.inspectionNumber}: ${notes ? String(notes).trim() : 'Hasil tidak lolos standar mutu.'}`,
        status: 'open',
        createdBy: user.id,
      });
    }

    res.status(201).json({ inspection: created });
  } catch (err) {
    console.error('POST /quality/inspections error:', err);
    res.status(500).json({ error: 'Gagal menyimpan inspeksi QC.' });
  }
});

router.get('/quality/non-conformances', requirePermission('inventory.view'), async (req: AuthRequest, res) => {
  try {
    const user = req.appUser!;
    const rows = await db
      .select()
      .from(nonConformances)
      .orderBy(desc(nonConformances.createdAt))
      .limit(100);
    const visible = rows.filter((r) => canAccessOutlet(user, r.outletId));
    const outletMap = await getOutletNameMap();
    res.json({
      nonConformances: visible.map((r) => ({
        ...r,
        outletName: outletMap.get(r.outletId) ?? '-',
      })),
    });
  } catch (err) {
    console.error('GET /quality/non-conformances error:', err);
    res.status(500).json({ error: 'Gagal memuat data non-conformance.' });
  }
});

router.put('/quality/non-conformances/:id', requirePermission('quality.manage'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { status, correctiveAction, dueDate } = req.body ?? {};
    const [existing] = await db.select().from(nonConformances).where(eq(nonConformances.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Non-conformance tidak ditemukan.' });
      return;
    }
    const nextStatus = ['open', 'in_progress', 'closed'].includes(status) ? status : existing.status;
    const [updated] = await db
      .update(nonConformances)
      .set({
        status: nextStatus,
        correctiveAction: correctiveAction !== undefined ? String(correctiveAction).trim() : existing.correctiveAction,
        dueDate: dueDate !== undefined ? String(dueDate) : existing.dueDate,
        closedAt: nextStatus === 'closed' ? new Date() : existing.closedAt,
      })
      .where(eq(nonConformances.id, id))
      .returning();

    res.json({ nonConformance: updated });
  } catch (err) {
    console.error('PUT /quality/non-conformances/:id error:', err);
    res.status(500).json({ error: 'Gagal memperbarui tindakan korektif.' });
  }
});

export default router;
