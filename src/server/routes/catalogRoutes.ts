import { Router } from 'express';
import { asc, desc, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  companies,
  discountConfigs,
  ingredientCategories,
  ingredientCostHistory,
  ingredients,
  modifierGroups,
  modifierOptions,
  paymentMethods,
  productCategories,
  productCostSnapshots,
  productModifierGroups,
  productPrices,
  products,
  recipeIngredients,
  recipes,
  recipeVersions,
  taxConfigs,
  unitsOfMeasure,
} from '../../db/schema.ts';
import { requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import { logAudit } from '../audit.ts';
import {
  calculateRecipeVersionCost,
  convertToBaseQty,
  recomputeProductCostSnapshot,
  recomputeRecipesUsingIngredient,
  roundMoney,
  toNum,
} from '../costing.ts';

const router = Router();

function safeError(res: { status: (c: number) => { json: (b: unknown) => void } }, label: string, err: unknown) {
  console.error(label, err);
  res.status(500).json({ error: 'Terjadi kesalahan sistem saat memproses katalog.' });
}

// Unified POS + Back-Office catalog snapshot (also cached to IndexedDB for offline POS)
router.get('/catalog', async (_req, res) => {
  try {
    const [
      catRows,
      prodRows,
      mgRows,
      moRows,
      pmgRows,
      uomRows,
      pmRows,
      taxRows,
      discRows,
      ingCatRows,
      ingRows,
      recipeRows,
      rvRows,
      snapRows,
    ] = await Promise.all([
      db.select().from(productCategories).where(isNull(productCategories.deletedAt)).orderBy(asc(productCategories.sortOrder)),
      db.select().from(products).where(isNull(products.deletedAt)).orderBy(asc(products.sortOrder), asc(products.name)),
      db.select().from(modifierGroups).orderBy(asc(modifierGroups.name)),
      db.select().from(modifierOptions).orderBy(asc(modifierOptions.sortOrder)),
      db.select().from(productModifierGroups).orderBy(asc(productModifierGroups.sortOrder)),
      db.select().from(unitsOfMeasure).orderBy(asc(unitsOfMeasure.code)),
      db.select().from(paymentMethods).orderBy(asc(paymentMethods.sortOrder)),
      db.select().from(taxConfigs),
      db.select().from(discountConfigs),
      db.select().from(ingredientCategories).orderBy(asc(ingredientCategories.name)),
      db.select().from(ingredients).where(isNull(ingredients.deletedAt)).orderBy(asc(ingredients.name)),
      db.select().from(recipes),
      db.select().from(recipeVersions).orderBy(desc(recipeVersions.versionNumber)),
      db.select().from(productCostSnapshots).orderBy(desc(productCostSnapshots.computedAt)),
    ]);

    const latestSnapByProd = new Map<number, (typeof snapRows)[number]>();
    for (const s of snapRows) {
      if (!latestSnapByProd.has(s.productId)) latestSnapByProd.set(s.productId, s);
    }

    const productsWithMeta = prodRows.map((p) => {
      const cat = catRows.find((c) => c.id === p.categoryId);
      const linkedGroupIds = pmgRows
        .filter((pmg) => pmg.productId === p.id)
        .map((pmg) => pmg.modifierGroupId);
      const recipe = recipeRows.find((r) => r.productId === p.id);
      const activeVersion = recipe?.activeVersionId
        ? rvRows.find((rv) => rv.id === recipe.activeVersionId)
        : null;
      const snap = latestSnapByProd.get(p.id);

      return {
        ...p,
        categoryName: cat?.name || '-',
        modifierGroupIds: linkedGroupIds,
        recipeId: recipe?.id ?? null,
        activeRecipeVersionId: activeVersion?.id ?? null,
        activeRecipeVersionNumber: activeVersion?.versionNumber ?? null,
        recipeCost: activeVersion?.estimatedCost ?? snap?.recipeCost ?? null,
        isCostComplete: activeVersion ? activeVersion.isCostComplete : false,
        grossProfit: snap?.grossProfit ?? null,
        grossMarginPct: snap?.grossMarginPct ?? null,
        foodCostPct: snap?.foodCostPct ?? null,
      };
    });

    const modifierGroupsWithOptions = mgRows.map((g) => ({
      ...g,
      options: moRows.filter((o) => o.groupId === g.id),
    }));

    res.json({
      categories: catRows,
      products: productsWithMeta,
      modifierGroups: modifierGroupsWithOptions,
      uoms: uomRows,
      paymentMethods: pmRows,
      taxes: taxRows,
      discounts: discRows,
      ingredientCategories: ingCatRows,
      ingredients: ingRows,
    });
  } catch (err) {
    safeError(res, 'GET /catalog error:', err);
  }
});

// Product categories
router.post('/categories', requirePermission('product.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    code: z.string().min(2).max(24),
    name: z.string().min(2).max(100),
    description: z.string().max(250).optional(),
    sortOrder: z.number().int().min(0).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data kategori tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [company] = await db.select().from(companies).limit(1);
    const [created] = await db
      .insert(productCategories)
      .values({
        companyId: company.id,
        code: parsed.data.code.toUpperCase().trim(),
        name: parsed.data.name.trim(),
        description: parsed.data.description ?? null,
        sortOrder: parsed.data.sortOrder ?? 10,
        createdBy: u.id,
        updatedBy: u.id,
      })
      .returning();
    await logAudit({ userId: u.id, userEmail: u.email, action: 'create_category', entity: 'product_category', entityId: created.id, newValue: created, ipAddress: req.ip });
    res.status(201).json({ category: created });
  } catch (err) {
    safeError(res, 'POST /categories error:', err);
  }
});

// Products CRUD
router.post('/products', requirePermission('product.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    sku: z.string().min(2).max(32),
    name: z.string().min(2).max(120),
    categoryId: z.number().int().positive(),
    productType: z.enum(['beverage', 'food', 'pastry', 'snack', 'beans', 'merchandise']).default('beverage'),
    sellingPrice: z.number().min(0),
    description: z.string().max(300).optional(),
    isTaxable: z.boolean().optional(),
    isAvailable: z.boolean().optional(),
    modifierGroupIds: z.array(z.number().int().positive()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data produk tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [company] = await db.select().from(companies).limit(1);
    const price = roundMoney(parsed.data.sellingPrice).toFixed(2);
    const [created] = await db
      .insert(products)
      .values({
        companyId: company.id,
        categoryId: parsed.data.categoryId,
        sku: parsed.data.sku.toUpperCase().trim(),
        name: parsed.data.name.trim(),
        productType: parsed.data.productType,
        sellingPrice: price,
        description: parsed.data.description ?? null,
        isTaxable: parsed.data.isTaxable ?? true,
        isAvailable: parsed.data.isAvailable ?? true,
        status: 'active',
        createdBy: u.id,
        updatedBy: u.id,
      })
      .returning();

    if (parsed.data.modifierGroupIds?.length) {
      for (let i = 0; i < parsed.data.modifierGroupIds.length; i++) {
        await db.insert(productModifierGroups).values({
          productId: created.id,
          modifierGroupId: parsed.data.modifierGroupIds[i],
          sortOrder: i + 1,
        });
      }
    }

    await db.insert(productPrices).values({
      productId: created.id,
      previousPrice: null,
      newPrice: price,
      reason: 'Harga awal produk baru',
      changedBy: u.id,
    });

    await logAudit({ userId: u.id, userEmail: u.email, action: 'create_product', entity: 'product', entityId: created.id, newValue: created, ipAddress: req.ip });
    res.status(201).json({ product: created });
  } catch (err) {
    safeError(res, 'POST /products error:', err);
  }
});

router.put('/products/:id', requirePermission('product.manage'), async (req: AuthRequest, res) => {
  const productId = Number(req.params.id);
  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'ID produk tidak valid.' });
    return;
  }
  const schema = z.object({
    name: z.string().min(2).max(120).optional(),
    categoryId: z.number().int().positive().optional(),
    sellingPrice: z.number().min(0).optional(),
    description: z.string().max(300).optional().nullable(),
    isAvailable: z.boolean().optional(),
    isTaxable: z.boolean().optional(),
    status: z.enum(['active', 'inactive']).optional(),
    priceChangeReason: z.string().max(200).optional(),
    modifierGroupIds: z.array(z.number().int().positive()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Perubahan produk tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [existing] = await db.select().from(products).where(eq(products.id, productId));
    if (!existing) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }

    const d = parsed.data;
    const nextPrice = d.sellingPrice !== undefined ? roundMoney(d.sellingPrice).toFixed(2) : existing.sellingPrice;
    const priceChanged = nextPrice !== existing.sellingPrice;

    const [updated] = await db
      .update(products)
      .set({
        name: d.name ?? existing.name,
        categoryId: d.categoryId ?? existing.categoryId,
        sellingPrice: nextPrice,
        description: d.description !== undefined ? d.description : existing.description,
        isAvailable: d.isAvailable !== undefined ? d.isAvailable : existing.isAvailable,
        isTaxable: d.isTaxable !== undefined ? d.isTaxable : existing.isTaxable,
        status: d.status ?? existing.status,
        updatedBy: u.id,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId))
      .returning();

    if (d.modifierGroupIds) {
      await db.delete(productModifierGroups).where(eq(productModifierGroups.productId, productId));
      for (let i = 0; i < d.modifierGroupIds.length; i++) {
        await db.insert(productModifierGroups).values({
          productId,
          modifierGroupId: d.modifierGroupIds[i],
          sortOrder: i + 1,
        });
      }
    }

    if (priceChanged) {
      await db.insert(productPrices).values({
        productId,
        previousPrice: existing.sellingPrice,
        newPrice: nextPrice,
        reason: d.priceChangeReason || 'Perubahan harga katalog',
        changedBy: u.id,
      });
      await recomputeProductCostSnapshot(productId, u.id);
    }

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      action: priceChanged ? 'change_product_price' : 'update_product',
      entity: 'product',
      entityId: productId,
      previousValue: { name: existing.name, sellingPrice: existing.sellingPrice, status: existing.status },
      newValue: { name: updated.name, sellingPrice: updated.sellingPrice, status: updated.status },
      reason: d.priceChangeReason,
      ipAddress: req.ip,
    });
    res.json({ product: updated });
  } catch (err) {
    safeError(res, 'PUT /products/:id error:', err);
  }
});

// Ingredients CRUD & cost history
router.post('/ingredients', requirePermission('inventory.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    code: z.string().min(2).max(24),
    name: z.string().min(2).max(120),
    categoryId: z.number().int().positive(),
    baseUomId: z.number().int().positive(),
    purchaseUomId: z.number().int().positive(),
    conversionFactor: z.number().positive(),
    minimumStock: z.number().min(0),
    standardCost: z.number().min(0).nullable().optional(),
    supplierRef: z.string().max(150).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data bahan baku tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [company] = await db.select().from(companies).limit(1);
    const costStr = parsed.data.standardCost != null ? parsed.data.standardCost.toFixed(4) : null;
    const [created] = await db
      .insert(ingredients)
      .values({
        companyId: company.id,
        categoryId: parsed.data.categoryId,
        code: parsed.data.code.toUpperCase().trim(),
        name: parsed.data.name.trim(),
        baseUomId: parsed.data.baseUomId,
        purchaseUomId: parsed.data.purchaseUomId,
        conversionFactor: parsed.data.conversionFactor.toFixed(4),
        minimumStock: parsed.data.minimumStock.toFixed(4),
        standardCost: costStr,
        supplierRef: parsed.data.supplierRef ?? null,
        createdBy: u.id,
        updatedBy: u.id,
      })
      .returning();

    if (costStr != null) {
      await db.insert(ingredientCostHistory).values({
        ingredientId: created.id,
        previousCost: null,
        newCost: costStr,
        reason: 'Biaya standar awal',
        changedBy: u.id,
      });
    }

    await logAudit({ userId: u.id, userEmail: u.email, action: 'create_ingredient', entity: 'ingredient', entityId: created.id, newValue: created, ipAddress: req.ip });
    res.status(201).json({ ingredient: created });
  } catch (err) {
    safeError(res, 'POST /ingredients error:', err);
  }
});

router.put('/ingredients/:id', requirePermission('inventory.manage'), async (req: AuthRequest, res) => {
  const ingId = Number(req.params.id);
  if (!Number.isInteger(ingId) || ingId <= 0) {
    res.status(400).json({ error: 'ID bahan tidak valid.' });
    return;
  }
  const schema = z.object({
    name: z.string().min(2).max(120).optional(),
    minimumStock: z.number().min(0).optional(),
    standardCost: z.number().min(0).nullable().optional(),
    costReason: z.string().max(200).optional(),
    isActive: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Perubahan bahan baku tidak valid.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [existing] = await db.select().from(ingredients).where(eq(ingredients.id, ingId));
    if (!existing) {
      res.status(404).json({ error: 'Bahan baku tidak ditemukan.' });
      return;
    }

    const d = parsed.data;
    const nextCost = d.standardCost !== undefined ? (d.standardCost === null ? null : d.standardCost.toFixed(4)) : existing.standardCost;
    const costChanged = nextCost !== existing.standardCost;

    const [updated] = await db
      .update(ingredients)
      .set({
        name: d.name ?? existing.name,
        minimumStock: d.minimumStock !== undefined ? d.minimumStock.toFixed(4) : existing.minimumStock,
        standardCost: nextCost,
        isActive: d.isActive !== undefined ? d.isActive : existing.isActive,
        updatedBy: u.id,
        updatedAt: new Date(),
      })
      .where(eq(ingredients.id, ingId))
      .returning();

    if (costChanged && nextCost !== null) {
      await db.insert(ingredientCostHistory).values({
        ingredientId: ingId,
        previousCost: existing.standardCost,
        newCost: nextCost,
        reason: d.costReason || 'Pembaruan harga bahan baku',
        changedBy: u.id,
      });
    }
    if (costChanged) {
      await recomputeRecipesUsingIngredient(ingId, u.id);
    }

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      action: costChanged ? 'update_ingredient_cost' : 'update_ingredient',
      entity: 'ingredient',
      entityId: ingId,
      previousValue: { standardCost: existing.standardCost, minimumStock: existing.minimumStock },
      newValue: { standardCost: updated.standardCost, minimumStock: updated.minimumStock },
      reason: d.costReason,
      ipAddress: req.ip,
    });

    res.json({ ingredient: updated });
  } catch (err) {
    safeError(res, 'PUT /ingredients/:id error:', err);
  }
});

// Recipes & versioning
router.get('/recipes', requirePermission('recipe.view'), async (_req, res) => {
  try {
    const [recipeRows, versionRows, riRows, prodRows, ingRows, uomRows] = await Promise.all([
      db.select().from(recipes).orderBy(asc(recipes.code)),
      db.select().from(recipeVersions).orderBy(desc(recipeVersions.versionNumber)),
      db.select().from(recipeIngredients),
      db.select().from(products),
      db.select().from(ingredients),
      db.select().from(unitsOfMeasure),
    ]);

    const result = recipeRows.map((r) => {
      const prod = prodRows.find((p) => p.id === r.productId);
      const versions = versionRows
        .filter((v) => v.recipeId === r.id)
        .map((v) => {
          const lines = riRows
            .filter((li) => li.recipeVersionId === v.id)
            .map((li) => {
              const ing = ingRows.find((i) => i.id === li.ingredientId);
              const uom = uomRows.find((u) => u.id === li.uomId);
              const baseQty = toNum(li.baseQuantity);
              const unitCost = ing?.standardCost != null ? toNum(ing.standardCost) : null;
              return {
                ...li,
                ingredientName: ing?.name || '-',
                ingredientCode: ing?.code || '-',
                uomCode: uom?.code || '-',
                unitCost,
                lineCost: unitCost != null ? roundMoney(baseQty * unitCost) : null,
              };
            });
          return { ...v, ingredients: lines };
        });

      const activeVersion = versions.find((v) => v.id === r.activeVersionId) || versions[0] || null;
      const sellingPrice = prod ? toNum(prod.sellingPrice) : 0;
      const recipeCost = activeVersion?.isCostComplete && activeVersion.estimatedCost != null
        ? toNum(activeVersion.estimatedCost)
        : null;
      const grossProfit = recipeCost != null ? roundMoney(sellingPrice - recipeCost) : null;
      const grossMarginPct = grossProfit != null && sellingPrice > 0 ? roundMoney((grossProfit / sellingPrice) * 100) : null;
      const foodCostPct = recipeCost != null && sellingPrice > 0 ? roundMoney((recipeCost / sellingPrice) * 100) : null;

      return {
        ...r,
        productName: prod?.name || '-',
        productSku: prod?.sku || '-',
        sellingPrice,
        recipeCost,
        isCostComplete: Boolean(activeVersion?.isCostComplete),
        grossProfit,
        grossMarginPct,
        foodCostPct,
        activeVersion,
        versions,
      };
    });

    res.json({ recipes: result });
  } catch (err) {
    safeError(res, 'GET /recipes error:', err);
  }
});

// Create new recipe version (preserves historical versions!)
router.post('/recipes', requirePermission('recipe.manage'), async (req: AuthRequest, res) => {
  const schema = z.object({
    productId: z.number().int().positive(),
    yieldQty: z.number().positive().default(1),
    standardPortion: z.string().max(60).optional(),
    prepTimeSeconds: z.number().int().min(0).optional(),
    instructions: z.string().max(1500).optional(),
    ingredients: z
      .array(
        z.object({
          ingredientId: z.number().int().positive(),
          quantity: z.number().positive(),
          uomId: z.number().int().positive(),
          notes: z.string().max(200).optional(),
        })
      )
      .min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Data resep tidak valid. Minimal 1 bahan baku.' });
    return;
  }
  try {
    const u = req.appUser!;
    const [prod] = await db.select().from(products).where(eq(products.id, parsed.data.productId));
    if (!prod) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }

    let [rec] = await db.select().from(recipes).where(eq(recipes.productId, prod.id));
    if (!rec) {
      const [company] = await db.select().from(companies).limit(1);
      [rec] = await db
        .insert(recipes)
        .values({
          companyId: company.id,
          productId: prod.id,
          code: `RCP-${prod.sku}`,
          name: `Resep ${prod.name}`,
          status: 'active',
          createdBy: u.id,
          updatedBy: u.id,
        })
        .returning();
    }

    const existingVersions = await db
      .select()
      .from(recipeVersions)
      .where(eq(recipeVersions.recipeId, rec.id))
      .orderBy(desc(recipeVersions.versionNumber));
    const nextVersionNumber = (existingVersions[0]?.versionNumber || 0) + 1;

    // Archive old active versions so history stays intact
    await db
      .update(recipeVersions)
      .set({ status: 'archived' })
      .where(eq(recipeVersions.recipeId, rec.id));

    const [rv] = await db
      .insert(recipeVersions)
      .values({
        recipeId: rec.id,
        versionNumber: nextVersionNumber,
        effectiveDate: new Date().toISOString().slice(0, 10),
        yieldQty: parsed.data.yieldQty.toFixed(4),
        standardPortion: parsed.data.standardPortion || '1 porsi',
        prepTimeSeconds: parsed.data.prepTimeSeconds ?? 90,
        instructions: parsed.data.instructions ?? null,
        status: 'active',
        createdBy: u.id,
      })
      .returning();

    for (const line of parsed.data.ingredients) {
      const baseQty = await convertToBaseQty(line.quantity, line.uomId);
      await db.insert(recipeIngredients).values({
        recipeVersionId: rv.id,
        ingredientId: line.ingredientId,
        quantity: line.quantity.toFixed(4),
        uomId: line.uomId,
        baseQuantity: baseQty.toFixed(4),
        notes: line.notes ?? null,
      });
    }

    await db
      .update(recipes)
      .set({ activeVersionId: rv.id, updatedBy: u.id, updatedAt: new Date() })
      .where(eq(recipes.id, rec.id));

    const cost = await calculateRecipeVersionCost(rv.id);
    const snapshot = await recomputeProductCostSnapshot(prod.id, u.id);

    await logAudit({
      userId: u.id,
      userEmail: u.email,
      action: nextVersionNumber === 1 ? 'create_recipe' : 'create_recipe_version',
      entity: 'recipe',
      entityId: rec.id,
      newValue: { versionNumber: nextVersionNumber, estimatedCost: cost.estimatedCost, isCostComplete: cost.isCostComplete },
      ipAddress: req.ip,
    });

    res.status(201).json({ recipe: rec, version: rv, cost, snapshot });
  } catch (err) {
    safeError(res, 'POST /recipes error:', err);
  }
});

// Costing report snapshot
router.get('/costing', requirePermission('recipe.view'), async (_req, res) => {
  try {
    const [prodRows, catRows, recRows, rvRows] = await Promise.all([
      db.select().from(products).where(isNull(products.deletedAt)).orderBy(asc(products.name)),
      db.select().from(productCategories),
      db.select().from(recipes),
      db.select().from(recipeVersions),
    ]);

    const items = prodRows.map((p) => {
      const cat = catRows.find((c) => c.id === p.categoryId);
      const rec = recRows.find((r) => r.productId === p.id);
      const rv = rec?.activeVersionId ? rvRows.find((v) => v.id === rec.activeVersionId) : null;
      const sellingPrice = toNum(p.sellingPrice);
      const isComplete = Boolean(rv?.isCostComplete && rv.estimatedCost != null);
      const recipeCost = isComplete ? toNum(rv!.estimatedCost) : null;
      const grossProfit = recipeCost != null ? roundMoney(sellingPrice - recipeCost) : null;
      const grossMarginPct = grossProfit != null && sellingPrice > 0 ? roundMoney((grossProfit / sellingPrice) * 100) : null;
      const foodCostPct = recipeCost != null && sellingPrice > 0 ? roundMoney((recipeCost / sellingPrice) * 100) : null;

      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        categoryName: cat?.name || '-',
        sellingPrice,
        recipeVersion: rv ? `v${rv.versionNumber}` : null,
        recipeCost,
        isCostComplete: isComplete,
        grossProfit,
        grossMarginPct,
        foodCostPct,
      };
    });

    res.json({ costing: items });
  } catch (err) {
    safeError(res, 'GET /costing error:', err);
  }
});

// Price history
router.get('/products/:id/price-history', requirePermission('product.view'), async (req, res) => {
  const productId = Number(req.params.id);
  if (!Number.isInteger(productId) || productId <= 0) {
    res.status(400).json({ error: 'ID produk tidak valid.' });
    return;
  }
  try {
    const rows = await db
      .select()
      .from(productPrices)
      .where(eq(productPrices.productId, productId))
      .orderBy(desc(productPrices.createdAt));
    res.json({ history: rows });
  } catch (err) {
    safeError(res, 'GET /products/:id/price-history error:', err);
  }
});

export default router;
