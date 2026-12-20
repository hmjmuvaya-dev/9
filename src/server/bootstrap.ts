import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  accountCategories,
  accountingPeriods,
  accounts,
  approvalWorkflows,
  areas,
  automationRules,
  bankAccounts,
  businessUnits,
  checklistTemplates,
  companies,
  costCenters,
  discountConfigs,
  employeeDepartments,
  employeePositions,
  expenseCategories,
  ingredientCategories,
  ingredients,
  inventoryBalances,
  kpiDefinitions,
  loyaltyRules,
  membershipTiers,
  modifierGroups,
  modifierOptions,
  outlets,
  payComponents,
  paymentMethods,
  permissions,
  productCategories,
  productModifierGroups,
  products,
  recipeIngredients,
  recipes,
  recipeVersions,
  regions,
  roastProfiles,
  rolePermissions,
  roles,
  salesChannels,
  shiftTemplates,
  stockLedger,
  taxConfigs,
  trainingPrograms,
  unitsOfMeasure,
  warehouses,
  warehouseStockBalances,
} from '../db/schema.ts';
import { DEFAULT_PERMISSIONS, DEFAULT_ROLES } from './permissions.ts';
import { recomputeProductCostSnapshot } from './costing.ts';

let bootstrapPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = runSeed().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  return bootstrapPromise;
}

async function runSeed(): Promise<void> {
  // 1. Seed Roles & Permissions (always idempotent)
  const existingPerms = await db.select().from(permissions);
  const permMap = new Map<string, number>();
  for (const p of existingPerms) permMap.set(p.code, p.id);

  for (const p of DEFAULT_PERMISSIONS) {
    if (!permMap.has(p.code)) {
      const [inserted] = await db
        .insert(permissions)
        .values({ code: p.code, module: p.module, name: p.name })
        .onConflictDoNothing()
        .returning();
      if (inserted) {
        permMap.set(inserted.code, inserted.id);
      } else {
        const [found] = await db.select().from(permissions).where(eq(permissions.code, p.code));
        if (found) permMap.set(found.code, found.id);
      }
    }
  }

  const existingRoles = await db.select().from(roles);
  const roleMap = new Map<string, number>();
  for (const r of existingRoles) roleMap.set(r.code, r.id);

  for (const r of DEFAULT_ROLES) {
    let roleId = roleMap.get(r.code);
    if (!roleId) {
      const [inserted] = await db
        .insert(roles)
        .values({
          code: r.code,
          name: r.name,
          description: r.description,
          level: r.level,
          isSystem: true,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) {
        roleId = inserted.id;
      } else {
        const [found] = await db.select().from(roles).where(eq(roles.code, r.code));
        roleId = found?.id;
      }
      if (roleId) {
        roleMap.set(r.code, roleId);
      }
    }
    // Always sync new permissions onto existing roles (idempotent)
    if (roleId) {
      for (const pCode of r.permissions) {
        const permId = permMap.get(pCode);
        if (permId) {
          await db
            .insert(rolePermissions)
            .values({ roleId, permissionId: permId })
            .onConflictDoNothing();
        }
      }
    }
  }

  // 2. Check if Company already exists — if yes, ensure Phase 2 baseline rows exist & return
  const [{ cnt }] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(companies);
  if (cnt > 0) {
    await ensurePhase2Baseline();
    await ensurePhase3Baseline();
    return;
  }

  // 3. Company, Business Unit & Pilot Outlet [ASUMSI — configurable]
  const [company] = await db
    .insert(companies)
    .values({
      code: 'CMP-001',
      name: 'Kopi Nusantara [ASUMSI]',
      legalName: 'PT Kopi Nusantara Mandiri [ASUMSI — Sesuaikan di Pengaturan]',
      currency: 'IDR',
      timezone: 'Asia/Jakarta',
      taxIncluded: false,
      isActive: true,
    })
    .returning();

  const [bu] = await db
    .insert(businessUnits)
    .values({
      companyId: company.id,
      code: 'BU-CAFE',
      name: 'Outlet Coffee Shop',
      description: 'Unit operasional gerai kopi ritel [ASUMSI]',
    })
    .returning();

  const [outlet] = await db
    .insert(outlets)
    .values({
      companyId: company.id,
      businessUnitId: bu.id,
      code: 'OUT-001',
      name: 'Outlet Pilot 01 — Pusat',
      address: 'Jl. Contoh Utama No. 1 [Ubah di Pengaturan Outlet]',
      city: 'Jakarta',
      openingHours: '07:00 - 22:00',
      timezone: 'Asia/Jakarta',
      taxRatePercent: '10.00',
      serviceChargePercent: '0.00',
      openingCashDefault: '500000.00',
      receiptHeader: 'KOPI NUSANTARA [ASUMSI]',
      receiptFooter: 'Terima kasih! Simpan struk sebagai bukti transaksi.',
      maxCashierDiscountPct: '10.00',
      status: 'active',
    })
    .returning();

  // 4. Units of Measure
  const uomSeed = [
    { code: 'g', name: 'Gram', dimension: 'weight', baseCode: 'g', conversionToBase: '1.000000' },
    { code: 'kg', name: 'Kilogram', dimension: 'weight', baseCode: 'g', conversionToBase: '1000.000000' },
    { code: 'ml', name: 'Mililiter', dimension: 'volume', baseCode: 'ml', conversionToBase: '1.000000' },
    { code: 'l', name: 'Liter', dimension: 'volume', baseCode: 'ml', conversionToBase: '1000.000000' },
    { code: 'pcs', name: 'Pcs', dimension: 'count', baseCode: 'pcs', conversionToBase: '1.000000' },
    { code: 'cup', name: 'Cup', dimension: 'count', baseCode: 'pcs', conversionToBase: '1.000000' },
    { code: 'box', name: 'Box (12 pcs)', dimension: 'count', baseCode: 'pcs', conversionToBase: '12.000000' },
  ];
  const uomMap = new Map<string, number>();
  for (const u of uomSeed) {
    const [row] = await db.insert(unitsOfMeasure).values(u).returning();
    uomMap.set(u.code, row.id);
  }

  // 5. Payment Methods
  await db.insert(paymentMethods).values([
    { companyId: company.id, code: 'cash', name: 'Tunai (Cash)', isCash: true, requiresOnlineConfirm: false, mdrPercent: '0.00', sortOrder: 1 },
    { companyId: company.id, code: 'qris', name: 'QRIS', isCash: false, requiresOnlineConfirm: true, mdrPercent: '0.70', sortOrder: 2 },
    { companyId: company.id, code: 'debit', name: 'Kartu Debit', isCash: false, requiresOnlineConfirm: true, mdrPercent: '0.15', sortOrder: 3 },
    { companyId: company.id, code: 'credit', name: 'Kartu Kredit', isCash: false, requiresOnlineConfirm: true, mdrPercent: '1.80', sortOrder: 4 },
    { companyId: company.id, code: 'transfer', name: 'Transfer Bank', isCash: false, requiresOnlineConfirm: true, mdrPercent: '0.00', sortOrder: 5 },
  ]);

  // 6. Tax Config [ASUMSI — wajib validasi konsultan pajak]
  await db.insert(taxConfigs).values([
    {
      companyId: company.id,
      code: 'PB1-10',
      name: 'PB1 Pajak Restoran 10% [ASUMSI]',
      ratePercent: '10.00',
      isInclusive: false,
      isDefault: true,
      validationNote: 'Wajib divalidasi dengan peraturan daerah setempat & perbedaan PB1 vs PPN retail.',
    },
    {
      companyId: company.id,
      code: 'NON-TAX',
      name: 'Bebas Pajak (0%)',
      ratePercent: '0.00',
      isInclusive: false,
      isDefault: false,
    },
  ]);

  // 7. Discount Configs
  await db.insert(discountConfigs).values([
    { companyId: company.id, code: 'DISC-5', name: 'Promo Member 5%', type: 'percent', value: '5.00', maxAmount: '25000.00', requiresApproval: false },
    { companyId: company.id, code: 'DISC-10', name: 'Diskon Karyawan / Promo 10%', type: 'percent', value: '10.00', maxAmount: '50000.00', requiresApproval: false },
    { companyId: company.id, code: 'DISC-20', name: 'Diskon Manajemen 20%', type: 'percent', value: '20.00', maxAmount: '100000.00', requiresApproval: true },
  ]);

  // 8. Ingredient Categories & Ingredients [ASUMSI biaya standar awal]
  const [ingCatCoffee] = await db.insert(ingredientCategories).values({ companyId: company.id, code: 'ING-COFFEE', name: 'Biji Kopi & Espresso' }).returning();
  const [ingCatDairy] = await db.insert(ingredientCategories).values({ companyId: company.id, code: 'ING-DAIRY', name: 'Susu & Alternatif' }).returning();
  const [ingCatSyrup] = await db.insert(ingredientCategories).values({ companyId: company.id, code: 'ING-SYRUP', name: 'Sirup & Pemanis' }).returning();
  const [ingCatPack] = await db.insert(ingredientCategories).values({ companyId: company.id, code: 'ING-PACK', name: 'Kemasan & Es' }).returning();
  const [ingCatFood] = await db.insert(ingredientCategories).values({ companyId: company.id, code: 'ING-FOOD', name: 'Bahan Bakery & Teh' }).returning();

  const ingDefs = [
    { code: 'ING-001', name: 'Espresso House Blend', catId: ingCatCoffee.id, base: 'g', pur: 'kg', conv: '1000', min: '2000', cost: '250.0000', open: '5000' },
    { code: 'ING-002', name: 'Fresh Milk UHT', catId: ingCatDairy.id, base: 'ml', pur: 'l', conv: '1000', min: '5000', cost: '22.0000', open: '15000' },
    { code: 'ING-003', name: 'Oat Milk Barista', catId: ingCatDairy.id, base: 'ml', pur: 'l', conv: '1000', min: '2000', cost: '48.0000', open: '4000' },
    { code: 'ING-004', name: 'Gula Aren / Sugar Syrup', catId: ingCatSyrup.id, base: 'ml', pur: 'l', conv: '1000', min: '1000', cost: '35.0000', open: '3000' },
    { code: 'ING-005', name: 'Matcha Powder Ceremonial', catId: ingCatFood.id, base: 'g', pur: 'kg', conv: '1000', min: '200', cost: '950.0000', open: '500' },
    { code: 'ING-006', name: 'Es Batu Kristal', catId: ingCatPack.id, base: 'g', pur: 'kg', conv: '1000', min: '5000', cost: '2.5000', open: '15000' },
    { code: 'ING-007', name: 'Paper Cup 12oz + Lid', catId: ingCatPack.id, base: 'pcs', pur: 'pcs', conv: '1', min: '200', cost: '1200.0000', open: '600' },
    { code: 'ING-008', name: 'Butter Croissant Ready', catId: ingCatFood.id, base: 'pcs', pur: 'box', conv: '12', min: '12', cost: '9500.0000', open: '36' },
  ];

  const ingMap = new Map<string, number>();
  for (const d of ingDefs) {
    const [ing] = await db
      .insert(ingredients)
      .values({
        companyId: company.id,
        categoryId: d.catId,
        code: d.code,
        name: d.name,
        baseUomId: uomMap.get(d.base)!,
        purchaseUomId: uomMap.get(d.pur)!,
        conversionFactor: d.conv,
        minimumStock: d.min,
        standardCost: d.cost,
        supplierRef: '[ASUMSI — belum terhubung procurement]',
      })
      .returning();
    ingMap.set(d.code, ing.id);

    // Seed opening balance in Stock Ledger (single source of truth)
    await db.insert(inventoryBalances).values({
      outletId: outlet.id,
      ingredientId: ing.id,
      currentQty: d.open,
    });
    await db.insert(stockLedger).values({
      outletId: outlet.id,
      ingredientId: ing.id,
      transactionType: 'opening_balance',
      qtyDelta: d.open,
      unitCostSnapshot: d.cost,
      balanceAfter: d.open,
      refType: 'opening',
      refId: `SEED-${outlet.code}-${d.code}`,
      idempotencyKey: `seed-open-${outlet.code}-${d.code}`,
      reason: 'Saldo awal konfigurasi pilot [ASUMSI]',
    });
  }

  // 9. Product Categories
  const catDefs = [
    { code: 'CAT-ESP', name: 'Espresso Based', sortOrder: 1 },
    { code: 'CAT-SIG', name: 'Signature Beverage', sortOrder: 2 },
    { code: 'CAT-NON', name: 'Non Coffee', sortOrder: 3 },
    { code: 'CAT-PAS', name: 'Pastry', sortOrder: 4 },
    { code: 'CAT-BNS', name: 'Retail Coffee Beans', sortOrder: 5 },
  ];
  const catMap = new Map<string, number>();
  for (const c of catDefs) {
    const [row] = await db
      .insert(productCategories)
      .values({ companyId: company.id, code: c.code, name: c.name, sortOrder: c.sortOrder })
      .returning();
    catMap.set(c.code, row.id);
  }

  // 10. Modifier Groups & Options
  const [mgTemp] = await db
    .insert(modifierGroups)
    .values({ companyId: company.id, code: 'MOD-TEMP', name: 'Suhu Minuman', minSelection: 1, maxSelection: 1, isRequired: true })
    .returning();
  await db.insert(modifierOptions).values([
    { groupId: mgTemp.id, code: 'TEMP-HOT', name: 'Hot', additionalPrice: '0.00', sortOrder: 1 },
    { groupId: mgTemp.id, code: 'TEMP-ICED', name: 'Iced', additionalPrice: '0.00', ingredientId: ingMap.get('ING-006'), ingredientQty: '120', ingredientUomId: uomMap.get('g'), sortOrder: 2 },
  ]);

  const [mgMilk] = await db
    .insert(modifierGroups)
    .values({ companyId: company.id, code: 'MOD-MILK', name: 'Pilihan Susu', minSelection: 0, maxSelection: 1, isRequired: false })
    .returning();
  await db.insert(modifierOptions).values([
    { groupId: mgMilk.id, code: 'MILK-OAT', name: 'Ganti Oat Milk', additionalPrice: '10000.00', ingredientId: ingMap.get('ING-003'), ingredientQty: '150', ingredientUomId: uomMap.get('ml'), sortOrder: 1 },
  ]);

  const [mgExtra] = await db
    .insert(modifierGroups)
    .values({ companyId: company.id, code: 'MOD-EXTRA', name: 'Tambahan', minSelection: 0, maxSelection: 3, isRequired: false })
    .returning();
  await db.insert(modifierOptions).values([
    { groupId: mgExtra.id, code: 'EXT-SHOT', name: 'Extra Shot Espresso', additionalPrice: '8000.00', ingredientId: ingMap.get('ING-001'), ingredientQty: '18', ingredientUomId: uomMap.get('g'), sortOrder: 1 },
    { groupId: mgExtra.id, code: 'EXT-SYRUP', name: 'Extra Gula Aren', additionalPrice: '5000.00', ingredientId: ingMap.get('ING-004'), ingredientQty: '15', ingredientUomId: uomMap.get('ml'), sortOrder: 2 },
  ]);

  // 11. Products & Active Recipes v1 [ASUMSI harga contoh]
  const productSeed: {
    sku: string;
    name: string;
    cat: string;
    type: string;
    price: string;
    mods: number[];
    recipe?: { ing: string; qty: string; uom: string }[];
  }[] = [
    {
      sku: 'COF-LAT',
      name: 'Cafe Latte',
      cat: 'CAT-ESP',
      type: 'beverage',
      price: '28000.00',
      mods: [mgTemp.id, mgMilk.id, mgExtra.id],
      recipe: [
        { ing: 'ING-001', qty: '18', uom: 'g' },
        { ing: 'ING-002', qty: '150', uom: 'ml' },
        { ing: 'ING-007', qty: '1', uom: 'pcs' },
      ],
    },
    {
      sku: 'COF-AME',
      name: 'Americano',
      cat: 'CAT-ESP',
      type: 'beverage',
      price: '22000.00',
      mods: [mgTemp.id, mgExtra.id],
      recipe: [
        { ing: 'ING-001', qty: '18', uom: 'g' },
        { ing: 'ING-007', qty: '1', uom: 'pcs' },
      ],
    },
    {
      sku: 'SIG-ARN',
      name: 'Kopi Susu Gula Aren',
      cat: 'CAT-SIG',
      type: 'beverage',
      price: '25000.00',
      mods: [mgTemp.id, mgMilk.id, mgExtra.id],
      recipe: [
        { ing: 'ING-001', qty: '18', uom: 'g' },
        { ing: 'ING-002', qty: '120', uom: 'ml' },
        { ing: 'ING-004', qty: '25', uom: 'ml' },
        { ing: 'ING-007', qty: '1', uom: 'pcs' },
      ],
    },
    {
      sku: 'NON-MAT',
      name: 'Matcha Latte',
      cat: 'CAT-NON',
      type: 'beverage',
      price: '32000.00',
      mods: [mgTemp.id, mgMilk.id],
      recipe: [
        { ing: 'ING-005', qty: '4', uom: 'g' },
        { ing: 'ING-002', qty: '150', uom: 'ml' },
        { ing: 'ING-004', qty: '15', uom: 'ml' },
        { ing: 'ING-007', qty: '1', uom: 'pcs' },
      ],
    },
    {
      sku: 'PAS-CRO',
      name: 'Butter Croissant',
      cat: 'CAT-PAS',
      type: 'pastry',
      price: '24000.00',
      mods: [],
      recipe: [{ ing: 'ING-008', qty: '1', uom: 'pcs' }],
    },
    {
      sku: 'BNS-250',
      name: 'House Blend Beans 250g',
      cat: 'CAT-BNS',
      type: 'beans',
      price: '95000.00',
      mods: [],
      recipe: [{ ing: 'ING-001', qty: '250', uom: 'g' }],
    },
  ];

  const today = new Date().toISOString().slice(0, 10);
  for (let i = 0; i < productSeed.length; i++) {
    const p = productSeed[i];
    const [prod] = await db
      .insert(products)
      .values({
        companyId: company.id,
        categoryId: catMap.get(p.cat)!,
        sku: p.sku,
        name: p.name,
        productType: p.type,
        sellingPrice: p.price,
        isTaxable: true,
        isAvailable: true,
        sortOrder: i + 1,
        status: 'active',
      })
      .returning();

    for (let m = 0; m < p.mods.length; m++) {
      await db.insert(productModifierGroups).values({
        productId: prod.id,
        modifierGroupId: p.mods[m],
        sortOrder: m + 1,
      });
    }

    if (p.recipe && p.recipe.length > 0) {
      const [rec] = await db
        .insert(recipes)
        .values({
          companyId: company.id,
          productId: prod.id,
          code: `RCP-${p.sku}`,
          name: `Resep ${p.name}`,
          status: 'active',
        })
        .returning();

      const [rv] = await db
        .insert(recipeVersions)
        .values({
          recipeId: rec.id,
          versionNumber: 1,
          effectiveDate: today,
          yieldQty: '1.0000',
          standardPortion: '1 porsi',
          prepTimeSeconds: 90,
          instructions: 'Standar racik awal [ASUMSI — sesuaikan SOP outlet].',
          status: 'active',
        })
        .returning();

      for (const line of p.recipe) {
        await db.insert(recipeIngredients).values({
          recipeVersionId: rv.id,
          ingredientId: ingMap.get(line.ing)!,
          quantity: line.qty,
          uomId: uomMap.get(line.uom)!,
          baseQuantity: line.qty,
        });
      }

      await db
        .update(recipes)
        .set({ activeVersionId: rv.id })
        .where(eq(recipes.id, rec.id));

      await recomputeProductCostSnapshot(prod.id, null);
    }
  }

  await ensurePhase2Baseline();
  await ensurePhase3Baseline();
}

async function ensurePhase2Baseline(): Promise<void> {
  const [company] = await db.select().from(companies).limit(1);
  if (!company) return;

  // Warehouses (Central + Outlet Pilot 01)
  const [{ whCnt }] = await db.select({ whCnt: sql<number>`count(*)::int` }).from(warehouses);
  if (whCnt === 0) {
    await db
      .insert(warehouses)
      .values({
        companyId: company.id,
        outletId: null,
        code: 'WH-CENTRAL',
        name: 'Gudang Pusat [ASUMSI]',
        type: 'central',
        address: 'Pusat Distribusi & Penyimpanan Utama',
      })
      .onConflictDoNothing();

    const outletRows = await db.select().from(outlets);
    for (const o of outletRows) {
      const [whOutlet] = await db
        .insert(warehouses)
        .values({
          companyId: company.id,
          outletId: o.id,
          code: `WH-${o.code}`,
          name: `Gudang ${o.name}`,
          type: 'outlet',
          address: o.address,
        })
        .onConflictDoNothing()
        .returning();
      if (whOutlet) {
        // Mirror existing Phase 1 outlet balances into the outlet warehouse balance
        const bals = await db
          .select()
          .from(inventoryBalances)
          .where(eq(inventoryBalances.outletId, o.id));
        for (const b of bals) {
          await db
            .insert(warehouseStockBalances)
            .values({
              warehouseId: whOutlet.id,
              ingredientId: b.ingredientId,
              currentQty: b.currentQty,
            })
            .onConflictDoNothing();
        }
      }
    }
  }

  // HR Departments & Positions
  const [{ deptCnt }] = await db
    .select({ deptCnt: sql<number>`count(*)::int` })
    .from(employeeDepartments);
  if (deptCnt === 0) {
    const [dOps] = await db.insert(employeeDepartments).values({ companyId: company.id, code: 'DEP-OPS', name: 'Operasional Outlet' }).returning();
    const [dWh] = await db.insert(employeeDepartments).values({ companyId: company.id, code: 'DEP-WH', name: 'Gudang & Logistik' }).returning();
    const [dProd] = await db.insert(employeeDepartments).values({ companyId: company.id, code: 'DEP-PROD', name: 'Produksi & QC' }).returning();
    const [dMgmt] = await db.insert(employeeDepartments).values({ companyId: company.id, code: 'DEP-MGMT', name: 'Manajemen & Finance' }).returning();

    await db.insert(employeePositions).values([
      { companyId: company.id, code: 'POS-SM', name: 'Store Manager', departmentId: dOps.id },
      { companyId: company.id, code: 'POS-SPV', name: 'Supervisor Shift', departmentId: dOps.id },
      { companyId: company.id, code: 'POS-BAR', name: 'Barista', departmentId: dOps.id },
      { companyId: company.id, code: 'POS-CSH', name: 'Kasir', departmentId: dOps.id },
      { companyId: company.id, code: 'POS-WH', name: 'Warehouse Staff', departmentId: dWh.id },
      { companyId: company.id, code: 'POS-PRD', name: 'Production Staff', departmentId: dProd.id },
      { companyId: company.id, code: 'POS-ADM', name: 'Admin / Finance', departmentId: dMgmt.id },
    ]).onConflictDoNothing();
  }

  // Shift Templates
  const [{ shCnt }] = await db.select({ shCnt: sql<number>`count(*)::int` }).from(shiftTemplates);
  if (shCnt === 0) {
    await db.insert(shiftTemplates).values([
      { companyId: company.id, code: 'SHF-PG', name: 'Shift Pagi (Opening)', startTime: '07:00', endTime: '15:00', breakMinutes: 60, graceLateMinutes: 10 },
      { companyId: company.id, code: 'SHF-SG', name: 'Shift Siang (Mid)', startTime: '11:00', endTime: '19:00', breakMinutes: 60, graceLateMinutes: 10 },
      { companyId: company.id, code: 'SHF-ML', name: 'Shift Sore (Closing)', startTime: '14:30', endTime: '22:30', breakMinutes: 60, graceLateMinutes: 10 },
    ]).onConflictDoNothing();
  }

  // Approval Workflow Defaults [ASUMSI — configurable di menu Approval]
  const [{ wfCnt }] = await db.select({ wfCnt: sql<number>`count(*)::int` }).from(approvalWorkflows);
  if (wfCnt === 0) {
    await db.insert(approvalWorkflows).values([
      { companyId: company.id, transactionType: 'purchase_requisition', name: 'Persetujuan PR Standar', minAmount: '0.00', approverRoleCode: 'procurement_manager', slaHours: 24 },
      { companyId: company.id, transactionType: 'purchase_order', name: 'Persetujuan PO Standar', minAmount: '0.00', approverRoleCode: 'procurement_manager', slaHours: 24 },
      { companyId: company.id, transactionType: 'purchase_order', name: 'Persetujuan PO Nilai Besar (>= Rp5jt)', minAmount: '5000000.00', approverRoleCode: 'owner', slaHours: 48 },
      { companyId: company.id, transactionType: 'stock_transfer', name: 'Persetujuan Transfer Stok', minAmount: '0.00', approverRoleCode: 'inventory_manager', slaHours: 12 },
      { companyId: company.id, transactionType: 'waste', name: 'Persetujuan Waste Nilai Besar (>= Rp100rb)', minAmount: '100000.00', approverRoleCode: 'outlet_manager', slaHours: 12 },
      { companyId: company.id, transactionType: 'leave_request', name: 'Persetujuan Cuti Karyawan', minAmount: '0.00', approverRoleCode: 'hr_manager', slaHours: 48 },
    ]);
  }

  // Operational Checklist Templates
  const [{ clCnt }] = await db.select({ clCnt: sql<number>`count(*)::int` }).from(checklistTemplates);
  if (clCnt === 0) {
    await db.insert(checklistTemplates).values([
      {
        companyId: company.id,
        code: 'CHK-OPEN',
        name: 'Opening Checklist Outlet',
        category: 'opening',
        itemsJson: [
          'Mesin espresso dinyalakan & kalibrasi shot',
          'Cek suhu chiller & freezer sesuai standar',
          'Cek modal awal kas laci POS',
          'Pastikan stok cup, susu & es cukup',
          'Area bar & dining bersih siap layanan',
        ],
      },
      {
        companyId: company.id,
        code: 'CHK-CLOSE',
        name: 'Closing Checklist Outlet',
        category: 'closing',
        itemsJson: [
          'Backflush mesin espresso & bersihkan grinder',
          'Tutup seluruh shift POS & hitung kas fisik',
          'Catat seluruh waste harian',
          'Tutup & beri label tanggal pada bahan terbuka',
          'Kunci pintu, matikan lampu & AC non-chiller',
        ],
      },
      {
        companyId: company.id,
        code: 'CHK-FS',
        name: 'Food Safety & Kebersihan Harian',
        category: 'food_safety',
        itemsJson: [
          'Tidak ada bahan kedaluwarsa di chiller',
          'Metode FEFO diterapkan pada rak bahan',
          'Sanitasi alat blender, pitcher & lap bar',
          'Karyawan menggunakan apron & menjaga higienitas',
        ],
      },
    ]).onConflictDoNothing();
  }
}

async function ensurePhase3Baseline(): Promise<void> {
  const [company] = await db.select().from(companies).limit(1);
  if (!company) return;

  // 1. Account Categories & Chart of Accounts (Coffee/FnB Standard)
  const [{ acCatCnt }] = await db.select({ acCatCnt: sql<number>`count(*)::int` }).from(accountCategories);
  if (acCatCnt === 0) {
    const catDefs = [
      { code: 'ASSET', name: 'Aset (Harta)', normalBalance: 'debit', sortOrder: 1 },
      { code: 'LIABILITY', name: 'Kewajiban (Hutang)', normalBalance: 'credit', sortOrder: 2 },
      { code: 'EQUITY', name: 'Ekuitas (Modal)', normalBalance: 'credit', sortOrder: 3 },
      { code: 'REVENUE', name: 'Pendapatan', normalBalance: 'credit', sortOrder: 4 },
      { code: 'COGS', name: 'Harga Pokok Penjualan (HPP)', normalBalance: 'debit', sortOrder: 5 },
      { code: 'OPEX', name: 'Beban Operasional', normalBalance: 'debit', sortOrder: 6 },
      { code: 'OTHER_INCOME', name: 'Pendapatan Lain-lain', normalBalance: 'credit', sortOrder: 7 },
      { code: 'OTHER_EXPENSE', name: 'Beban Lain-lain', normalBalance: 'debit', sortOrder: 8 },
    ];
    const catMap = new Map<string, number>();
    for (const c of catDefs) {
      const [row] = await db.insert(accountCategories).values({ companyId: company.id, ...c }).onConflictDoNothing().returning();
      if (row) catMap.set(c.code, row.id);
    }

    const coaDefs = [
      { code: '1101', name: 'Kas Operasional & Laci POS', cat: 'ASSET', normal: 'debit', map: 'pos_cash' },
      { code: '1102', name: 'Bank Operasional Utama', cat: 'ASSET', normal: 'debit', map: 'pos_noncash' },
      { code: '1103', name: 'Kas Kecil (Petty Cash)', cat: 'ASSET', normal: 'debit', map: null },
      { code: '1201', name: 'Piutang Usaha (AR)', cat: 'ASSET', normal: 'debit', map: 'ar' },
      { code: '1301', name: 'Persediaan Bahan Baku & Kopi', cat: 'ASSET', normal: 'debit', map: 'inventory' },
      { code: '1302', name: 'Persediaan Green Bean & Roastery', cat: 'ASSET', normal: 'debit', map: null },
      { code: '2101', name: 'Hutang Usaha Supplier (AP)', cat: 'LIABILITY', normal: 'credit', map: 'ap' },
      { code: '2102', name: 'Hutang Pajak Penjualan (PB1/PPN)', cat: 'LIABILITY', normal: 'credit', map: 'sales_tax' },
      { code: '2103', name: 'Hutang Gaji & Payroll', cat: 'LIABILITY', normal: 'credit', map: 'payroll_payable' },
      { code: '2104', name: 'Hutang BPJS & PPh 21 [VALIDASI]', cat: 'LIABILITY', normal: 'credit', map: 'payroll_tax_payable' },
      { code: '2201', name: 'Liabilitas Poin Loyalty', cat: 'LIABILITY', normal: 'credit', map: 'loyalty_liability' },
      { code: '3101', name: 'Modal Disetor', cat: 'EQUITY', normal: 'credit', map: null },
      { code: '3201', name: 'Laba Ditahan', cat: 'EQUITY', normal: 'credit', map: null },
      { code: '4101', name: 'Penjualan Minuman & Makanan', cat: 'REVENUE', normal: 'credit', map: 'sales_revenue' },
      { code: '4102', name: 'Diskon & Promo Penjualan', cat: 'REVENUE', normal: 'debit', map: 'sales_discount' },
      { code: '5101', name: 'HPP Bahan Baku (COGS)', cat: 'COGS', normal: 'debit', map: 'cogs' },
      { code: '5102', name: 'Biaya Waste & Selisih Stok', cat: 'COGS', normal: 'debit', map: null },
      { code: '6101', name: 'Beban Gaji & Tunjangan', cat: 'OPEX', normal: 'debit', map: 'payroll_expense' },
      { code: '6201', name: 'Beban Sewa Outlet', cat: 'OPEX', normal: 'debit', map: null },
      { code: '6202', name: 'Beban Listrik, Air & Internet', cat: 'OPEX', normal: 'debit', map: null },
      { code: '6203', name: 'Beban Pemasaran & Kampanye', cat: 'OPEX', normal: 'debit', map: null },
      { code: '6204', name: 'Beban Perawatan & Operasional', cat: 'OPEX', normal: 'debit', map: 'opex_default' },
      { code: '7101', name: 'Pendapatan Lain-lain', cat: 'OTHER_INCOME', normal: 'credit', map: null },
      { code: '8101', name: 'Beban Administrasi Bank & Lainnya', cat: 'OTHER_EXPENSE', normal: 'debit', map: null },
    ];
    for (const a of coaDefs) {
      const catId = catMap.get(a.cat);
      if (!catId) continue;
      await db.insert(accounts).values({
        companyId: company.id,
        categoryId: catId,
        code: a.code,
        name: a.name,
        accountType: 'detail',
        normalBalance: a.normal,
        mappingKey: a.map,
        isSystem: true,
      }).onConflictDoNothing();
    }
  }

  // 2. Cost Centers
  const [{ ccCnt }] = await db.select({ ccCnt: sql<number>`count(*)::int` }).from(costCenters);
  if (ccCnt === 0) {
    await db.insert(costCenters).values([
      { companyId: company.id, outletId: null, code: 'CC-HO', name: 'Head Office', type: 'head_office' },
      { companyId: company.id, outletId: null, code: 'CC-ROAST', name: 'Roastery & Produksi', type: 'roastery' },
    ]).onConflictDoNothing();
    const outletRows = await db.select().from(outlets);
    for (const o of outletRows) {
      await db.insert(costCenters).values({
        companyId: company.id,
        outletId: o.id,
        code: `CC-${o.code}`,
        name: o.name,
        type: 'outlet',
      }).onConflictDoNothing();
    }
  }

  // 3. Current Accounting Period
  const now = new Date();
  const ym = now.toISOString().slice(0, 7);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  await db.insert(accountingPeriods).values({
    companyId: company.id,
    code: ym,
    name: `Periode ${ym}`,
    startDate: `${ym}-01`,
    endDate: `${ym}-${String(lastDay).padStart(2, '0')}`,
    status: 'open',
  }).onConflictDoNothing();

  // 4. Default Bank & Cash Accounts
  const [{ bkCnt }] = await db.select({ bkCnt: sql<number>`count(*)::int` }).from(bankAccounts);
  if (bkCnt === 0) {
    const [cashAcc] = await db.select().from(accounts).where(eq(accounts.code, '1101'));
    const [bankAcc] = await db.select().from(accounts).where(eq(accounts.code, '1102'));
    const [pettyAcc] = await db.select().from(accounts).where(eq(accounts.code, '1103'));
    await db.insert(bankAccounts).values([
      { companyId: company.id, accountId: cashAcc?.id ?? null, code: 'CASH-OPS', name: 'Kas Operasional Pusat', bankName: 'Tunai', type: 'cash', currentBalance: '0.00' },
      { companyId: company.id, accountId: bankAcc?.id ?? null, code: 'BANK-MAIN', name: 'Rekening Bank Utama [ASUMSI]', bankName: 'BCA / Bank Operasional', type: 'bank', currentBalance: '0.00' },
      { companyId: company.id, accountId: pettyAcc?.id ?? null, code: 'PETTY-01', name: 'Kas Kecil Outlet', bankName: 'Petty Cash', type: 'petty_cash', currentBalance: '0.00' },
    ]).onConflictDoNothing();
  }

  // 5. Expense Categories
  const [{ exCnt }] = await db.select({ exCnt: sql<number>`count(*)::int` }).from(expenseCategories);
  if (exCnt === 0) {
    const opexRows = await db.select().from(accounts).where(eq(accounts.mappingKey, 'opex_default'));
    const accId = opexRows[0]?.id ?? null;
    await db.insert(expenseCategories).values([
      { companyId: company.id, accountId: accId, code: 'EXP-RENT', name: 'Sewa & Properti' },
      { companyId: company.id, accountId: accId, code: 'EXP-UTIL', name: 'Listrik, Air & Internet' },
      { companyId: company.id, accountId: accId, code: 'EXP-MKT', name: 'Pemasaran & Promosi' },
      { companyId: company.id, accountId: accId, code: 'EXP-MNT', name: 'Perawatan Peralatan' },
      { companyId: company.id, accountId: accId, code: 'EXP-OPS', name: 'Operasional Umum Outlet' },
    ]).onConflictDoNothing();
  }

  // 6. Pay Components [VALIDASI]
  const [{ pcCnt }] = await db.select({ pcCnt: sql<number>`count(*)::int` }).from(payComponents);
  if (pcCnt === 0) {
    await db.insert(payComponents).values([
      { companyId: company.id, code: 'BASIC', name: 'Gaji Pokok', componentType: 'earning', calculationType: 'fixed', isTaxable: true, validationNote: '[VALIDASI] Sesuaikan dengan UMK/UMP wilayah outlet.' },
      { companyId: company.id, code: 'ALLOW-FIX', name: 'Tunjangan Tetap', componentType: 'earning', calculationType: 'fixed', isTaxable: true },
      { companyId: company.id, code: 'MEAL', name: 'Uang Makan / Kehadiran', componentType: 'earning', calculationType: 'per_day', isTaxable: false },
      { companyId: company.id, code: 'OT', name: 'Lembur', componentType: 'earning', calculationType: 'per_hour', isTaxable: true, validationNote: '[VALIDASI] Mengacu rumus lembur UU Ketenagakerjaan.' },
      { companyId: company.id, code: 'BPJS', name: 'Potongan BPJS Karyawan', componentType: 'deduction', calculationType: 'percent_basic', defaultValue: '0.00', validationNote: '[VALIDASI] Konfigurasi tarif BPJS Kesehatan & Ketenagakerjaan berlaku.' },
      { companyId: company.id, code: 'PPH21', name: 'Potongan PPh 21', componentType: 'deduction', calculationType: 'percent_basic', defaultValue: '0.00', validationNote: '[VALIDASI] Wajib validasi konsultan pajak (TER/PTKP terbaru).' },
    ]).onConflictDoNothing();
  }

  // 7. Membership Tiers
  const [{ tierCnt }] = await db.select({ tierCnt: sql<number>`count(*)::int` }).from(membershipTiers);
  if (tierCnt === 0) {
    await db.insert(membershipTiers).values([
      { companyId: company.id, code: 'BASIC', name: 'Basic', minTotalSpend: '0.00', earnRateMultiplier: '1.00', pointValueIdr: '100.00', benefitNotes: '1 poin per Rp10.000 belanja', sortOrder: 1 },
      { companyId: company.id, code: 'SILVER', name: 'Silver', minTotalSpend: '500000.00', earnRateMultiplier: '1.25', pointValueIdr: '100.00', benefitNotes: '1.25x poin + promo ulang tahun', sortOrder: 2 },
      { companyId: company.id, code: 'GOLD', name: 'Gold', minTotalSpend: '1500000.00', earnRateMultiplier: '1.50', pointValueIdr: '100.00', benefitNotes: '1.5x poin + prioritas promo', sortOrder: 3 },
      { companyId: company.id, code: 'PLATINUM', name: 'Platinum', minTotalSpend: '5000000.00', earnRateMultiplier: '2.00', pointValueIdr: '100.00', benefitNotes: '2x poin + reward eksklusif', sortOrder: 4 },
    ]).onConflictDoNothing();
  }

  // 8. Roast Profiles
  const [{ rpCnt }] = await db.select({ rpCnt: sql<number>`count(*)::int` }).from(roastProfiles);
  if (rpCnt === 0) {
    await db.insert(roastProfiles).values([
      { companyId: company.id, code: 'PRF-ESP', name: 'House Espresso Medium-Dark', roastLevel: 'medium_dark', targetChargeTempC: '195.0', targetDropTempC: '214.0', targetDurationSec: 690, targetWeightLossPct: '16.50', notes: 'Profil standar espresso susu & americano.' },
      { companyId: company.id, code: 'PRF-FLT', name: 'Single Origin Filter Light-Med', roastLevel: 'medium_light', targetChargeTempC: '185.0', targetDropTempC: '205.0', targetDurationSec: 570, targetWeightLossPct: '13.50', notes: 'Profil manual brew V60 / filter.' },
      { companyId: company.id, code: 'PRF-SIG', name: 'Signature Blend Medium', roastLevel: 'medium', targetChargeTempC: '190.0', targetDropTempC: '210.0', targetDurationSec: 630, targetWeightLossPct: '15.00', notes: 'Seimbang untuk espresso & retail beans.' },
    ]).onConflictDoNothing();
  }

  // 9. BI KPI Definitions
  const [{ kpiCnt }] = await db.select({ kpiCnt: sql<number>`count(*)::int` }).from(kpiDefinitions);
  if (kpiCnt === 0) {
    await db.insert(kpiDefinitions).values([
      { companyId: company.id, code: 'NET_SALES', name: 'Penjualan Bersih', domain: 'finance', formula: 'Gross Sales - Diskon - Refund - Pajak', dataSource: 'orders', targetNote: 'Sumber tunggal transaksi lunas POS' },
      { companyId: company.id, code: 'GROSS_MARGIN', name: 'Gross Margin (%)', domain: 'finance', formula: '(Net Sales - COGS) / Net Sales × 100%', dataSource: 'orders + order_items', targetNote: 'Ideal 65–72% untuk coffee shop [ASUMSI]' },
      { companyId: company.id, code: 'PRIME_COST', name: 'Prime Cost (%)', domain: 'finance', formula: '(COGS + Total Payroll) / Net Sales × 100%', dataSource: 'orders + payroll_runs', targetNote: 'Batas sehat umum ≤ 55–60% [ASUMSI]' },
      { companyId: company.id, code: 'LABOR_RATIO', name: 'Labor Cost Ratio (%)', domain: 'hr', formula: 'Total Gross Payroll / Net Sales × 100%', dataSource: 'payroll_runs + orders', targetNote: 'Pantau per outlet & periode' },
      { companyId: company.id, code: 'ROAST_YIELD', name: 'Roast Yield (%)', domain: 'roastery', formula: 'Roasted Weight / Green Weight × 100%', dataSource: 'roast_batches', targetNote: 'Normal 82–87% sesuai level sangrai' },
      { companyId: company.id, code: 'REPEAT_RATE', name: 'Repeat Customer Rate (%)', domain: 'marketing', formula: 'Customer dengan ≥2 kunjungan / Total Customer × 100%', dataSource: 'customers', targetNote: 'Evaluasi efektivitas loyalty' },
    ]).onConflictDoNothing();
  }

  // 10. Phase 3 Approval Workflows
  const existingWfs = await db.select({ t: approvalWorkflows.transactionType }).from(approvalWorkflows);
  const wfSet = new Set(existingWfs.map((w) => w.t));
  const extraWfs = [
    { transactionType: 'journal_entry', name: 'Persetujuan Jurnal Manual', minAmount: '0.00', approverRoleCode: 'finance_manager', slaHours: 24 },
    { transactionType: 'expense', name: 'Persetujuan Biaya Operasional', minAmount: '0.00', approverRoleCode: 'finance_manager', slaHours: 24 },
    { transactionType: 'payroll_run', name: 'Persetujuan Payroll Bulanan', minAmount: '0.00', approverRoleCode: 'owner', slaHours: 48 },
    { transactionType: 'marketing_campaign', name: 'Persetujuan Kampanye Pemasaran', minAmount: '0.00', approverRoleCode: 'general_manager', slaHours: 24 },
  ];
  for (const w of extraWfs) {
    if (!wfSet.has(w.transactionType)) {
      await db.insert(approvalWorkflows).values({ companyId: company.id, ...w });
    }
  }

  await ensurePhase4And5Baseline(company.id);
}

async function ensurePhase4And5Baseline(companyId: number): Promise<void> {
  // 1. Regions & Areas hierarchy
  const [{ regCnt }] = await db.select({ regCnt: sql<number>`count(*)::int` }).from(regions);
  if (regCnt === 0) {
    const [reg] = await db.insert(regions).values({
      companyId,
      code: 'REG-JKT',
      name: 'Region Jabodetabek',
    }).onConflictDoNothing().returning();
    if (reg) {
      await db.insert(areas).values({
        companyId,
        regionId: reg.id,
        code: 'AREA-SEL',
        name: 'Area Jakarta Selatan',
      }).onConflictDoNothing();
    }
  }

  // 2. Default Loyalty Rules
  await db.insert(loyaltyRules).values({
    companyId,
    code: 'LOYALTY-STD',
    name: 'Aturan Poin Standar [ASUMSI]',
    spendPerPointIdr: '10000.00',
    pointValueIdr: '100.00',
    expiryMonths: 12,
    minRedeemPoints: 10,
    isActive: true,
  }).onConflictDoNothing();

  // 3. Default Sales Channels (M21)
  const [{ chCnt }] = await db.select({ chCnt: sql<number>`count(*)::int` }).from(salesChannels);
  if (chCnt === 0) {
    await db.insert(salesChannels).values([
      { companyId, code: 'DINE_IN', name: 'Dine-In Outlet', channelType: 'direct', commissionPct: '0.00', markupPct: '0.00', adapterStatus: 'connected' },
      { companyId, code: 'TAKEAWAY', name: 'Takeaway / Counter', channelType: 'direct', commissionPct: '0.00', markupPct: '0.00', adapterStatus: 'connected' },
      { companyId, code: 'GOFOOD', name: 'GoFood [ASUMSI]', channelType: 'delivery', commissionPct: '20.00', markupPct: '20.00', adapterStatus: 'webhook_ready', notes: 'Sesuaikan persentase komisi kontrak merchant.' },
      { companyId, code: 'GRABFOOD', name: 'GrabFood [ASUMSI]', channelType: 'delivery', commissionPct: '20.00', markupPct: '20.00', adapterStatus: 'webhook_ready', notes: 'Sesuaikan persentase komisi kontrak merchant.' },
      { companyId, code: 'SHOPEEFOOD', name: 'ShopeeFood [ASUMSI]', channelType: 'delivery', commissionPct: '20.00', markupPct: '20.00', adapterStatus: 'manual' },
    ]).onConflictDoNothing();
  }

  // 4. Default Training Programs (M17)
  const [{ tpCnt }] = await db.select({ tpCnt: sql<number>`count(*)::int` }).from(trainingPrograms);
  if (tpCnt === 0) {
    await db.insert(trainingPrograms).values([
      { companyId, code: 'TRN-BAR-01', title: 'Espresso Calibration & Milk Steaming', category: 'barista', durationHours: '4.0', passingScore: 80, validityMonths: 12, description: 'Standar ekstraksi espresso, suhu susu, dan konsistensi rasa.' },
      { companyId, code: 'TRN-FS-01', title: 'Food Safety & Hygiene SOP', category: 'food_safety', durationHours: '2.0', passingScore: 85, validityMonths: 12, description: 'Sanitasi bar, kontrol suhu penyimpanan, dan FEFO bahan baku.' },
      { companyId, code: 'TRN-POS-01', title: 'Operasional Kasir POS & Closing', category: 'pos', durationHours: '2.0', passingScore: 80, validityMonths: 12, description: 'Transaksi cepat, diskon/void, mode offline, dan blind closing.' },
    ]).onConflictDoNothing();
  }

  // 5. Default Automation Rules (Tahap 5)
  const [{ arCnt }] = await db.select({ arCnt: sql<number>`count(*)::int` }).from(automationRules);
  if (arCnt === 0) {
    await db.insert(automationRules).values([
      { companyId, code: 'AUTO-LOW-STOCK', name: 'Peringatan Stok Bahan Minimum', triggerType: 'low_stock', thresholdValue: '0.00', actionType: 'notification', isEnabled: true, notes: 'Deteksi bahan di bawah batas minimum stok.' },
      { companyId, code: 'AUTO-WASTE-CAP', name: 'Deteksi Lonjakan Waste', triggerType: 'waste_spike', thresholdValue: '500000.00', actionType: 'notification', isEnabled: true, notes: 'Peringatan jika total waste melebihi Rp500.000 [ASUMSI].' },
      { companyId, code: 'AUTO-PRIME-ALERT', name: 'Pantauan Alert Finansial & Prime Cost', triggerType: 'prime_cost_high', thresholdValue: '60.00', actionType: 'financial_alert', isEnabled: true, notes: 'Cek alert finansial terbuka.' },
    ]).onConflictDoNothing();
  }
}


