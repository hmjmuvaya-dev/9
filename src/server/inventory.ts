import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  ingredients,
  inventoryBalances,
  orderItemModifiers,
  orderItems,
  recipeIngredients,
  stockLedger,
  warehouseStockBalances,
} from '../db/schema.ts';
import { roundQty, toNum } from './costing.ts';

type StockTxType =
  | 'opening_balance'
  | 'goods_receipt'
  | 'sales_consumption'
  | 'transfer_out'
  | 'transfer_in'
  | 'production_consumption'
  | 'production_output'
  | 'waste'
  | 'expiry_loss'
  | 'return'
  | 'stock_adjustment'
  | 'stock_count_adjustment'
  | 'reversal';

export interface MovementInput {
  outletId: number;
  warehouseId?: number | null;
  batchId?: number | null;
  ingredientId: number;
  transactionType: StockTxType;
  qtyDelta: number; // positive = in, negative = out
  unitCostOverride?: number | null;
  refType: string;
  refId: string;
  idempotencyKey?: string;
  reason?: string | null;
  recordedBy?: number | null;
}

export async function recordStockMovement(input: MovementInput) {
  // Check idempotency key FIRST so duplicate sync/retries never double-post
  if (input.idempotencyKey) {
    const existing = await db
      .select()
      .from(stockLedger)
      .where(eq(stockLedger.idempotencyKey, input.idempotencyKey));
    if (existing[0]) {
      return { entry: existing[0], duplicated: true };
    }
  }

  const [ing] = await db
    .select({ standardCost: ingredients.standardCost })
    .from(ingredients)
    .where(eq(ingredients.id, input.ingredientId));

  const unitCost =
    input.unitCostOverride !== undefined && input.unitCostOverride !== null
      ? input.unitCostOverride.toFixed(4)
      : (ing?.standardCost ?? null);

  return await db.transaction(async (tx) => {
    if (input.idempotencyKey) {
      const existing = await tx
        .select()
        .from(stockLedger)
        .where(eq(stockLedger.idempotencyKey, input.idempotencyKey));
      if (existing[0]) {
        return { entry: existing[0], duplicated: true };
      }
    }

    const delta = roundQty(input.qtyDelta);

    // Update outlet-level inventory balance (single source of truth for Phase 1 & outlet dashboards)
    const [balRow] = await tx
      .select()
      .from(inventoryBalances)
      .where(
        and(
          eq(inventoryBalances.outletId, input.outletId),
          eq(inventoryBalances.ingredientId, input.ingredientId)
        )
      );

    const currentQty = balRow ? toNum(balRow.currentQty) : 0;
    const nextQty = roundQty(currentQty + delta);

    if (balRow) {
      await tx
        .update(inventoryBalances)
        .set({ currentQty: nextQty.toFixed(4), updatedAt: new Date() })
        .where(eq(inventoryBalances.id, balRow.id));
    } else {
      await tx.insert(inventoryBalances).values({
        outletId: input.outletId,
        ingredientId: input.ingredientId,
        currentQty: nextQty.toFixed(4),
      });
    }

    // Update warehouse-level balance when warehouseId is provided
    let whBalanceAfter = nextQty;
    if (input.warehouseId) {
      const [whBal] = await tx
        .select()
        .from(warehouseStockBalances)
        .where(
          and(
            eq(warehouseStockBalances.warehouseId, input.warehouseId),
            eq(warehouseStockBalances.ingredientId, input.ingredientId)
          )
        );
      const whCur = whBal ? toNum(whBal.currentQty) : 0;
      whBalanceAfter = roundQty(whCur + delta);
      if (whBal) {
        await tx
          .update(warehouseStockBalances)
          .set({ currentQty: whBalanceAfter.toFixed(4), updatedAt: new Date() })
          .where(eq(warehouseStockBalances.id, whBal.id));
      } else {
        await tx.insert(warehouseStockBalances).values({
          warehouseId: input.warehouseId,
          ingredientId: input.ingredientId,
          currentQty: whBalanceAfter.toFixed(4),
        });
      }
    }

    const [entry] = await tx
      .insert(stockLedger)
      .values({
        outletId: input.outletId,
        warehouseId: input.warehouseId ?? null,
        batchId: input.batchId ?? null,
        ingredientId: input.ingredientId,
        transactionType: input.transactionType,
        qtyDelta: delta.toFixed(4),
        unitCostSnapshot: unitCost,
        balanceAfter: (input.warehouseId ? whBalanceAfter : nextQty).toFixed(4),
        refType: input.refType,
        refId: input.refId,
        idempotencyKey: input.idempotencyKey ?? null,
        reason: input.reason ?? null,
        recordedBy: input.recordedBy ?? null,
      })
      .returning();

    return { entry, duplicated: false };
  });
}

export async function consumeStockForPaidOrder(
  orderId: number,
  outletId: number,
  orderNumber: string,
  userId?: number | null
): Promise<number> {
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  let movementsCreated = 0;

  for (const item of items) {
    const orderQty = toNum(item.quantity);
    if (orderQty <= 0) continue;

    // 1. Recipe version ingredients
    if (item.recipeVersionId) {
      const rIngs = await db
        .select()
        .from(recipeIngredients)
        .where(eq(recipeIngredients.recipeVersionId, item.recipeVersionId));

      for (const ri of rIngs) {
        const deduct = roundQty(toNum(ri.baseQuantity) * orderQty);
        if (deduct <= 0) continue;
        const res = await recordStockMovement({
          outletId,
          ingredientId: ri.ingredientId,
          transactionType: 'sales_consumption',
          qtyDelta: -deduct,
          refType: 'order',
          refId: orderNumber,
          idempotencyKey: `order:${orderId}:item:${item.id}:ing:${ri.ingredientId}`,
          reason: `Konsumsi resep ${item.productNameSnapshot} × ${orderQty}`,
          recordedBy: userId,
        });
        if (!res.duplicated) movementsCreated += 1;
      }
    }

    // 2. Modifier ingredients
    const mods = await db
      .select()
      .from(orderItemModifiers)
      .where(eq(orderItemModifiers.orderItemId, item.id));

    for (const mod of mods) {
      if (!mod.ingredientId || !mod.ingredientBaseQty) continue;
      const deduct = roundQty(toNum(mod.ingredientBaseQty) * orderQty);
      if (deduct <= 0) continue;
      const res = await recordStockMovement({
        outletId,
        ingredientId: mod.ingredientId,
        transactionType: 'sales_consumption',
        qtyDelta: -deduct,
        refType: 'order',
        refId: orderNumber,
        idempotencyKey: `order:${orderId}:item:${item.id}:mod:${mod.id}:ing:${mod.ingredientId}`,
        reason: `Konsumsi modifier ${mod.optionNameSnapshot} (${item.productNameSnapshot}) × ${orderQty}`,
        recordedBy: userId,
      });
      if (!res.duplicated) movementsCreated += 1;
    }
  }

  return movementsCreated;
}

export async function reverseStockForOrder(
  orderId: number,
  outletId: number,
  orderNumber: string,
  reason: string,
  userId?: number | null
): Promise<number> {
  const original = await db
    .select()
    .from(stockLedger)
    .where(
      and(
        eq(stockLedger.outletId, outletId),
        eq(stockLedger.refType, 'order'),
        eq(stockLedger.refId, orderNumber),
        eq(stockLedger.transactionType, 'sales_consumption')
      )
    );

  let reversed = 0;
  for (const row of original) {
    const qtyBack = roundQty(-toNum(row.qtyDelta));
    if (qtyBack <= 0) continue;
    const res = await recordStockMovement({
      outletId,
      ingredientId: row.ingredientId,
      transactionType: 'reversal',
      qtyDelta: qtyBack,
      refType: 'order_reversal',
      refId: orderNumber,
      idempotencyKey: `reverse:ledger:${row.id}`,
      reason: `Pembalikan stok (${reason})`,
      recordedBy: userId,
    });
    if (!res.duplicated) reversed += 1;
  }
  return reversed;
}
