import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  ingredients,
  productCostSnapshots,
  products,
  recipeIngredients,
  recipes,
  recipeVersions,
  unitsOfMeasure,
} from '../db/schema.ts';

export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function roundQty(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

export function toNum(val: string | number | null | undefined): number {
  if (val == null || val === '') return 0;
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : 0;
}

export async function convertToBaseQty(quantity: number, uomId: number): Promise<number> {
  const [uom] = await db.select().from(unitsOfMeasure).where(eq(unitsOfMeasure.id, uomId));
  if (!uom) {
    throw new Error('Satuan (UOM) tidak ditemukan.');
  }
  return roundQty(quantity * toNum(uom.conversionToBase));
}

export interface RecipeCostResult {
  recipeVersionId: number;
  estimatedCost: number | null;
  isCostComplete: boolean;
  missingIngredients: string[];
  lines: {
    ingredientId: number;
    ingredientName: string;
    quantity: number;
    baseQuantity: number;
    unitCost: number | null;
    lineCost: number | null;
  }[];
}

export async function calculateRecipeVersionCost(
  recipeVersionId: number
): Promise<RecipeCostResult> {
  const [rv] = await db
    .select()
    .from(recipeVersions)
    .where(eq(recipeVersions.id, recipeVersionId));
  if (!rv) {
    throw new Error('Versi resep tidak ditemukan.');
  }

  const rows = await db
    .select({
      ingredientId: recipeIngredients.ingredientId,
      quantity: recipeIngredients.quantity,
      baseQuantity: recipeIngredients.baseQuantity,
      ingredientName: ingredients.name,
      standardCost: ingredients.standardCost,
    })
    .from(recipeIngredients)
    .innerJoin(ingredients, eq(recipeIngredients.ingredientId, ingredients.id))
    .where(eq(recipeIngredients.recipeVersionId, recipeVersionId));

  let totalCost = 0;
  let isComplete = rows.length > 0;
  const missingIngredients: string[] = [];

  const lines = rows.map((row) => {
    const baseQty = toNum(row.baseQuantity);
    const hasCost = row.standardCost !== null && row.standardCost !== '';
    if (!hasCost) {
      isComplete = false;
      missingIngredients.push(row.ingredientName);
      return {
        ingredientId: row.ingredientId,
        ingredientName: row.ingredientName,
        quantity: toNum(row.quantity),
        baseQuantity: baseQty,
        unitCost: null,
        lineCost: null,
      };
    }
    const unitCost = toNum(row.standardCost);
    const lineCost = roundMoney(baseQty * unitCost);
    totalCost += lineCost;
    return {
      ingredientId: row.ingredientId,
      ingredientName: row.ingredientName,
      quantity: toNum(row.quantity),
      baseQuantity: baseQty,
      unitCost,
      lineCost,
    };
  });

  const yieldQty = toNum(rv.yieldQty) || 1;
  const estimatedCost = isComplete ? roundMoney(totalCost / yieldQty) : null;

  await db
    .update(recipeVersions)
    .set({
      estimatedCost: estimatedCost != null ? estimatedCost.toFixed(2) : null,
      isCostComplete: isComplete,
    })
    .where(eq(recipeVersions.id, recipeVersionId));

  return {
    recipeVersionId,
    estimatedCost,
    isCostComplete: isComplete,
    missingIngredients,
    lines,
  };
}

export async function recomputeProductCostSnapshot(
  productId: number,
  userId?: number | null
) {
  const [product] = await db.select().from(products).where(eq(products.id, productId));
  if (!product) return null;

  const [recipe] = await db.select().from(recipes).where(eq(recipes.productId, productId));
  if (!recipe || !recipe.activeVersionId) {
    return null;
  }

  const costResult = await calculateRecipeVersionCost(recipe.activeVersionId);
  const sellingPrice = toNum(product.sellingPrice);
  const recipeCost = costResult.estimatedCost;

  const grossProfit =
    costResult.isCostComplete && recipeCost != null
      ? roundMoney(sellingPrice - recipeCost)
      : null;
  const grossMarginPct =
    grossProfit != null && sellingPrice > 0
      ? roundMoney((grossProfit / sellingPrice) * 100)
      : null;
  const foodCostPct =
    recipeCost != null && sellingPrice > 0
      ? roundMoney((recipeCost / sellingPrice) * 100)
      : null;

  const [snapshot] = await db
    .insert(productCostSnapshots)
    .values({
      productId,
      recipeVersionId: recipe.activeVersionId,
      sellingPrice: sellingPrice.toFixed(2),
      recipeCost: recipeCost != null ? recipeCost.toFixed(2) : null,
      grossProfit: grossProfit != null ? grossProfit.toFixed(2) : null,
      grossMarginPct: grossMarginPct != null ? grossMarginPct.toFixed(2) : null,
      foodCostPct: foodCostPct != null ? foodCostPct.toFixed(2) : null,
      isCostComplete: costResult.isCostComplete,
      computedBy: userId ?? null,
    })
    .returning();

  return snapshot;
}

export async function recomputeRecipesUsingIngredient(
  ingredientId: number,
  userId?: number | null
): Promise<void> {
  const rows = await db
    .select({
      recipeVersionId: recipeIngredients.recipeVersionId,
      productId: recipes.productId,
    })
    .from(recipeIngredients)
    .innerJoin(recipeVersions, eq(recipeIngredients.recipeVersionId, recipeVersions.id))
    .innerJoin(recipes, eq(recipeVersions.recipeId, recipes.id))
    .where(eq(recipeIngredients.ingredientId, ingredientId));

  const seenVersions = new Set<number>();
  const seenProducts = new Set<number>();
  for (const r of rows) {
    if (!seenVersions.has(r.recipeVersionId)) {
      seenVersions.add(r.recipeVersionId);
      await calculateRecipeVersionCost(r.recipeVersionId);
    }
    if (!seenProducts.has(r.productId)) {
      seenProducts.add(r.productId);
      await recomputeProductCostSnapshot(r.productId, userId);
    }
  }
}
