import { and, eq, inArray, like, or, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  accountingPeriods,
  accounts,
  apPayments,
  approvalRequests,
  arInvoices,
  arReceipts,
  attendanceRecords,
  automationLogs,
  automationRules,
  bankAccounts,
  bankTransactions,
  bankTransfers,
  businessUnits,
  cashierShifts,
  cashMovements,
  channelProductMappings,
  checklistExecutions,
  checklistTemplates,
  closingChecklists,
  companies,
  costCenters,
  customerFeedback,
  customers,
  dailyClosings,
  demandForecasts,
  employeeCompensations,
  employeeDepartments,
  employeePositions,
  employees,
  employeeShifts,
  equipmentItems,
  expenseCategories,
  expenseTransactions,
  financialAlerts,
  financialForecasts,
  franchisePartners,
  franchiseRoyalties,
  goodsReceiptItems,
  goodsReceipts,
  greenBeanLots,
  ingredientCategories,
  ingredients,
  inventoryBalances,
  inventoryBatches,
  journalEntries,
  journalLines,
  leaveRequests,
  loyaltyLedger,
  maintenanceTickets,
  marketingCampaigns,
  membershipTiers,
  nonConformances,
  notifications,
  orderItems,
  orderPayments,
  orders,
  outletBudgets,
  outlets,
  paymentMethods,
  payrollLines,
  payrollRuns,
  productCategories,
  productCostSnapshots,
  productionBomItems,
  productionBoms,
  productionOrders,
  products,
  promotionRules,
  purchaseOrderItems,
  purchaseOrders,
  purchaseRequisitionItems,
  purchaseRequisitions,
  qualityInspections,
  recipeIngredients,
  recipes,
  recipeVersions,
  roastBatches,
  roastProfiles,
  salaryChangeHistory,
  salesChannels,
  serviceChargePools,
  shiftTemplates,
  stockCountItems,
  stockCounts,
  stockLedger,
  stockTransferItems,
  stockTransfers,
  supplierEvaluations,
  supplierInvoices,
  supplierItems,
  suppliers,
  tasks,
  trainingEnrollments,
  trainingPrograms,
  unitsOfMeasure,
  voucherRedemptions,
  vouchers,
  warehouses,
  warehouseStockBalances,
  wasteRecords,
} from '../db/schema.ts';
import { recomputeProductCostSnapshot, roundMoney } from './costing.ts';
import { logAudit } from './audit.ts';

function dateDaysAgo(daysAgo: number): string {
  const jakartaMs = Date.now() + 7 * 60 * 60 * 1000 - daysAgo * 86400 * 1000;
  return new Date(jakartaMs).toISOString().slice(0, 10);
}

function dateDaysAhead(daysAhead: number): string {
  const jakartaMs = Date.now() + 7 * 60 * 60 * 1000 + daysAhead * 86400 * 1000;
  return new Date(jakartaMs).toISOString().slice(0, 10);
}

function tsDaysAgo(daysAgo: number, hourWib: number, minuteWib = 0): Date {
  const d = dateDaysAgo(daysAgo);
  return new Date(`${d}T${String(hourWib).padStart(2, '0')}:${String(minuteWib).padStart(2, '0')}:00+07:00`);
}

function currentYm(): string {
  return dateDaysAgo(0).slice(0, 7);
}

function nextYm(): string {
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return next.toISOString().slice(0, 7);
}

export interface DemoStatus {
  hasDemoData: boolean;
  counts: {
    outlets: number;
    orders: number;
    products: number;
    suppliers: number;
    purchaseOrders: number;
    productionOrders: number;
    employees: number;
    approvals: number;
    journals: number;
    payrollRuns: number;
    customers: number;
    roastBatches: number;
    franchisePartners: number;
    equipment: number;
  };
}

export async function getDemoStatus(): Promise<DemoStatus> {
  const [
    [outC],
    [ordC],
    [prdC],
    [supC],
    [poC],
    [prodC],
    [empC],
    [appC],
    [jrnC],
    [payC],
    [cusC],
    [rstC],
    [frnC],
    [eqC],
  ] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(outlets).where(eq(outlets.code, 'OUT-DEMO-02')),
    db.select({ n: sql<number>`count(*)::int` }).from(orders).where(like(orders.orderNumber, 'DEMO-ORD-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(products).where(like(products.sku, 'DEMO-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(suppliers).where(like(suppliers.code, 'DEMO-SUP-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(purchaseOrders).where(like(purchaseOrders.poNumber, 'DEMO-PO-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(productionOrders).where(like(productionOrders.prodNumber, 'DEMO-PRD-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(employees).where(like(employees.employeeCode, 'DEMO-EMP-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(approvalRequests).where(like(approvalRequests.refNumber, 'DEMO-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(journalEntries).where(like(journalEntries.journalNumber, 'DEMO-JRN-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(payrollRuns).where(like(payrollRuns.runNumber, 'DEMO-PAY-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(customers).where(like(customers.customerCode, 'DEMO-CUS-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(roastBatches).where(like(roastBatches.batchNumber, 'DEMO-RST-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(franchisePartners).where(like(franchisePartners.partnerCode, 'DEMO-FRN-%')),
    db.select({ n: sql<number>`count(*)::int` }).from(equipmentItems).where(like(equipmentItems.code, 'DEMO-EQ-%')),
  ]);

  const counts = {
    outlets: outC?.n ?? 0,
    orders: ordC?.n ?? 0,
    products: prdC?.n ?? 0,
    suppliers: supC?.n ?? 0,
    purchaseOrders: poC?.n ?? 0,
    productionOrders: prodC?.n ?? 0,
    employees: empC?.n ?? 0,
    approvals: appC?.n ?? 0,
    journals: jrnC?.n ?? 0,
    payrollRuns: payC?.n ?? 0,
    customers: cusC?.n ?? 0,
    roastBatches: rstC?.n ?? 0,
    franchisePartners: frnC?.n ?? 0,
    equipment: eqC?.n ?? 0,
  };

  const hasDemoData = Object.values(counts).some((v) => v > 0);
  return { hasDemoData, counts };
}

export async function seedFullDemoData(actorUserId: number, actorEmail: string, ipAddress?: string): Promise<DemoStatus> {
  const [company] = await db.select().from(companies).limit(1);
  if (!company) {
    throw new Error('Data perusahaan baseline belum tersedia.');
  }
  const [bu] = await db.select().from(businessUnits).limit(1);
  const allOutlets = await db.select().from(outlets);
  const outlet1 = allOutlets.find((o) => o.code === 'OUT-001') ?? allOutlets[0];
  if (!outlet1) {
    throw new Error('Outlet utama belum tersedia.');
  }

  // 1. Second Outlet (Multi-Outlet BI & Transfer)
  let [outlet2] = await db.select().from(outlets).where(eq(outlets.code, 'OUT-DEMO-02'));
  if (!outlet2) {
    [outlet2] = await db
      .insert(outlets)
      .values({
        companyId: company.id,
        businessUnitId: bu?.id ?? null,
        code: 'OUT-DEMO-02',
        name: 'Kopi Nusantara — Kemang (Demo)',
        address: 'Jl. Kemang Raya No. 48, Jakarta Selatan',
        city: 'Jakarta Selatan',
        phone: '021-7190022',
        openingHours: '07:00 - 23:00',
        timezone: 'Asia/Jakarta',
        taxRatePercent: '10.00',
        serviceChargePercent: '5.00',
        openingCashDefault: '750000.00',
        receiptHeader: 'KOPI NUSANTARA KEMANG',
        receiptFooter: 'Terima kasih! Sampai jumpa kembali.',
        maxCashierDiscountPct: '15.00',
        status: 'active',
        createdBy: actorUserId,
        updatedBy: actorUserId,
      })
      .onConflictDoNothing()
      .returning();
    if (!outlet2) {
      [outlet2] = await db.select().from(outlets).where(eq(outlets.code, 'OUT-DEMO-02'));
    }
  }

  // Ensure Central Warehouse & Kemang Warehouse
  let [whCentral] = await db.select().from(warehouses).where(eq(warehouses.code, 'WH-CENTRAL'));
  if (!whCentral) {
    [whCentral] = await db.select().from(warehouses).limit(1);
  }
  let [whOut1] = await db.select().from(warehouses).where(eq(warehouses.outletId, outlet1.id));
  if (!whOut1) whOut1 = whCentral;

  let [whOut2] = await db.select().from(warehouses).where(eq(warehouses.code, 'WH-DEMO-02'));
  if (!whOut2 && outlet2) {
    [whOut2] = await db
      .insert(warehouses)
      .values({
        companyId: company.id,
        outletId: outlet2.id,
        code: 'WH-DEMO-02',
        name: 'Gudang Kemang (Demo)',
        type: 'outlet',
        address: outlet2.address,
      })
      .onConflictDoNothing()
      .returning();
    if (!whOut2) {
      [whOut2] = await db.select().from(warehouses).where(eq(warehouses.code, 'WH-DEMO-02'));
    }
  }

  // Cost center for outlet2
  if (outlet2) {
    await db
      .insert(costCenters)
      .values({
        companyId: company.id,
        outletId: outlet2.id,
        code: 'CC-DEMO-OUT2',
        name: 'Outlet Kemang (Demo)',
        type: 'outlet',
      })
      .onConflictDoNothing();
  }

  // Lookup baseline masters
  const uomRows = await db.select().from(unitsOfMeasure);
  const uomByCode = new Map(uomRows.map((u) => [u.code, u.id]));
  const gId = uomByCode.get('g') ?? uomRows[0].id;
  const mlId = uomByCode.get('ml') ?? uomRows[0].id;
  const pcsId = uomByCode.get('pcs') ?? uomRows[0].id;
  const kgId = uomByCode.get('kg') ?? uomRows[0].id;
  const lId = uomByCode.get('l') ?? uomRows[0].id;

  const ingCatRows = await db.select().from(ingredientCategories);
  const ingCatByCode = new Map(ingCatRows.map((c) => [c.code, c.id]));
  const syrupCatId = ingCatByCode.get('ING-SYRUP') ?? ingCatRows[0].id;
  const foodCatId = ingCatByCode.get('ING-FOOD') ?? ingCatRows[0].id;

  const prodCatRows = await db.select().from(productCategories);
  const prodCatByCode = new Map(prodCatRows.map((c) => [c.code, c.id]));

  // 2. Extra Demo Ingredients & Products + Recipes
  const demoIngDefs = [
    {
      code: 'DEMO-ING-VAN',
      name: 'Sirup Vanilla Premium (Demo)',
      categoryId: syrupCatId,
      baseUomId: mlId,
      purchaseUomId: lId,
      conversionFactor: '1000.0000',
      minimumStock: '1500.0000',
      standardCost: '65.0000',
      bal1: '950.0000', // deliberately below minimum for low-stock alert demo!
      bal2: '2400.0000',
    },
    {
      code: 'DEMO-ING-CHOC',
      name: 'Dark Cocoa Powder 70% (Demo)',
      categoryId: foodCatId,
      baseUomId: gId,
      purchaseUomId: kgId,
      conversionFactor: '1000.0000',
      minimumStock: '500.0000',
      standardCost: '220.0000',
      bal1: '1850.0000',
      bal2: '1200.0000',
    },
  ];
  for (const d of demoIngDefs) {
    await db
      .insert(ingredients)
      .values({
        companyId: company.id,
        categoryId: d.categoryId,
        code: d.code,
        name: d.name,
        baseUomId: d.baseUomId,
        purchaseUomId: d.purchaseUomId,
        conversionFactor: d.conversionFactor,
        minimumStock: d.minimumStock,
        standardCost: d.standardCost,
        trackBatch: true,
        trackExpiry: true,
        supplierRef: 'DEMO-SUP-02',
      })
      .onConflictDoNothing();
  }

  const allIngs = await db.select().from(ingredients);
  const ingByCode = new Map(allIngs.map((i) => [i.code, i]));

  // Seed opening inventory balances for outlet2 and demo ingredients
  for (const ing of allIngs) {
    const isDemoVan = ing.code === 'DEMO-ING-VAN';
    const isDemoChoc = ing.code === 'DEMO-ING-CHOC';
    const qty1 = isDemoVan ? '950.0000' : isDemoChoc ? '1850.0000' : null;
    if (qty1) {
      await db
        .insert(inventoryBalances)
        .values({ outletId: outlet1.id, ingredientId: ing.id, currentQty: qty1 })
        .onConflictDoNothing();
      if (whOut1) {
        await db
          .insert(warehouseStockBalances)
          .values({ warehouseId: whOut1.id, ingredientId: ing.id, currentQty: qty1 })
          .onConflictDoNothing();
      }
      await db
        .insert(stockLedger)
        .values({
          outletId: outlet1.id,
          warehouseId: whOut1?.id ?? null,
          ingredientId: ing.id,
          transactionType: 'opening_balance',
          qtyDelta: qty1,
          unitCostSnapshot: ing.standardCost,
          balanceAfter: qty1,
          refType: 'opening',
          refId: `DEMO-OPEN-1-${ing.code}`,
          idempotencyKey: `demo-led-open-1-${ing.code}`,
          reason: 'Saldo awal data demo',
          recordedBy: actorUserId,
        })
        .onConflictDoNothing();
    }

    if (outlet2) {
      const qty2 = isDemoVan
        ? '2400.0000'
        : isDemoChoc
          ? '1200.0000'
          : String(Math.max(Number(ing.minimumStock) * 2, 100));
      await db
        .insert(inventoryBalances)
        .values({ outletId: outlet2.id, ingredientId: ing.id, currentQty: qty2 })
        .onConflictDoNothing();
      if (whOut2) {
        await db
          .insert(warehouseStockBalances)
          .values({ warehouseId: whOut2.id, ingredientId: ing.id, currentQty: qty2 })
          .onConflictDoNothing();
      }
    }
    if (whCentral) {
      const cQty = String(Math.max(Number(ing.minimumStock) * 4, 250));
      await db
        .insert(warehouseStockBalances)
        .values({ warehouseId: whCentral.id, ingredientId: ing.id, currentQty: cQty })
        .onConflictDoNothing();
    }
  }

  // Extra Demo Products + Recipes
  const demoProducts = [
    {
      sku: 'DEMO-ESP-CAP',
      name: 'Cappuccino Velvet',
      cat: 'CAT-ESP',
      type: 'beverage',
      price: '30000.00',
      recipe: [
        { code: 'ING-001', qty: '18', uomId: gId },
        { code: 'ING-002', qty: '130', uomId: mlId },
        { code: 'ING-007', qty: '1', uomId: pcsId },
      ],
    },
    {
      sku: 'DEMO-SIG-VAN',
      name: 'Vanilla Cold Brew',
      cat: 'CAT-SIG',
      type: 'beverage',
      price: '34000.00',
      recipe: [
        { code: 'ING-001', qty: '22', uomId: gId },
        { code: 'DEMO-ING-VAN', qty: '25', uomId: mlId },
        { code: 'ING-007', qty: '1', uomId: pcsId },
      ],
    },
    {
      sku: 'DEMO-NON-CHO',
      name: 'Artisan Iced Chocolate',
      cat: 'CAT-NON',
      type: 'beverage',
      price: '31000.00',
      recipe: [
        { code: 'DEMO-ING-CHOC', qty: '20', uomId: gId },
        { code: 'ING-002', qty: '160', uomId: mlId },
        { code: 'ING-007', qty: '1', uomId: pcsId },
      ],
    },
    {
      sku: 'DEMO-PAS-BAN',
      name: 'Walnut Banana Bread',
      cat: 'CAT-PAS',
      type: 'pastry',
      price: '26000.00',
      recipe: [{ code: 'ING-008', qty: '1', uomId: pcsId }],
    },
  ];

  const today = dateDaysAgo(0);
  for (let i = 0; i < demoProducts.length; i++) {
    const p = demoProducts[i];
    await db
      .insert(products)
      .values({
        companyId: company.id,
        categoryId: prodCatByCode.get(p.cat) ?? prodCatRows[0].id,
        sku: p.sku,
        name: p.name,
        productType: p.type,
        sellingPrice: p.price,
        isTaxable: true,
        isAvailable: true,
        sortOrder: 10 + i,
        status: 'active',
        createdBy: actorUserId,
      })
      .onConflictDoNothing();
    const [prod] = await db.select().from(products).where(eq(products.sku, p.sku));
    if (!prod) continue;
    const [existingRec] = await db.select().from(recipes).where(eq(recipes.productId, prod.id));
    if (!existingRec) {
      const [rec] = await db
        .insert(recipes)
        .values({
          companyId: company.id,
          productId: prod.id,
          code: `DEMO-RCP-${p.sku}`,
          name: `Resep ${p.name}`,
          status: 'active',
          createdBy: actorUserId,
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
          prepTimeSeconds: 95,
          instructions: 'Standar racik demo operasional.',
          status: 'active',
          createdBy: actorUserId,
        })
        .returning();
      for (const line of p.recipe) {
        const ing = ingByCode.get(line.code);
        if (!ing) continue;
        await db.insert(recipeIngredients).values({
          recipeVersionId: rv.id,
          ingredientId: ing.id,
          quantity: line.qty,
          uomId: line.uomId,
          baseQuantity: line.qty,
        });
      }
      await db.update(recipes).set({ activeVersionId: rv.id }).where(eq(recipes.id, rec.id));
      await recomputeProductCostSnapshot(prod.id, actorUserId);
    }
  }

  const allProducts = await db.select().from(products);
  const allPaymentMethods = await db.select().from(paymentMethods);
  const pmByCode = new Map(allPaymentMethods.map((m) => [m.code, m]));
  const cashPm = pmByCode.get('cash') ?? allPaymentMethods[0];
  const qrisPm = pmByCode.get('qris') ?? allPaymentMethods[0];
  const debitPm = pmByCode.get('debit') ?? allPaymentMethods[0];
  const creditPm = pmByCode.get('credit') ?? allPaymentMethods[0];
  const transferPm = pmByCode.get('transfer') ?? allPaymentMethods[0];

  // 3. Suppliers & Procurement (Fase 2)
  const supplierDefs = [
    { code: 'DEMO-SUP-01', name: 'PT Agro Kopi Gayo Nusantara', category: 'green_bean', contact: 'Hendra Wijaya', phone: '0812-8800-1101', email: 'sales@agrokopigayo.id', city: 'Bandung', terms: 14, lead: 3, rating: '4.80' },
    { code: 'DEMO-SUP-02', name: 'CV Sumber Dairy & Sirup', category: 'bahan_baku', contact: 'Siti Rahma', phone: '0813-7700-2202', email: 'order@sumberdairy.id', city: 'Jakarta Barat', terms: 7, lead: 1, rating: '4.55' },
    { code: 'DEMO-SUP-03', name: 'PT Kemasan Lestari Pack', category: 'packaging', contact: 'Dodi Santoso', phone: '0811-6600-3303', email: 'b2b@kemasanlestari.id', city: 'Tangerang', terms: 30, lead: 4, rating: '4.30' },
  ];
  for (const s of supplierDefs) {
    await db
      .insert(suppliers)
      .values({
        companyId: company.id,
        code: s.code,
        name: s.name,
        category: s.category,
        contactPerson: s.contact,
        phone: s.phone,
        email: s.email,
        address: `Kawasan Niaga ${s.city}`,
        city: s.city,
        paymentTermsDays: s.terms,
        leadTimeDays: s.lead,
        rating: s.rating,
        isActive: true,
        createdBy: actorUserId,
      })
      .onConflictDoNothing();
  }
  const demoSupRows = await db.select().from(suppliers).where(like(suppliers.code, 'DEMO-SUP-%'));
  const supByCode = new Map(demoSupRows.map((s) => [s.code, s]));
  const sup1 = supByCode.get('DEMO-SUP-01') ?? demoSupRows[0];
  const sup2 = supByCode.get('DEMO-SUP-02') ?? demoSupRows[0];
  const sup3 = supByCode.get('DEMO-SUP-03') ?? demoSupRows[0];

  const ingEspresso = ingByCode.get('ING-001');
  const ingMilk = ingByCode.get('ING-002');
  const ingCup = ingByCode.get('ING-007');
  const ingVan = ingByCode.get('DEMO-ING-VAN');

  if (sup1 && ingEspresso) {
    await db.insert(supplierItems).values({
      supplierId: sup1.id, ingredientId: ingEspresso.id, supplierSku: 'AKG-HB-1KG',
      purchaseUomId: kgId, unitPrice: '235000.00', minOrderQty: '5.0000', leadTimeDays: 3, effectiveDate: dateDaysAgo(30),
    }).onConflictDoNothing();
    const [{ evCnt }] = await db.select({ evCnt: sql<number>`count(*)::int` }).from(supplierEvaluations).where(eq(supplierEvaluations.supplierId, sup1.id));
    if ((evCnt ?? 0) === 0) {
      await db.insert(supplierEvaluations).values({
        supplierId: sup1.id, period: currentYm(), qualityScore: 5, deliveryScore: 5, priceScore: 4,
        notes: 'Kualitas sangrai stabil, pengiriman tepat waktu.', evaluatedBy: actorUserId,
      });
    }
  }
  if (sup2 && ingMilk) {
    await db.insert(supplierItems).values({
      supplierId: sup2.id, ingredientId: ingMilk.id, supplierSku: 'SD-UHT-1L',
      purchaseUomId: lId, unitPrice: '21500.00', minOrderQty: '12.0000', leadTimeDays: 1, effectiveDate: dateDaysAgo(30),
    }).onConflictDoNothing();
  }
  if (sup3 && ingCup) {
    await db.insert(supplierItems).values({
      supplierId: sup3.id, ingredientId: ingCup.id, supplierSku: 'KLP-CUP-12',
      purchaseUomId: pcsId, unitPrice: '1150.00', minOrderQty: '500.0000', leadTimeDays: 4, effectiveDate: dateDaysAgo(30),
    }).onConflictDoNothing();
  }

  // Batches (including 1 expiring in 9 days so dashboard tile lights up!)
  const [{ batchCnt }] = await db.select({ batchCnt: sql<number>`count(*)::int` }).from(inventoryBatches).where(like(inventoryBatches.batchNumber, 'DEMO-BTC-%'));
  let expiringBatchId: number | null = null;
  if ((batchCnt ?? 0) === 0 && whOut1) {
    if (ingMilk) {
      const [bExp] = await db.insert(inventoryBatches).values({
        companyId: company.id, warehouseId: whOut1.id, outletId: outlet1.id, ingredientId: ingMilk.id,
        supplierId: sup2?.id ?? null, batchNumber: 'DEMO-BTC-MILK-01', sourceType: 'goods_receipt',
        sourceRef: 'DEMO-GR-001', receivedDate: dateDaysAgo(10), expiryDate: dateDaysAhead(9),
        initialQty: '12000.0000', remainingQty: '4500.0000', unitCost: '21.5000', status: 'available',
        notes: 'Batch demo mendekati kedaluwarsa (FEFO prioritas).',
      }).returning();
      expiringBatchId = bExp.id;
    }
    if (ingEspresso) {
      await db.insert(inventoryBatches).values({
        companyId: company.id, warehouseId: whOut1.id, outletId: outlet1.id, ingredientId: ingEspresso.id,
        supplierId: sup1?.id ?? null, batchNumber: 'DEMO-BTC-ESP-01', sourceType: 'goods_receipt',
        sourceRef: 'DEMO-GR-001', receivedDate: dateDaysAgo(5), expiryDate: dateDaysAhead(120),
        initialQty: '5000.0000', remainingQty: '3800.0000', unitCost: '235.0000', status: 'available',
      });
    }
    if (ingVan) {
      await db.insert(inventoryBatches).values({
        companyId: company.id, warehouseId: whOut1.id, outletId: outlet1.id, ingredientId: ingVan.id,
        supplierId: sup2?.id ?? null, batchNumber: 'DEMO-BTC-VAN-01', sourceType: 'goods_receipt',
        sourceRef: 'DEMO-GR-001', receivedDate: dateDaysAgo(14), expiryDate: dateDaysAhead(180),
        initialQty: '2000.0000', remainingQty: '950.0000', unitCost: '65.0000', status: 'available',
      });
    }
  }

  // PR, PO, GR, Supplier Invoices (1 matched + 1 variance flagged)
  let [pr1] = await db.select().from(purchaseRequisitions).where(eq(purchaseRequisitions.prNumber, 'DEMO-PR-001'));
  if (!pr1 && ingVan) {
    [pr1] = await db.insert(purchaseRequisitions).values({
      prNumber: 'DEMO-PR-001', companyId: company.id, outletId: outlet1.id, warehouseId: whOut1?.id ?? null,
      source: 'reorder_suggestion', status: 'pending_approval', neededDate: dateDaysAhead(2),
      reason: 'Restock Sirup Vanilla Premium di bawah stok minimum', estimatedTotal: '780000.00',
      isEmergency: false, requestedBy: actorUserId,
    }).returning();
    await db.insert(purchaseRequisitionItems).values({
      prId: pr1.id, ingredientId: ingVan.id, quantity: '12.0000', uomId: lId,
      baseQuantity: '12000.0000', estimatedUnitPrice: '65000.00', notes: 'Pengiriman reguler',
    });
  }

  let [po1] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.poNumber, 'DEMO-PO-001'));
  let [po2] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.poNumber, 'DEMO-PO-002'));
  if (!po1 && sup1 && ingEspresso) {
    [po1] = await db.insert(purchaseOrders).values({
      poNumber: 'DEMO-PO-001', companyId: company.id, outletId: outlet1.id, warehouseId: whOut1?.id ?? null,
      supplierId: sup1.id, status: 'fully_received', expectedDeliveryDate: dateDaysAgo(5),
      subtotal: '2350000.00', taxRatePercent: '0.00', taxAmount: '0.00', grandTotal: '2350000.00',
      notes: 'Pengadaan rutin espresso house blend 10 kg', createdBy: actorUserId, approvedBy: actorUserId, approvedAt: tsDaysAgo(7, 10),
    }).returning();
    const [poItem1] = await db.insert(purchaseOrderItems).values({
      poId: po1.id, ingredientId: ingEspresso.id, quantity: '10.0000', receivedQty: '10.0000',
      uomId: kgId, baseQuantity: '10000.0000', unitPrice: '235000.00', lineTotal: '2350000.00',
    }).returning();

    const [gr1] = await db.insert(goodsReceipts).values({
      grNumber: 'DEMO-GR-001', idempotencyKey: 'demo-gr-001', poId: po1.id, outletId: outlet1.id,
      warehouseId: whOut1?.id ?? whCentral.id, supplierId: sup1.id, receivedDate: dateDaysAgo(5),
      deliveryNoteNo: 'SJ-AKG-2026-081', qcStatus: 'passed', notes: 'Segel utuh, aroma segar.', receivedBy: actorUserId,
    }).returning();
    await db.insert(goodsReceiptItems).values({
      grId: gr1.id, poItemId: poItem1.id, ingredientId: ingEspresso.id, orderedQty: '10.0000',
      acceptedQty: '10.0000', rejectedQty: '0.0000', uomId: kgId, acceptedBaseQty: '10000.0000',
      unitPrice: '235000.00', batchNumber: 'DEMO-BTC-ESP-01', expiryDate: dateDaysAhead(120),
    });

    await db.insert(supplierInvoices).values({
      invoiceNumber: 'DEMO-INV-001', poId: po1.id, grId: gr1.id, supplierId: sup1.id,
      invoiceDate: dateDaysAgo(4), invoicedAmount: '2350000.00', poAmount: '2350000.00',
      receivedAmount: '2350000.00', varianceAmount: '0.00', matchStatus: 'matched',
      notes: '3-way match sesuai PO & GR.', recordedBy: actorUserId,
    }).onConflictDoNothing();
  }

  if (!po2 && sup2 && ingMilk) {
    [po2] = await db.insert(purchaseOrders).values({
      poNumber: 'DEMO-PO-002', companyId: company.id, outletId: outlet2?.id ?? outlet1.id, warehouseId: whOut2?.id ?? whOut1?.id ?? null,
      supplierId: sup2.id, status: 'sent', expectedDeliveryDate: dateDaysAhead(1),
      subtotal: '1032000.00', taxRatePercent: '0.00', taxAmount: '0.00', grandTotal: '1032000.00',
      notes: 'PO Susu UHT mingguan untuk Kemang', createdBy: actorUserId, approvedBy: actorUserId, approvedAt: tsDaysAgo(1, 14), sentAt: tsDaysAgo(1, 15),
    }).returning();
    await db.insert(purchaseOrderItems).values({
      poId: po2.id, ingredientId: ingMilk.id, quantity: '48.0000', receivedQty: '0.0000',
      uomId: lId, baseQuantity: '48000.0000', unitPrice: '21500.00', lineTotal: '1032000.00',
    });

    await db.insert(supplierInvoices).values({
      invoiceNumber: 'DEMO-INV-002', poId: po2.id, supplierId: sup2.id,
      invoiceDate: dateDaysAgo(0), invoicedAmount: '1090000.00', poAmount: '1032000.00',
      receivedAmount: '1032000.00', varianceAmount: '58000.00', matchStatus: 'variance_flagged',
      notes: 'Terdapat selisih ongkir/penyesuaian harga Rp58.000 — perlu tinjauan.', recordedBy: actorUserId,
    }).onConflictDoNothing();
  }

  // Stock Transfers
  if (whCentral && whOut2 && ingEspresso) {
    const [tr1] = await db.select().from(stockTransfers).where(eq(stockTransfers.transferNumber, 'DEMO-TRF-001'));
    if (!tr1) {
      const [created] = await db.insert(stockTransfers).values({
        transferNumber: 'DEMO-TRF-001', idempotencyKey: 'demo-trf-001',
        fromWarehouseId: whCentral.id, toWarehouseId: whOut2.id, fromOutletId: null, toOutletId: outlet2?.id ?? null,
        status: 'in_transit', notes: 'Pengiriman rutin kopi ke Outlet Kemang',
        requestedBy: actorUserId, approvedBy: actorUserId, dispatchedBy: actorUserId, dispatchedAt: tsDaysAgo(0, 8, 30),
      }).returning();
      await db.insert(stockTransferItems).values({
        transferId: created.id, ingredientId: ingEspresso.id, requestedQty: '4000.0000', dispatchedQty: '4000.0000', receivedQty: '0.0000',
      });
    }
  }
  if (whCentral && whOut1 && ingCup) {
    const [tr2] = await db.select().from(stockTransfers).where(eq(stockTransfers.transferNumber, 'DEMO-TRF-002'));
    if (!tr2) {
      const [created] = await db.insert(stockTransfers).values({
        transferNumber: 'DEMO-TRF-002', idempotencyKey: 'demo-trf-002',
        fromWarehouseId: whCentral.id, toWarehouseId: whOut1.id, fromOutletId: null, toOutletId: outlet1.id,
        status: 'received', notes: 'Supply kemasan bulanan Pusat',
        requestedBy: actorUserId, approvedBy: actorUserId, dispatchedBy: actorUserId, receivedBy: actorUserId,
        dispatchedAt: tsDaysAgo(3, 9), receivedAt: tsDaysAgo(3, 13),
      }).returning();
      await db.insert(stockTransferItems).values({
        transferId: created.id, ingredientId: ingCup.id, requestedQty: '500.0000', dispatchedQty: '500.0000', receivedQty: '500.0000',
      });
    }
  }

  // Stock Count (Opname) & Waste Records
  const [sc1] = await db.select().from(stockCounts).where(eq(stockCounts.countNumber, 'DEMO-OPN-001'));
  if (!sc1 && ingMilk && ingEspresso) {
    const [created] = await db.insert(stockCounts).values({
      countNumber: 'DEMO-OPN-001', outletId: outlet1.id, warehouseId: whOut1?.id ?? null,
      status: 'finalized', countMode: 'blind', notes: 'Opname mingguan bar & chiller (Demo)',
      countedBy: actorUserId, approvedBy: actorUserId, finalizedAt: tsDaysAgo(2, 22),
    }).returning();
    await db.insert(stockCountItems).values([
      { stockCountId: created.id, ingredientId: ingEspresso.id, systemQty: '5000.0000', physicalQty: '4950.0000', varianceQty: '-50.0000', unitCostSnapshot: '250.0000', varianceValue: '-12500.00', notes: 'Kalibrasi grinder' },
      { stockCountId: created.id, ingredientId: ingMilk.id, systemQty: '15000.0000', physicalQty: '14800.0000', varianceQty: '-200.0000', unitCostSnapshot: '22.0000', varianceValue: '-4400.00', notes: 'Spillage ringan saat steaming' },
    ]);
  }

  const [{ wCnt }] = await db.select({ wCnt: sql<number>`count(*)::int` }).from(wasteRecords).where(like(wasteRecords.notes, '[DEMO]%'));
  if ((wCnt ?? 0) === 0 && ingMilk && ingEspresso) {
    await db.insert(wasteRecords).values([
      {
        outletId: outlet1.id, ingredientId: ingMilk.id, quantity: '1.0000', uomId: lId,
        baseQuantity: '1000.0000', estimatedValue: '22000.00', reason: 'spillage',
        notes: '[DEMO] Susu tumpah saat jam sibuk pagi', wasteDate: today, warehouseId: whOut1?.id ?? null,
        approvalStatus: 'approved', approvedBy: actorUserId, recordedBy: actorUserId,
      },
      {
        outletId: outlet1.id, ingredientId: ingEspresso.id, quantity: '180.0000', uomId: gId,
        baseQuantity: '180.0000', estimatedValue: '45000.00', reason: 'preparation_error',
        notes: '[DEMO] Dial-in & pengujian ekstraksi batch baru', wasteDate: dateDaysAgo(1), warehouseId: whOut1?.id ?? null,
        approvalStatus: 'approved', approvedBy: actorUserId, recordedBy: actorUserId,
      },
    ]);
  }

  // 4. Production BOM, Production Orders, QC & Non-Conformance
  let [bom1] = await db.select().from(productionBoms).where(eq(productionBoms.code, 'DEMO-BOM-001'));
  if (!bom1 && ingEspresso && ingVan) {
    [bom1] = await db.insert(productionBoms).values({
      companyId: company.id, code: 'DEMO-BOM-001', name: 'Concentrate Cold Brew House 5L',
      outputIngredientId: ingEspresso.id, standardYieldQty: '5000.0000', shelfLifeDays: 7,
      instructions: 'Steeping 16 jam pada suhu chiller 4°C lalu double filter.', isActive: true, createdBy: actorUserId,
    }).returning();
    await db.insert(productionBomItems).values([
      { bomId: bom1.id, ingredientId: ingEspresso.id, quantity: '600.0000', uomId: gId, baseQuantity: '600.0000' },
      { bomId: bom1.id, ingredientId: ingVan.id, quantity: '150.0000', uomId: mlId, baseQuantity: '150.0000' },
    ]);
  }
  if (bom1 && whOut1) {
    await db.insert(productionOrders).values([
      {
        prodNumber: 'DEMO-PRD-001', bomId: bom1.id, outletId: outlet1.id, warehouseId: whOut1.id,
        status: 'in_progress', plannedQty: '5000.0000', batchNumber: 'DEMO-CB-2601', expiryDate: dateDaysAhead(6),
        qcStatus: 'pending', notes: 'Sedang proses steeping 16 jam.', createdBy: actorUserId,
      },
      {
        prodNumber: 'DEMO-PRD-002', bomId: bom1.id, outletId: outlet1.id, warehouseId: whOut1.id,
        status: 'completed', plannedQty: '5000.0000', actualQty: '4725.0000', wasteQty: '275.0000', yieldPct: '94.50',
        totalCost: '159750.00', batchNumber: 'DEMO-CB-2598', expiryDate: dateDaysAhead(4),
        qcStatus: 'passed', notes: 'Yield baik, rasa seimbang.', createdBy: actorUserId, completedBy: actorUserId, completedAt: tsDaysAgo(1, 11),
      },
    ]).onConflictDoNothing();
  }

  let [qc1] = await db.select().from(qualityInspections).where(eq(qualityInspections.inspectionNumber, 'DEMO-QC-001'));
  if (!qc1) {
    [qc1] = await db.insert(qualityInspections).values({
      inspectionNumber: 'DEMO-QC-001', outletId: outlet1.id, refType: 'production_order', refId: 'DEMO-PRD-002',
      templateName: 'QC Cold Brew & Ekstraksi', result: 'passed',
      checklistJson: [{ item: 'Suhu Chiller ≤ 4°C', pass: true }, { item: 'TDS & Aroma Sesuai', pass: true }, { item: 'Label Expired Terpasang', pass: true }],
      notes: 'Lolos seluruh parameter standar.', inspectedBy: actorUserId, inspectedAt: tsDaysAgo(1, 12),
    }).returning();
  }
  const [qc2] = await db.select().from(qualityInspections).where(eq(qualityInspections.inspectionNumber, 'DEMO-QC-002'));
  if (!qc2) {
    const [createdQc2] = await db.insert(qualityInspections).values({
      inspectionNumber: 'DEMO-QC-002', outletId: outlet1.id, refType: 'batch', refId: 'DEMO-BTC-MILK-01',
      batchId: expiringBatchId, templateName: 'Inspeksi Suhu & Kemasan Dairy', result: 'quarantine',
      checklistJson: [{ item: 'Segel Kotak Utuh', pass: true }, { item: 'Suhu Terima ≤ 6°C', pass: false }],
      notes: '2 karton kemasan sedikit penyok, dipisahkan untuk verifikasi.', inspectedBy: actorUserId, inspectedAt: tsDaysAgo(0, 9),
    }).returning();
    await db.insert(nonConformances).values({
      ncNumber: 'DEMO-NC-001', inspectionId: createdQc2.id, outletId: outlet1.id, severity: 'medium',
      description: 'Karton Fresh Milk UHT penyok di sudut bawah saat penerimaan barang.',
      correctiveAction: 'Koordinasi penggantian dengan CV Sumber Dairy sebelum jadwal pengiriman berikutnya.',
      status: 'open', assignedTo: actorUserId, dueDate: dateDaysAhead(2), createdBy: actorUserId,
    }).onConflictDoNothing();
  }

  // 5. POS Shifts, Cash Movements, Orders (spread across last 7 days including today!) & Daily Closings
  let [shiftYest] = await db.select().from(cashierShifts).where(eq(cashierShifts.shiftNumber, 'DEMO-SHF-YEST'));
  if (!shiftYest) {
    [shiftYest] = await db.insert(cashierShifts).values({
      shiftNumber: 'DEMO-SHF-YEST', outletId: outlet1.id, userId: actorUserId, status: 'closed',
      openedAt: tsDaysAgo(1, 7), closedAt: tsDaysAgo(1, 22),
      openingCash: '500000.00', cashSales: '845000.00', nonCashSales: '1965000.00',
      cashIn: '100000.00', cashOut: '45000.00', refundCash: '0.00',
      expectedCash: '1400000.00', actualCash: '1400000.00', cashVariance: '0.00',
      varianceNote: 'Selisih Rp0 (Tepat)', closedBy: actorUserId, reviewedBy: actorUserId, reviewedAt: tsDaysAgo(1, 22, 15),
    }).returning();
  }
  let [shiftToday] = await db.select().from(cashierShifts).where(eq(cashierShifts.shiftNumber, 'DEMO-SHF-TODAY'));
  if (!shiftToday) {
    [shiftToday] = await db.insert(cashierShifts).values({
      shiftNumber: 'DEMO-SHF-TODAY', outletId: outlet1.id, userId: actorUserId, status: 'open',
      openedAt: tsDaysAgo(0, 7),
      openingCash: '500000.00', cashSales: '520000.00', nonCashSales: '1180000.00',
      cashIn: '0.00', cashOut: '25000.00', refundCash: '0.00',
      expectedCash: '995000.00',
    }).returning();
    await db.insert(cashMovements).values([
      { outletId: outlet1.id, shiftId: shiftYest.id, type: 'cash_in', amount: '100000.00', category: 'modal_tambahan', reason: 'Tambahan uang kembalian pecahan Rp5.000 [DEMO]', recordedBy: actorUserId, createdAt: tsDaysAgo(1, 10) },
      { outletId: outlet1.id, shiftId: shiftYest.id, type: 'cash_out', amount: '45000.00', category: 'kas_kecil', reason: 'Beli es batu darurat & tisu [DEMO]', recordedBy: actorUserId, createdAt: tsDaysAgo(1, 15) },
      { outletId: outlet1.id, shiftId: shiftToday.id, type: 'cash_out', amount: '25000.00', category: 'kas_kecil', reason: 'Parkir kurir supplier & galon [DEMO]', recordedBy: actorUserId, createdAt: tsDaysAgo(0, 11) },
    ]);
  }

  // Create 28 realistic paid orders across last 7 days (6..0 days ago) across outlet1 & outlet2
  const productPool = allProducts.filter((p) => p.isAvailable);
  const custNames = ['Andi Pratama', 'Bunga Lestari', 'Citra Dewi', 'Dimas Putra', 'Eka Nugroho', 'Fajar Hidayat', 'Gina Puspita', 'Hadi Kusuma', 'Indah Sari', 'Walk-in Guest'];
  const channels = ['pos', 'pos', 'pos', 'takeaway', 'gofood', 'grabfood'];
  const pms = [cashPm, qrisPm, qrisPm, debitPm, creditPm, transferPm].filter(Boolean);

  for (let i = 1; i <= 28; i++) {
    const orderNum = `DEMO-ORD-${String(i).padStart(3, '0')}`;
    const [existingOrd] = await db.select().from(orders).where(eq(orders.orderNumber, orderNum));
    if (existingOrd) continue;

    // Heavier distribution on today (0) and yesterday (1) so default dashboard view is rich!
    const daysAgo = i <= 8 ? 0 : i <= 14 ? 1 : (i % 5) + 2;
    const bDate = dateDaysAgo(daysAgo);
    const hour = 8 + (i % 12);
    const paidAt = tsDaysAgo(daysAgo, hour, (i * 7) % 55);
    const targetOutlet = outlet2 && i % 3 === 0 ? outlet2 : outlet1;
    const shiftId = targetOutlet.id === outlet1.id ? (daysAgo === 0 ? shiftToday.id : daysAgo === 1 ? shiftYest.id : null) : null;
    const pm = pms[i % pms.length];
    const channel = channels[i % channels.length];

    // Pick 2 or 3 distinct products per order
    const itemCount = (i % 2) + 2;
    let subtotal = 0;
    let recipeCostTotal = 0;
    const builtItems: {
      product: typeof productPool[number];
      qty: number;
      unitPrice: number;
      lineTotal: number;
      unitCost: number;
    }[] = [];

    for (let j = 0; j < itemCount; j++) {
      const prod = productPool[(i + j * 2) % productPool.length];
      if (!prod) continue;
      const qty = j === 0 && i % 3 === 0 ? 2 : 1;
      const unitPrice = Number(prod.sellingPrice);
      const lineTotal = roundMoney(unitPrice * qty);
      // Use reasonable coffee shop ~29% HPP estimate aligned with recipe costing
      const unitCost = roundMoney(unitPrice * 0.29);
      subtotal += lineTotal;
      recipeCostTotal += roundMoney(unitCost * qty);
      builtItems.push({ product: prod, qty, unitPrice, lineTotal, unitCost });
    }

    const discountAmount = i % 4 === 0 ? roundMoney(subtotal * 0.1) : 0;
    const afterDiscount = subtotal - discountAmount;
    const taxAmount = roundMoney(afterDiscount * 0.1);
    const grandTotal = roundMoney(afterDiscount + taxAmount);

    const [ord] = await db.insert(orders).values({
      clientUuid: `demo-ord-uuid-${String(i).padStart(3, '0')}`,
      orderNumber: orderNum,
      outletId: targetOutlet.id,
      shiftId,
      cashierUserId: actorUserId,
      channel,
      customerName: custNames[i % custNames.length],
      orderStatus: 'paid',
      paymentStatus: 'paid',
      subtotal: subtotal.toFixed(2),
      discountAmount: discountAmount.toFixed(2),
      discountCode: discountAmount > 0 ? 'DISC-10' : null,
      discountReason: discountAmount > 0 ? 'Promo Member Demo' : null,
      taxRatePercent: '10.00',
      taxAmount: taxAmount.toFixed(2),
      grandTotal: grandTotal.toFixed(2),
      totalRecipeCost: recipeCostTotal.toFixed(2),
      isCostComplete: true,
      syncStatus: 'synced',
      paidAt,
      businessDate: bDate,
      createdAt: paidAt,
      updatedAt: paidAt,
    }).returning();

    for (const bi of builtItems) {
      await db.insert(orderItems).values({
        orderId: ord.id,
        productId: bi.product.id,
        productSkuSnapshot: bi.product.sku,
        productNameSnapshot: bi.product.name,
        categoryNameSnapshot: bi.product.productType,
        quantity: bi.qty.toFixed(2),
        unitPriceSnapshot: bi.unitPrice.toFixed(2),
        modifiersTotal: '0.00',
        lineTotal: bi.lineTotal.toFixed(2),
        unitCostSnapshot: bi.unitCost.toFixed(2),
        isCostComplete: true,
      });
    }

    if (pm) {
      await db.insert(orderPayments).values({
        orderId: ord.id,
        paymentMethodId: pm.id,
        paymentCodeSnapshot: pm.code,
        paymentNameSnapshot: pm.name,
        amount: grandTotal.toFixed(2),
        amountTendered: grandTotal.toFixed(2),
        changeAmount: '0.00',
        referenceNo: pm.isCash ? null : `DEMO-REF-${String(i).padStart(4, '0')}`,
        status: 'paid',
        paidAt,
        recordedBy: actorUserId,
        createdAt: paidAt,
      });
    }
  }

  // Daily closings for past 3 days on outlet1
  for (const dAgo of [1, 2, 3]) {
    const bDate = dateDaysAgo(dAgo);
    await db.insert(dailyClosings).values({
      outletId: outlet1.id, businessDate: bDate, status: 'closed',
      orderCount: 4 + dAgo, grossSales: (1650000 + dAgo * 180000).toFixed(2),
      discountTotal: '85000.00', taxTotal: '156500.00', refundTotal: '0.00', voidTotal: '0.00',
      netSales: (1565000 + dAgo * 180000).toFixed(2), cashSales: '580000.00', nonCashSales: (985000 + dAgo * 180000).toFixed(2),
      cashIn: '100000.00', cashOut: '45000.00', expectedCash: '1135000.00', actualCash: '1135000.00', cashVariance: '0.00',
      wasteValue: dAgo === 1 ? '45000.00' : '22000.00', notes: '[DEMO] Closing harian terverifikasi.',
      closedBy: actorUserId, closedAt: tsDaysAgo(dAgo, 22, 30),
    }).onConflictDoNothing();
  }

  // 6. HRIS & Workforce (6 employees, shifts, attendance, leave)
  const depts = await db.select().from(employeeDepartments);
  const positions = await db.select().from(employeePositions);
  const shiftTpls = await db.select().from(shiftTemplates);
  const deptByCode = new Map(depts.map((d) => [d.code, d.id]));
  const posByCode = new Map(positions.map((p) => [p.code, p.id]));

  const empDefs = [
    { code: 'DEMO-EMP-01', name: 'Raka Mahendra', dept: 'DEP-OPS', pos: 'POS-SM', outlet: outlet1, email: 'raka@kopinusantara.id', phone: '0812-1000-0001', basic: 7500000, allow: 1500000, transport: 600000, status: 'active' },
    { code: 'DEMO-EMP-02', name: 'Nadia Kartika', dept: 'DEP-OPS', pos: 'POS-SPV', outlet: outlet1, email: 'nadia@kopinusantara.id', phone: '0812-1000-0002', basic: 5800000, allow: 900000, transport: 500000, status: 'active' },
    { code: 'DEMO-EMP-03', name: 'Bagus Saputra', dept: 'DEP-OPS', pos: 'POS-BAR', outlet: outlet1, email: 'bagus@kopinusantara.id', phone: '0812-1000-0003', basic: 4800000, allow: 500000, transport: 450000, status: 'active' },
    { code: 'DEMO-EMP-04', name: 'Putri Ayu Lestari', dept: 'DEP-OPS', pos: 'POS-CSH', outlet: outlet2 ?? outlet1, email: 'putri@kopinusantara.id', phone: '0812-1000-0004', basic: 4600000, allow: 450000, transport: 450000, status: 'active' },
    { code: 'DEMO-EMP-05', name: 'Reza Kurniawan', dept: 'DEP-WH', pos: 'POS-WH', outlet: outlet1, email: 'reza@kopinusantara.id', phone: '0812-1000-0005', basic: 4900000, allow: 600000, transport: 500000, status: 'active' },
    { code: 'DEMO-EMP-06', name: 'Tania Wijaya', dept: 'DEP-PROD', pos: 'POS-PRD', outlet: outlet2 ?? outlet1, email: 'tania@kopinusantara.id', phone: '0812-1000-0006', basic: 5400000, allow: 800000, transport: 500000, status: 'active' },
  ];

  for (const e of empDefs) {
    await db.insert(employees).values({
      companyId: company.id, employeeCode: e.code, fullName: e.name, email: e.email, phone: e.phone,
      outletId: e.outlet.id, departmentId: deptByCode.get(e.dept) ?? null, positionId: posByCode.get(e.pos) ?? null,
      joinDate: '2025-01-15', contractEndDate: dateDaysAhead(180), status: e.status, notes: 'Data karyawan demo',
    }).onConflictDoNothing();
  }
  const demoEmps = await db.select().from(employees).where(like(employees.employeeCode, 'DEMO-EMP-%'));
  const empByCode = new Map(demoEmps.map((e) => [e.employeeCode, e]));

  const morningTpl = shiftTpls[0];
  if (morningTpl) {
    for (let i = 0; i < demoEmps.length; i++) {
      const emp = demoEmps[i];
      await db.insert(employeeShifts).values({
        outletId: emp.outletId, employeeId: emp.id, shiftTemplateId: morningTpl.id,
        shiftDate: today, status: 'scheduled', assignedBy: actorUserId,
      }).onConflictDoNothing();
    }
  }

  const [{ attCnt }] = await db.select({ attCnt: sql<number>`count(*)::int` }).from(attendanceRecords).where(eq(attendanceRecords.notes, '[DEMO]'));
  if ((attCnt ?? 0) === 0 && demoEmps.length > 0) {
    for (let i = 0; i < demoEmps.length; i++) {
      const emp = demoEmps[i];
      const isLate = i === 2;
      await db.insert(attendanceRecords).values({
        outletId: emp.outletId, employeeId: emp.id, attendanceDate: today,
        clockInAt: tsDaysAgo(0, 7, isLate ? 18 : 0), workMinutes: 480, lateMinutes: isLate ? 18 : 0,
        status: isLate ? 'late' : 'present', notes: '[DEMO]', recordedBy: actorUserId,
      });
    }
  }

  const [{ lvCnt }] = await db.select({ lvCnt: sql<number>`count(*)::int` }).from(leaveRequests).where(like(leaveRequests.reason, '[DEMO]%'));
  if ((lvCnt ?? 0) === 0 && demoEmps.length >= 2) {
    await db.insert(leaveRequests).values([
      {
        outletId: demoEmps[0].outletId, employeeId: demoEmps[0].id, leaveType: 'annual',
        startDate: dateDaysAhead(5), endDate: dateDaysAhead(6), daysCount: 2,
        reason: '[DEMO] Urusan keluarga akhir pekan', status: 'pending',
      },
      {
        outletId: demoEmps[1].outletId, employeeId: demoEmps[1].id, leaveType: 'sick',
        startDate: dateDaysAgo(3), endDate: dateDaysAgo(3), daysCount: 1,
        reason: '[DEMO] Istirahat demam (surat dokter terlampir)', status: 'approved',
        reviewedBy: actorUserId, reviewedAt: tsDaysAgo(3, 8), reviewNote: 'Disetujui, semoga lekas sembuh.',
      },
    ]);
  }

  // 7. Approvals, Tasks, Notifications, Checklists
  const [{ appCnt }] = await db.select({ appCnt: sql<number>`count(*)::int` }).from(approvalRequests).where(like(approvalRequests.refNumber, 'DEMO-%'));
  if ((appCnt ?? 0) === 0) {
    await db.insert(approvalRequests).values([
      {
        companyId: company.id, outletId: outlet1.id, transactionType: 'purchase_requisition', entityId: pr1?.id ?? 1,
        refNumber: 'DEMO-PR-001', title: 'PR Restock Sirup Vanilla Premium (12 L)', amount: '780000.00',
        requiredRoleCode: 'procurement_manager', status: 'pending', requestedBy: actorUserId, slaDueAt: tsDaysAgo(-1, 17),
      },
      {
        companyId: company.id, outletId: outlet2?.id ?? outlet1.id, transactionType: 'purchase_order', entityId: po2?.id ?? 1,
        refNumber: 'DEMO-PO-002', title: 'PO Susu UHT Kemang (48 L) — Selisih Invoice', amount: '1090000.00',
        requiredRoleCode: 'owner', status: 'pending', requestedBy: actorUserId, slaDueAt: tsDaysAgo(-1, 12),
      },
      {
        companyId: company.id, outletId: outlet1.id, transactionType: 'leave_request', entityId: 1,
        refNumber: 'DEMO-LV-001', title: 'Pengajuan Cuti Tahunan Raka Mahendra (2 hari)', amount: '0.00',
        requiredRoleCode: 'hr_manager', status: 'pending', requestedBy: actorUserId, slaDueAt: tsDaysAgo(-2, 17),
      },
    ]);
  }

  const [{ tskCnt }] = await db.select({ tskCnt: sql<number>`count(*)::int` }).from(tasks).where(like(tasks.title, '[DEMO]%'));
  if ((tskCnt ?? 0) === 0) {
    await db.insert(tasks).values([
      { companyId: company.id, outletId: outlet1.id, title: '[DEMO] Verifikasi batch Fresh Milk UHT <14 hari', description: 'Gunakan prinsip FEFO untuk semua order pagi.', priority: 'high', status: 'open', assignedTo: actorUserId, dueDate: dateDaysAhead(1), createdBy: actorUserId },
      { companyId: company.id, outletId: outlet2?.id ?? outlet1.id, title: '[DEMO] Tindak lanjuti selisih invoice CV Sumber Dairy', description: 'Konfirmasi selisih Rp58.000 pada DEMO-INV-002.', priority: 'urgent', status: 'in_progress', assignedTo: actorUserId, dueDate: today, createdBy: actorUserId },
      { companyId: company.id, outletId: outlet1.id, title: '[DEMO] Backflush & kalibrasi mesin espresso minggu ini', description: 'Pastikan tekanan brew stabil di 9 bar.', priority: 'medium', status: 'open', assignedTo: actorUserId, dueDate: dateDaysAhead(2), createdBy: actorUserId },
      { companyId: company.id, outletId: outlet1.id, title: '[DEMO] Finalisasi materi promo bundle pagi', description: 'Koordinasi kasir & banner outlet.', priority: 'low', status: 'done', assignedTo: actorUserId, dueDate: dateDaysAgo(1), createdBy: actorUserId, completedAt: tsDaysAgo(1, 16) },
    ]);
  }

  const [{ ntfCnt }] = await db.select({ ntfCnt: sql<number>`count(*)::int` }).from(notifications).where(like(notifications.title, '[DEMO]%'));
  if ((ntfCnt ?? 0) === 0) {
    await db.insert(notifications).values([
      { outletId: outlet1.id, severity: 'warning', category: 'inventory', title: '[DEMO] Stok Sirup Vanilla di bawah minimum', message: 'Sisa stok 950 ml dari batas minimum 1.500 ml.', refType: 'ingredient', refId: 'DEMO-ING-VAN', isRead: false },
      { outletId: outlet1.id, severity: 'urgent', category: 'procurement', title: '[DEMO] Selisih invoice supplier Rp58.000', message: 'Invoice DEMO-INV-002 melebihi nilai PO DEMO-PO-002.', refType: 'invoice', refId: 'DEMO-INV-002', isRead: false },
      { outletId: outlet1.id, severity: 'warning', category: 'expiry', title: '[DEMO] Batch susu kedaluwarsa 9 hari lagi', message: 'DEMO-BTC-MILK-01 (4.5 L) perlu diprioritaskan.', refType: 'batch', refId: 'DEMO-BTC-MILK-01', isRead: false },
      { outletId: outlet1.id, severity: 'info', category: 'approval', title: '[DEMO] 3 permintaan approval menunggu keputusan', message: 'Periksa PR, PO selisih invoice, dan cuti karyawan.', refType: 'approval', refId: 'DEMO-PR-001', isRead: false },
    ]);
  }

  const chkTpls = await db.select().from(checklistTemplates);
  const [{ chkExCnt }] = await db.select({ chkExCnt: sql<number>`count(*)::int` }).from(checklistExecutions).where(eq(checklistExecutions.issueNotes, '[DEMO]'));
  if ((chkExCnt ?? 0) === 0 && chkTpls.length > 0) {
    await db.insert(checklistExecutions).values(
      chkTpls.slice(0, 2).map((tpl, idx) => ({
        templateId: tpl.id,
        outletId: outlet1.id,
        executionDate: today,
        resultsJson: (Array.isArray(tpl.itemsJson) ? tpl.itemsJson : []).map((label: unknown) => ({
          label: String(label),
          checked: true,
        })),
        completionPct: idx === 0 ? '100.00' : '90.00',
        status: 'verified',
        issueNotes: '[DEMO]',
        executedBy: actorUserId,
        verifiedBy: actorUserId,
        verifiedAt: tsDaysAgo(0, 8),
      }))
    );
  }

  // 8. Accounting & General Ledger (Fase 3)
  const ym = currentYm();
  const [period] = await db.select().from(accountingPeriods).where(eq(accountingPeriods.code, ym));
  const allAccounts = await db.select().from(accounts);
  const accByCode = new Map(allAccounts.map((a) => [a.code, a]));
  const allBanks = await db.select().from(bankAccounts);
  const mainBank = allBanks.find((b) => b.code === 'BANK-MAIN') ?? allBanks[0];
  const cashBank = allBanks.find((b) => b.code === 'CASH-OPS') ?? allBanks[0];
  const pettyBank = allBanks.find((b) => b.code === 'PETTY-01') ?? allBanks[0];
  const allCostCenters = await db.select().from(costCenters);
  const ccMain = allCostCenters[0];

  // Update bank account balances for demo realism only when demo bank txs aren't present yet
  const [{ btxCnt }] = await db.select({ btxCnt: sql<number>`count(*)::int` }).from(bankTransactions).where(like(bankTransactions.description, '[DEMO]%'));
  if ((btxCnt ?? 0) === 0 && mainBank && cashBank) {
    await db.insert(bankTransactions).values([
      { bankAccountId: mainBank.id, outletId: outlet1.id, txDate: dateDaysAgo(10), type: 'in', amount: '125000000.00', refType: 'manual', description: '[DEMO] Setoran modal awal operasional', isReconciled: true, reconciledAt: tsDaysAgo(9, 10), recordedBy: actorUserId },
      { bankAccountId: mainBank.id, outletId: outlet1.id, txDate: dateDaysAgo(4), type: 'out', amount: '2350000.00', refType: 'ap_payment', refId: 'DEMO-AP-001', description: '[DEMO] Pembayaran invoice PT Agro Kopi Gayo', isReconciled: true, reconciledAt: tsDaysAgo(3, 10), recordedBy: actorUserId },
      { bankAccountId: mainBank.id, outletId: outlet1.id, txDate: dateDaysAgo(2), type: 'in', amount: '8450000.00', refType: 'pos_deposit', description: '[DEMO] Settlement QRIS & Kartu mingguan', isReconciled: false, recordedBy: actorUserId },
      { bankAccountId: cashBank.id, outletId: outlet1.id, txDate: dateDaysAgo(1), type: 'in', amount: '2400000.00', refType: 'pos_deposit', description: '[DEMO] Setoran tunai kasir harian', isReconciled: true, reconciledAt: tsDaysAgo(0, 9), recordedBy: actorUserId },
    ]);
    await db.update(bankAccounts).set({ currentBalance: '131100000.00' }).where(eq(bankAccounts.id, mainBank.id));
    await db.update(bankAccounts).set({ currentBalance: '4850000.00' }).where(eq(bankAccounts.id, cashBank.id));
    if (pettyBank) {
      await db.update(bankAccounts).set({ currentBalance: '1750000.00' }).where(eq(bankAccounts.id, pettyBank.id));
    }
  }

  // Balanced Journal Entries (4 posted)
  const journalDefs = [
    {
      num: 'DEMO-JRN-001', date: dateDaysAgo(10), mod: 'manual', ref: 'DEMO-CAP', desc: 'Setoran Modal Awal Operasional Kopi Nusantara',
      lines: [
        { code: '1102', debit: '125000000.00', credit: '0.00', desc: 'Bank Operasional Utama' },
        { code: '3101', debit: '0.00', credit: '125000000.00', desc: 'Modal Disetor' },
      ],
    },
    {
      num: 'DEMO-JRN-002', date: dateDaysAgo(4), mod: 'procurement', ref: 'DEMO-INV-001', desc: 'Pembelian House Blend PT Agro Kopi Gayo',
      lines: [
        { code: '1301', debit: '2350000.00', credit: '0.00', desc: 'Persediaan Bahan Baku' },
        { code: '2101', debit: '0.00', credit: '2350000.00', desc: 'Hutang Usaha Supplier' },
      ],
    },
    {
      num: 'DEMO-JRN-003', date: dateDaysAgo(1), mod: 'pos', ref: 'DEMO-POS-WEEK', desc: 'Rekap Penjualan Mingguan POS & HPP',
      lines: [
        { code: '1101', debit: '2400000.00', credit: '0.00', desc: 'Kas Laci POS' },
        { code: '1102', debit: '8450000.00', credit: '0.00', desc: 'QRIS / Debit / Kredit' },
        { code: '4101', debit: '0.00', credit: '9863636.36', desc: 'Penjualan Minuman & Makanan' },
        { code: '2102', debit: '0.00', credit: '986363.64', desc: 'Pajak PB1 10%' },
        { code: '5101', debit: '2860454.55', credit: '0.00', desc: 'HPP Bahan Baku Terjual' },
        { code: '1301', debit: '0.00', credit: '2860454.55', desc: 'Pemakaian Persediaan' },
      ],
    },
    {
      num: 'DEMO-JRN-004', date: dateDaysAgo(2), mod: 'expense', ref: 'DEMO-EXP-001', desc: 'Beban Sewa Outlet, Listrik & Pemasaran',
      lines: [
        { code: '6201', debit: '8500000.00', credit: '0.00', desc: 'Sewa Outlet Bulan Berjalan' },
        { code: '6202', debit: '1850000.00', credit: '0.00', desc: 'Listrik, Air & Internet' },
        { code: '6203', debit: '1200000.00', credit: '0.00', desc: 'Iklan & Promosi Digital' },
        { code: '1102', debit: '0.00', credit: '11550000.00', desc: 'Pembayaran Bank Utama' },
      ],
    },
  ];
  let postedJournalId: number | null = null;
  if (period) {
    for (const jd of journalDefs) {
      const [existingJ] = await db.select().from(journalEntries).where(eq(journalEntries.journalNumber, jd.num));
      if (existingJ) {
        postedJournalId = postedJournalId ?? existingJ.id;
        continue;
      }
      const totalD = jd.lines.reduce((s, l) => s + Number(l.debit), 0);
      const totalC = jd.lines.reduce((s, l) => s + Number(l.credit), 0);
      const [je] = await db.insert(journalEntries).values({
        journalNumber: jd.num, companyId: company.id, periodId: period.id, outletId: outlet1.id,
        entryDate: jd.date, sourceModule: jd.mod, sourceRef: jd.ref, idempotencyKey: `demo-${jd.num}`,
        description: jd.desc, totalDebit: totalD.toFixed(2), totalCredit: totalC.toFixed(2),
        status: 'posted', createdBy: actorUserId, approvedBy: actorUserId, postedAt: new Date(),
      }).returning();
      postedJournalId = postedJournalId ?? je.id;
      for (const l of jd.lines) {
        const acc = accByCode.get(l.code);
        if (!acc) continue;
        await db.insert(journalLines).values({
          journalId: je.id, accountId: acc.id, costCenterId: ccMain?.id ?? null, outletId: outlet1.id,
          description: l.desc, debit: l.debit, credit: l.credit,
        });
      }
    }

    // Closing checklist steps
    const [{ ccCnt }] = await db.select({ ccCnt: sql<number>`count(*)::int` }).from(closingChecklists).where(like(closingChecklists.stepCode, 'DEMO-CLS-%'));
    if ((ccCnt ?? 0) === 0) {
      await db.insert(closingChecklists).values([
        { companyId: company.id, periodId: period.id, stepCode: 'DEMO-CLS-01', title: 'Rekonsiliasi Kas & Bank Operasional', isCompleted: true, completedBy: actorUserId, completedAt: tsDaysAgo(0, 10) },
        { companyId: company.id, periodId: period.id, stepCode: 'DEMO-CLS-02', title: 'Review & Match Invoice Supplier (3-Way)', isCompleted: false, notes: 'Menunggu resolusi selisih DEMO-INV-002' },
        { companyId: company.id, periodId: period.id, stepCode: 'DEMO-CLS-03', title: 'Posting Jurnal Depresiasi & Beban Akrual', isCompleted: false },
      ]);
    }
  }

  // AP Payment, AR Invoices & Receipts, Expenses, Bank Transfer
  const [inv1] = await db.select().from(supplierInvoices).where(eq(supplierInvoices.invoiceNumber, 'DEMO-INV-001'));
  if (inv1 && sup1 && mainBank) {
    await db.insert(apPayments).values({
      paymentNumber: 'DEMO-AP-001', supplierInvoiceId: inv1.id, supplierId: sup1.id, bankAccountId: mainBank.id,
      paymentDate: dateDaysAgo(4), amount: '2350000.00', referenceNo: 'TRF-BCA-882101',
      notes: 'Pelunasan invoice biji kopi', journalId: postedJournalId, paidBy: actorUserId,
    }).onConflictDoNothing();
  }

  const [ar1] = await db.select().from(arInvoices).where(eq(arInvoices.invoiceNumber, 'DEMO-AR-001'));
  if (!ar1 && mainBank) {
    const [createdAr1] = await db.insert(arInvoices).values({
      invoiceNumber: 'DEMO-AR-001', companyId: company.id, outletId: outlet1.id,
      customerName: 'PT Kreatif Digital Indonesia', invoiceDate: dateDaysAgo(6), dueDate: dateDaysAhead(8),
      amount: '4500000.00', paidAmount: '2000000.00', status: 'partial',
      description: 'Catering Coffee Break Seminar 150 pax', journalId: postedJournalId, createdBy: actorUserId,
    }).returning();
    await db.insert(arReceipts).values({
      receiptNumber: 'DEMO-RCPT-001', arInvoiceId: createdAr1.id, bankAccountId: mainBank.id,
      receiptDate: dateDaysAgo(5), amount: '2000000.00', referenceNo: 'DP-KDI-001', journalId: postedJournalId, recordedBy: actorUserId,
    }).onConflictDoNothing();
  }
  await db.insert(arInvoices).values({
    invoiceNumber: 'DEMO-AR-002', companyId: company.id, outletId: outlet2?.id ?? outlet1.id,
    customerName: 'Coworking Space Sudirman', invoiceDate: dateDaysAgo(3), dueDate: dateDaysAhead(11),
    amount: '3200000.00', paidAmount: '0.00', status: 'open',
    description: 'Supply Roasted Beans 20kg bulanan', createdBy: actorUserId,
  }).onConflictDoNothing();

  const expCats = await db.select().from(expenseCategories);
  const expCatByCode = new Map(expCats.map((c) => [c.code, c.id]));
  const expDefs = [
    { num: 'DEMO-EXP-001', cat: 'EXP-RENT', amount: '8500000.00', desc: 'Sewa Outlet Pusat Bulan Berjalan', status: 'paid' },
    { num: 'DEMO-EXP-002', cat: 'EXP-UTIL', amount: '1850000.00', desc: 'Tagihan Listrik PLN, Air PDAM & Fiber', status: 'paid' },
    { num: 'DEMO-EXP-003', cat: 'EXP-MKT', amount: '1200000.00', desc: 'Iklan Instagram & Promo Kopi Pagi', status: 'paid' },
    { num: 'DEMO-EXP-004', cat: 'EXP-MNT', amount: '650000.00', desc: 'Servis Burr Grinder & Gasket Mesin', status: 'pending_approval' },
  ];
  for (const ex of expDefs) {
    await db.insert(expenseTransactions).values({
      expenseNumber: ex.num, companyId: company.id, outletId: outlet1.id, costCenterId: ccMain?.id ?? null,
      categoryId: expCatByCode.get(ex.cat) ?? expCats[0].id, bankAccountId: mainBank?.id ?? null,
      expenseDate: dateDaysAgo(2), amount: ex.amount, description: ex.desc, status: ex.status,
      journalId: ex.status === 'paid' ? postedJournalId : null, requestedBy: actorUserId,
      approvedBy: ex.status === 'paid' ? actorUserId : null, approvedAt: ex.status === 'paid' ? tsDaysAgo(2, 11) : null,
    }).onConflictDoNothing();
  }

  if (mainBank && pettyBank) {
    await db.insert(bankTransfers).values({
      transferNumber: 'DEMO-BTRF-001', companyId: company.id, fromBankAccountId: mainBank.id, toBankAccountId: pettyBank.id,
      transferDate: dateDaysAgo(3), amount: '1500000.00', feeAmount: '0.00', reference: 'PC-REPLENISH',
      notes: 'Pengisian kembali kas kecil outlet', journalEntryId: postedJournalId, createdBy: actorUserId,
    }).onConflictDoNothing();
  }

  // 9. Payroll & Compensation (Fase 3)
  for (const ed of empDefs) {
    const emp = empByCode.get(ed.code);
    if (!emp) continue;
    await db.insert(employeeCompensations).values({
      employeeId: emp.id, basicSalary: ed.basic.toFixed(2), fixedAllowance: ed.allow.toFixed(2),
      transportAllowance: ed.transport.toFixed(2), mealAllowancePerDay: '25000.00', overtimeRatePerHour: '30000.00',
      bpjsDeductionPct: '3.00', taxDeductionPct: '2.50', bankName: 'BCA',
      bankAccountNumber: `882019${emp.id}00`, ptkpStatus: 'TK/0', effectiveDate: '2026-01-01', updatedBy: actorUserId,
    }).onConflictDoNothing();
  }

  const [existingPayRun] = await db.select().from(payrollRuns).where(eq(payrollRuns.runNumber, 'DEMO-PAY-001'));
  if (!existingPayRun && demoEmps.length > 0) {
    const totalGross = empDefs.reduce((s, e) => s + e.basic + e.allow + e.transport + 22 * 25000 + 120000, 0);
    const totalDed = empDefs.reduce((s, e) => s + Math.round(e.basic * 0.055), 0);
    const totalNet = totalGross - totalDed;
    const [run] = await db.insert(payrollRuns).values({
      runNumber: 'DEMO-PAY-001', companyId: company.id, periodCode: ym,
      startDate: `${ym}-01`, endDate: `${ym}-28`, status: 'paid',
      totalGross: totalGross.toFixed(2), totalDeductions: totalDed.toFixed(2), totalNet: totalNet.toFixed(2),
      employeeCount: demoEmps.length, journalId: postedJournalId,
      createdBy: actorUserId, approvedBy: actorUserId, paidAt: tsDaysAgo(1, 14),
      notes: 'Payroll demo bulanan terverifikasi.',
    }).returning();

    for (const ed of empDefs) {
      const emp = empByCode.get(ed.code);
      if (!emp) continue;
      const allowances = ed.allow + ed.transport + 22 * 25000;
      const overtime = 120000;
      const gross = ed.basic + allowances + overtime;
      const bpjs = Math.round(ed.basic * 0.03);
      const tax = Math.round(ed.basic * 0.025);
      const ded = bpjs + tax;
      await db.insert(payrollLines).values({
        runId: run.id, employeeId: emp.id, outletId: emp.outletId, daysPresent: 22, lateMinutes: 0, overtimeHours: '4.00',
        basicSalary: ed.basic.toFixed(2), allowancesTotal: allowances.toFixed(2), overtimePay: overtime.toFixed(2),
        serviceChargePay: '0.00', grossPay: gross.toFixed(2), bpjsDeduction: bpjs.toFixed(2), taxDeduction: tax.toFixed(2),
        lateDeduction: '0.00', otherDeduction: '0.00', totalDeduction: ded.toFixed(2), netPay: (gross - ded).toFixed(2),
      });
    }

    const [{ scCnt }] = await db.select({ scCnt: sql<number>`count(*)::int` }).from(serviceChargePools).where(like(serviceChargePools.notes, '[DEMO]%'));
    if ((scCnt ?? 0) === 0) {
      await db.insert(serviceChargePools).values({
        companyId: company.id, outletId: outlet1.id, periodCode: ym,
        totalCollected: '2400000.00', employeeCount: 4, amountPerEmployee: '600000.00',
        status: 'distributed', notes: '[DEMO] Pool service charge bulan berjalan', createdBy: actorUserId,
      });
    }
    const [{ salCnt }] = await db.select({ salCnt: sql<number>`count(*)::int` }).from(salaryChangeHistory).where(like(salaryChangeHistory.reason, '[DEMO]%'));
    if ((salCnt ?? 0) === 0 && demoEmps[0]) {
      await db.insert(salaryChangeHistory).values({
        employeeId: demoEmps[0].id, previousBasicSalary: '6800000.00', newBasicSalary: '7500000.00',
        effectiveDate: '2026-01-01', reason: '[DEMO] Promosi Store Manager', changedBy: actorUserId,
      });
    }
  }

  // 10. CRM, Loyalty & Marketing (Fase 3)
  const tiers = await db.select().from(membershipTiers);
  const tierByCode = new Map(tiers.map((t) => [t.code, t.id]));
  const cusDefs = [
    { code: 'DEMO-CUS-01', name: 'Amanda Kusuma', phone: '081900001001', email: 'amanda@mail.id', tier: 'PLATINUM', seg: 'high_value', pts: 1240, spend: '6200000.00', visits: 64 },
    { code: 'DEMO-CUS-02', name: 'Bimo Santoso', phone: '081900001002', email: 'bimo@mail.id', tier: 'GOLD', seg: 'frequent', pts: 480, spend: '2450000.00', visits: 31 },
    { code: 'DEMO-CUS-03', name: 'Clara Wijaya', phone: '081900001003', email: 'clara@mail.id', tier: 'GOLD', seg: 'frequent', pts: 390, spend: '1980000.00', visits: 24 },
    { code: 'DEMO-CUS-04', name: 'Danu Saputra', phone: '081900001004', email: 'danu@mail.id', tier: 'SILVER', seg: 'active', pts: 165, spend: '840000.00', visits: 12 },
    { code: 'DEMO-CUS-05', name: 'Erika Putri', phone: '081900001005', email: 'erika@mail.id', tier: 'SILVER', seg: 'at_risk', pts: 110, spend: '620000.00', visits: 7 },
    { code: 'DEMO-CUS-06', name: 'Farhan Hakim', phone: '081900001006', email: 'farhan@mail.id', tier: 'BASIC', seg: 'new', pts: 25, spend: '180000.00', visits: 2 },
  ];
  for (const c of cusDefs) {
    await db.insert(customers).values({
      companyId: company.id, customerCode: c.code, fullName: c.name, phone: c.phone, email: c.email,
      tierId: tierByCode.get(c.tier) ?? null, segment: c.seg, status: 'active', marketingConsent: true,
      pointBalance: c.pts, totalSpend: c.spend, visitCount: c.visits, lastPurchaseAt: tsDaysAgo(c.visits > 20 ? 0 : 4, 15),
    }).onConflictDoNothing();
  }
  const demoCusts = await db.select().from(customers).where(like(customers.customerCode, 'DEMO-CUS-%'));
  if (demoCusts[0]) {
    await db.insert(loyaltyLedger).values({
      customerId: demoCusts[0].id, outletId: outlet1.id, txType: 'earn', pointsDelta: 120, balanceAfter: 1240,
      refType: 'order', refId: 'DEMO-ORD-001', idempotencyKey: 'demo-loy-001', reason: 'Perolehan poin transaksi catering', recordedBy: actorUserId,
    }).onConflictDoNothing();
  }
  const [{ fbCnt }] = await db.select({ fbCnt: sql<number>`count(*)::int` }).from(customerFeedback).where(like(customerFeedback.message, '[DEMO]%'));
  if ((fbCnt ?? 0) === 0 && demoCusts.length >= 2) {
    await db.insert(customerFeedback).values([
      { companyId: company.id, outletId: outlet1.id, customerId: demoCusts[0].id, type: 'feedback', category: 'product', priority: 'low', rating: 5, message: '[DEMO] Kopi Susu Gula Aren & Croissant selalu konsisten enak!', status: 'resolved', resolutionNote: 'Apresiasi disampaikan ke tim bar.', resolvedAt: tsDaysAgo(1, 14) },
      { companyId: company.id, outletId: outlet2?.id ?? outlet1.id, customerId: demoCusts[1].id, type: 'complaint', category: 'service', priority: 'high', rating: 3, message: '[DEMO] Antrean takeaway pagi cukup lama saat jam 08:30.', status: 'open', assignedTo: actorUserId },
    ]);
  }

  let [cmp1] = await db.select().from(marketingCampaigns).where(eq(marketingCampaigns.code, 'DEMO-CMP-01'));
  if (!cmp1) {
    [cmp1] = await db.insert(marketingCampaigns).values({
      companyId: company.id, code: 'DEMO-CMP-01', name: 'Ngopi Pagi Hemat 15%', objective: 'retention', channel: 'in_store',
      targetSegment: 'frequent', startDate: dateDaysAgo(10), endDate: dateDaysAhead(20),
      budgetAmount: '2500000.00', actualCost: '1200000.00', attributedSales: '8900000.00', redemptionCount: 74,
      status: 'active', description: 'Diskon pagi pukul 07:00–10:00 untuk seluruh espresso based.', createdBy: actorUserId, approvedBy: actorUserId,
    }).returning();
  }
  await db.insert(marketingCampaigns).values({
    companyId: company.id, code: 'DEMO-CMP-02', name: 'Referral Teman Ngopi', objective: 'acquisition', channel: 'whatsapp',
    targetSegment: 'new', startDate: dateDaysAgo(5), endDate: dateDaysAhead(25),
    budgetAmount: '1500000.00', actualCost: '450000.00', attributedSales: '3100000.00', redemptionCount: 28,
    status: 'active', description: 'Voucher Rp15.000 bagi pelanggan baru yang direferensikan.', createdBy: actorUserId, approvedBy: actorUserId,
  }).onConflictDoNothing();

  await db.insert(vouchers).values([
    { companyId: company.id, campaignId: cmp1?.id ?? null, code: 'DEMO-VCH-10', name: 'Potongan Rp10.000 Member', discountType: 'fixed', discountValue: '10000.00', minTransaction: '50000.00', usageLimit: 200, usedCount: 38, validFrom: dateDaysAgo(10), validUntil: dateDaysAhead(20), isActive: true },
    { companyId: company.id, campaignId: cmp1?.id ?? null, code: 'DEMO-VCH-20', name: 'Diskon 20% Pastry Bundle', discountType: 'percent', discountValue: '20.00', minTransaction: '75000.00', usageLimit: 100, usedCount: 19, validFrom: dateDaysAgo(10), validUntil: dateDaysAhead(20), isActive: true },
  ]).onConflictDoNothing();

  const [vch1] = await db.select().from(vouchers).where(eq(vouchers.code, 'DEMO-VCH-10'));
  const [{ vrCnt }] = await db.select({ vrCnt: sql<number>`count(*)::int` }).from(voucherRedemptions).where(eq(voucherRedemptions.voucherId, vch1?.id ?? -1));
  if (vch1 && demoCusts[0] && (vrCnt ?? 0) === 0) {
    await db.insert(voucherRedemptions).values({ voucherId: vch1.id, customerId: demoCusts[0].id, discountApplied: '10000.00' });
  }

  await db.insert(promotionRules).values({
    companyId: company.id, code: 'DEMO-PROMO-01', name: 'Morning Croissant + Latte Bundle', ruleType: 'bundle',
    discountValue: '8000.00', minOrderAmount: '45000.00', startDate: dateDaysAgo(7), endDate: dateDaysAhead(30),
    maxMarginDropPct: '12.00', isActive: true, createdBy: actorUserId,
  }).onConflictDoNothing();

  // 11. Roastery (Fase 3)
  const rProfiles = await db.select().from(roastProfiles);
  const prfByCode = new Map(rProfiles.map((p) => [p.code, p.id]));
  const lotDefs = [
    { num: 'DEMO-LOT-01', origin: 'Aceh Gayo', variety: 'Abyssinia / Timtim', process: 'natural', initKg: '120.000', remKg: '72.000', cost: '145000.00', moisture: '11.20' },
    { num: 'DEMO-LOT-02', origin: 'Toraja Sapan', variety: 'S795', process: 'washed', initKg: '90.000', remKg: '60.000', cost: '158000.00', moisture: '10.80' },
    { num: 'DEMO-LOT-03', origin: 'Flores Bajawa', variety: 'Typica', process: 'honey', initKg: '60.000', remKg: '48.000', cost: '162000.00', moisture: '11.50' },
  ];
  for (const l of lotDefs) {
    await db.insert(greenBeanLots).values({
      companyId: company.id, lotNumber: l.num, origin: l.origin, variety: l.variety, process: l.process,
      supplierId: sup1?.id ?? null, warehouseId: whCentral?.id ?? null, initialWeightKg: l.initKg, remainingWeightKg: l.remKg,
      costPerKg: l.cost, moisturePct: l.moisture, receivedDate: dateDaysAgo(20), status: 'available',
    }).onConflictDoNothing();
  }
  const demoLots = await db.select().from(greenBeanLots).where(like(greenBeanLots.lotNumber, 'DEMO-LOT-%'));
  if (demoLots.length > 0 && rProfiles.length > 0) {
    const rbDefs = [
      { num: 'DEMO-RST-01', lot: demoLots[0], prf: prfByCode.get('PRF-ESP') ?? rProfiles[0].id, date: dateDaysAgo(5), green: 24, roasted: 20.04, fee: 420000, cup: '86.25', temp: '214.0', dur: 685 },
      { num: 'DEMO-RST-02', lot: demoLots[1] ?? demoLots[0], prf: prfByCode.get('PRF-FLT') ?? rProfiles[0].id, date: dateDaysAgo(3), green: 15, roasted: 12.9, fee: 280000, cup: '87.50', temp: '205.5', dur: 575 },
      { num: 'DEMO-RST-03', lot: demoLots[2] ?? demoLots[0], prf: prfByCode.get('PRF-SIG') ?? rProfiles[0].id, date: dateDaysAgo(1), green: 12, roasted: 10.2, fee: 240000, cup: '85.75', temp: '210.0', dur: 632 },
    ];
    for (const rb of rbDefs) {
      const lossPct = ((rb.green - rb.roasted) / rb.green) * 100;
      const yieldPct = (rb.roasted / rb.green) * 100;
      const totalCost = rb.green * Number(rb.lot.costPerKg) + rb.fee;
      const costPerKg = totalCost / rb.roasted;
      await db.insert(roastBatches).values({
        batchNumber: rb.num, companyId: company.id, outletId: outlet1.id, warehouseId: whCentral?.id ?? null,
        greenBeanLotId: rb.lot.id, profileId: rb.prf, outputIngredientId: ingEspresso?.id ?? null,
        roastDate: rb.date, greenWeightKg: rb.green.toFixed(3), roastedWeightKg: rb.roasted.toFixed(3),
        weightLossPct: lossPct.toFixed(2), roastYieldPct: yieldPct.toFixed(2), durationSec: rb.dur, dropTempC: rb.temp,
        roastingFeeCost: rb.fee.toFixed(2), totalBatchCost: totalCost.toFixed(2), costPerRoastedKg: costPerKg.toFixed(2),
        cuppingScore: rb.cup, qcStatus: 'passed', notes: 'Notes cokelat hitam, karamel, clean finish.', roastedBy: actorUserId,
      }).onConflictDoNothing();
    }
  }

  // 12. BI Budgets, Financial Control Alerts & Forecasts (Fase 3–4)
  await db.insert(outletBudgets).values({
    companyId: company.id, outletId: outlet1.id, periodCode: ym,
    salesTarget: '95000000.00', cogsBudgetPct: '30.00', laborBudgetPct: '22.00', opexBudget: '24000000.00',
    notes: 'Target bulanan outlet pusat [DEMO]', updatedBy: actorUserId,
  }).onConflictDoNothing();
  if (outlet2) {
    await db.insert(outletBudgets).values({
      companyId: company.id, outletId: outlet2.id, periodCode: ym,
      salesTarget: '75000000.00', cogsBudgetPct: '31.00', laborBudgetPct: '21.00', opexBudget: '20000000.00',
      notes: 'Target bulanan outlet Kemang [DEMO]', updatedBy: actorUserId,
    }).onConflictDoNothing();
  }

  const [{ faCnt }] = await db.select({ faCnt: sql<number>`count(*)::int` }).from(financialAlerts).where(like(financialAlerts.message, '[DEMO]%'));
  if ((faCnt ?? 0) === 0) {
    await db.insert(financialAlerts).values([
      {
        companyId: company.id, outletId: outlet1.id, periodCode: ym, metricCode: 'waste_pct', severity: 'warning',
        actualValue: '2.85', thresholdValue: '2.00',
        message: '[DEMO] Rasio waste outlet pusat mencapai 2.85% (melebihi ambang 2.00%).', status: 'open',
      },
      {
        companyId: company.id, outletId: outlet2?.id ?? outlet1.id, periodCode: ym, metricCode: 'cogs_pct', severity: 'info',
        actualValue: '30.40', thresholdValue: '32.00',
        message: '[DEMO] COGS Kemang terkendali di bawah target 32%.', status: 'acknowledged',
      },
    ]);
  }

  const [{ ffCnt }] = await db.select({ ffCnt: sql<number>`count(*)::int` }).from(financialForecasts).where(like(financialForecasts.assumptionNote, '[DEMO]%'));
  if ((ffCnt ?? 0) === 0) {
    await db.insert(financialForecasts).values({
      companyId: company.id, outletId: outlet1.id, periodCode: nextYm(),
      projectedRevenue: '108000000.00', projectedCogs: '31860000.00', projectedLabor: '23200000.00',
      projectedOpex: '24500000.00', projectedNetCashFlow: '28440000.00',
      assumptionNote: '[DEMO] Asumsi pertumbuhan musiman +12% dibanding bulan berjalan.', createdBy: actorUserId,
    });
  }

  // 13. Channels, Training, Franchise, Automation Logs, Forecasts & Equipment (Fase 4–5)
  const channelsList = await db.select().from(salesChannels);
  for (const ch of channelsList.filter((c) => c.channelType === 'delivery')) {
    const markup = 1 + Number(ch.markupPct || 20) / 100;
    for (const prod of allProducts.slice(0, 6)) {
      await db.insert(channelProductMappings).values({
        channelId: ch.id, productId: prod.id, externalSku: `${ch.code}-${prod.sku}`,
        channelPrice: (Math.ceil((Number(prod.sellingPrice) * markup) / 1000) * 1000).toFixed(2),
        isListed: true,
      }).onConflictDoNothing();
    }
  }

  const trnPrograms = await db.select().from(trainingPrograms);
  const [{ teCnt }] = await db.select({ teCnt: sql<number>`count(*)::int` }).from(trainingEnrollments).where(like(trainingEnrollments.certificateNo, 'DEMO-CERT-%'));
  if ((teCnt ?? 0) === 0 && trnPrograms.length > 0 && demoEmps.length > 0) {
    await db.insert(trainingEnrollments).values(
      demoEmps.slice(0, 4).map((emp, idx) => ({
        programId: trnPrograms[idx % trnPrograms.length].id,
        employeeId: emp.id,
        status: idx < 3 ? 'passed' : 'in_progress',
        score: idx < 3 ? 88 + idx * 3 : null,
        completedDate: idx < 3 ? dateDaysAgo(10 - idx) : null,
        certificateNo: idx < 3 ? `DEMO-CERT-${202600 + idx}` : null,
        expiresDate: idx < 3 ? dateDaysAhead(350) : null,
        notes: 'Program kompetensi barista & operasional [DEMO]',
      }))
    );
  }

  let [frn1] = await db.select().from(franchisePartners).where(eq(franchisePartners.partnerCode, 'DEMO-FRN-01'));
  if (!frn1) {
    [frn1] = await db.insert(franchisePartners).values({
      companyId: company.id, partnerCode: 'DEMO-FRN-01', partnerName: 'PT Kopi Mitra BSD',
      outletId: outlet2?.id ?? null, contactPhone: '0811-9000-4455', contactEmail: 'finance@kopimitrabsd.id',
      agreementRef: 'AGR-KN-2025-008', initialFee: '150000000.00', royaltyPct: '5.00', marketingFeePct: '2.00',
      status: 'active', startDate: '2025-06-01', endDate: '2030-05-31', notes: 'Mitra franchise area Tangerang Selatan',
    }).returning();
    await db.insert(franchiseRoyalties).values({
      partnerId: frn1.id, periodCode: ym, grossSalesBase: '62000000.00',
      royaltyAmount: '3100000.00', marketingFeeAmount: '1240000.00', totalDue: '4340000.00', status: 'invoiced',
    });
  }

  const autoRules = await db.select().from(automationRules);
  const [{ alCnt }] = await db.select({ alCnt: sql<number>`count(*)::int` }).from(automationLogs).where(like(automationLogs.summary, '[DEMO]%'));
  if ((alCnt ?? 0) === 0 && autoRules.length > 0) {
    await db.insert(automationLogs).values(
      autoRules.slice(0, 3).map((r, i) => ({
        ruleId: r.id, status: 'success',
        summary: i === 0 ? '[DEMO] 1 bahan baku (Sirup Vanilla) terdeteksi di bawah batas minimum.' : i === 1 ? '[DEMO] Waste harian dalam ambang normal.' : '[DEMO] 1 alert finansial terbuka (waste_pct).',
        itemsFlagged: i === 1 ? 0 : 1, executedBy: actorUserId, executedAt: tsDaysAgo(0, 7 + i),
      }))
    );
  }

  const [{ dfCnt }] = await db.select({ dfCnt: sql<number>`count(*)::int` }).from(demandForecasts).where(like(demandForecasts.note, '[DEMO]%'));
  if ((dfCnt ?? 0) === 0) {
    for (const prod of allProducts.slice(0, 5)) {
      const avg = 85 + (prod.id * 17) % 120;
      await db.insert(demandForecasts).values({
        companyId: company.id, outletId: outlet1.id, productId: prod.id, periodCode: nextYm(),
        method: 'moving_average', historicalAvgQty: avg.toFixed(2), forecastQty: Math.round(avg * 1.12).toFixed(2),
        note: '[DEMO] Proyeksi permintaan bulan depan (+12% musiman).', createdBy: actorUserId,
      });
    }
  }

  const eqDefs = [
    { code: 'DEMO-EQ-01', name: 'La Marzocco Linea PB 2-Group', cat: 'espresso_machine', status: 'operational', last: dateDaysAgo(30), next: dateDaysAhead(60) },
    { code: 'DEMO-EQ-02', name: 'Mahlkönig E65S GbW Grinder', cat: 'grinder', status: 'maintenance_due', last: dateDaysAgo(85), next: dateDaysAhead(5) },
    { code: 'DEMO-EQ-03', name: 'Undercounter Chiller GEA 3-Door', cat: 'refrigeration', status: 'operational', last: dateDaysAgo(20), next: dateDaysAhead(70) },
  ];
  for (const eqd of eqDefs) {
    await db.insert(equipmentItems).values({
      companyId: company.id, outletId: outlet1.id, code: eqd.code, name: eqd.name,
      category: eqd.cat, status: eqd.status, lastServiceDate: eqd.last, nextServiceDate: eqd.next,
      notes: 'Aset operasional outlet pusat [DEMO]',
    }).onConflictDoNothing();
  }
  const eqRows = await db.select().from(equipmentItems).where(like(equipmentItems.code, 'DEMO-EQ-%'));
  const eqGrinder = eqRows.find((e) => e.code === 'DEMO-EQ-02') ?? eqRows[0];
  const eqEspresso = eqRows.find((e) => e.code === 'DEMO-EQ-01') ?? eqRows[0];
  if (eqGrinder) {
    await db.insert(maintenanceTickets).values({
      equipmentId: eqGrinder.id, ticketNumber: 'DEMO-MNT-001', title: 'Kalibrasi timbangan & ganti burr 65mm',
      severity: 'high', status: 'open', estimatedCost: '650000.00', reportedBy: actorUserId,
    }).onConflictDoNothing();
  }
  if (eqEspresso) {
    await db.insert(maintenanceTickets).values({
      equipmentId: eqEspresso.id, ticketNumber: 'DEMO-MNT-002', title: 'Ganti group gasket & shower screen rutin',
      severity: 'low', status: 'completed', estimatedCost: '320000.00', reportedBy: actorUserId,
    }).onConflictDoNothing();
  }

  await logAudit({
    userId: actorUserId,
    userEmail: actorEmail,
    action: 'seed_demo_data',
    entity: 'system',
    entityId: 'demo',
    reason: 'Muat data demo penuh untuk seluruh modul aplikasi.',
    ipAddress,
  });

  return getDemoStatus();
}

export async function clearDemoData(actorUserId: number, actorEmail: string, ipAddress?: string): Promise<DemoStatus> {
  // Delete strictly DEMO-tagged records in reverse foreign key order
  const demoOrders = await db.select({ id: orders.id }).from(orders).where(like(orders.orderNumber, 'DEMO-ORD-%'));
  const demoOrderIds = demoOrders.map((o) => o.id);
  if (demoOrderIds.length > 0) {
    await db.delete(orderPayments).where(inArray(orderPayments.orderId, demoOrderIds));
    await db.delete(orderItems).where(inArray(orderItems.orderId, demoOrderIds));
    await db.delete(orders).where(inArray(orders.id, demoOrderIds));
  }

  await db.delete(cashMovements).where(like(cashMovements.reason, '%[DEMO]%'));
  await db.delete(cashierShifts).where(like(cashierShifts.shiftNumber, 'DEMO-SHF-%'));
  await db.delete(dailyClosings).where(like(dailyClosings.notes, '[DEMO]%'));

  await db.delete(maintenanceTickets).where(like(maintenanceTickets.ticketNumber, 'DEMO-MNT-%'));
  await db.delete(equipmentItems).where(like(equipmentItems.code, 'DEMO-EQ-%'));
  await db.delete(demandForecasts).where(like(demandForecasts.note, '[DEMO]%'));
  await db.delete(automationLogs).where(like(automationLogs.summary, '[DEMO]%'));

  const demoFrn = await db.select({ id: franchisePartners.id }).from(franchisePartners).where(like(franchisePartners.partnerCode, 'DEMO-FRN-%'));
  if (demoFrn.length > 0) {
    await db.delete(franchiseRoyalties).where(inArray(franchiseRoyalties.partnerId, demoFrn.map((f) => f.id)));
    await db.delete(franchisePartners).where(inArray(franchisePartners.id, demoFrn.map((f) => f.id)));
  }

  await db.delete(trainingEnrollments).where(like(trainingEnrollments.certificateNo, 'DEMO-CERT-%'));
  const demoEmps = await db.select({ id: employees.id }).from(employees).where(like(employees.employeeCode, 'DEMO-EMP-%'));
  const demoEmpIds = demoEmps.map((e) => e.id);
  if (demoEmpIds.length > 0) {
    await db.delete(trainingEnrollments).where(inArray(trainingEnrollments.employeeId, demoEmpIds));
    await db.delete(salaryChangeHistory).where(inArray(salaryChangeHistory.employeeId, demoEmpIds));
    await db.delete(payrollLines).where(inArray(payrollLines.employeeId, demoEmpIds));
    await db.delete(employeeCompensations).where(inArray(employeeCompensations.employeeId, demoEmpIds));
    await db.delete(leaveRequests).where(inArray(leaveRequests.employeeId, demoEmpIds));
    await db.delete(attendanceRecords).where(inArray(attendanceRecords.employeeId, demoEmpIds));
    await db.delete(employeeShifts).where(inArray(employeeShifts.employeeId, demoEmpIds));
  }
  await db.delete(serviceChargePools).where(like(serviceChargePools.notes, '[DEMO]%'));
  await db.delete(payrollRuns).where(like(payrollRuns.runNumber, 'DEMO-PAY-%'));

  // Loyalty & CRM
  const demoVchs = await db.select({ id: vouchers.id }).from(vouchers).where(like(vouchers.code, 'DEMO-VCH-%'));
  if (demoVchs.length > 0) {
    await db.delete(voucherRedemptions).where(inArray(voucherRedemptions.voucherId, demoVchs.map((v) => v.id)));
    await db.delete(vouchers).where(inArray(vouchers.id, demoVchs.map((v) => v.id)));
  }
  await db.delete(marketingCampaigns).where(like(marketingCampaigns.code, 'DEMO-CMP-%'));
  await db.delete(promotionRules).where(like(promotionRules.code, 'DEMO-PROMO-%'));
  await db.delete(customerFeedback).where(like(customerFeedback.message, '[DEMO]%'));
  const demoCusts = await db.select({ id: customers.id }).from(customers).where(like(customers.customerCode, 'DEMO-CUS-%'));
  if (demoCusts.length > 0) {
    await db.delete(loyaltyLedger).where(inArray(loyaltyLedger.customerId, demoCusts.map((c) => c.id)));
    await db.delete(customers).where(inArray(customers.id, demoCusts.map((c) => c.id)));
  }

  // Roastery
  await db.delete(roastBatches).where(like(roastBatches.batchNumber, 'DEMO-RST-%'));
  await db.delete(greenBeanLots).where(like(greenBeanLots.lotNumber, 'DEMO-LOT-%'));

  // Financial Control & Accounting
  await db.delete(financialForecasts).where(like(financialForecasts.assumptionNote, '[DEMO]%'));
  await db.delete(financialAlerts).where(like(financialAlerts.message, '[DEMO]%'));
  await db.delete(outletBudgets).where(like(outletBudgets.notes, '%[DEMO]%'));
  await db.delete(closingChecklists).where(like(closingChecklists.stepCode, 'DEMO-CLS-%'));
  await db.delete(bankTransfers).where(like(bankTransfers.transferNumber, 'DEMO-BTRF-%'));
  await db.delete(expenseTransactions).where(like(expenseTransactions.expenseNumber, 'DEMO-EXP-%'));

  const demoAr = await db.select({ id: arInvoices.id }).from(arInvoices).where(like(arInvoices.invoiceNumber, 'DEMO-AR-%'));
  if (demoAr.length > 0) {
    await db.delete(arReceipts).where(inArray(arReceipts.arInvoiceId, demoAr.map((a) => a.id)));
    await db.delete(arInvoices).where(inArray(arInvoices.id, demoAr.map((a) => a.id)));
  }
  await db.delete(apPayments).where(like(apPayments.paymentNumber, 'DEMO-AP-%'));
  await db.delete(bankTransactions).where(like(bankTransactions.description, '[DEMO]%'));
  const demoJrn = await db.select({ id: journalEntries.id }).from(journalEntries).where(like(journalEntries.journalNumber, 'DEMO-JRN-%'));
  if (demoJrn.length > 0) {
    await db.delete(journalLines).where(inArray(journalLines.journalId, demoJrn.map((j) => j.id)));
    await db.delete(journalEntries).where(inArray(journalEntries.id, demoJrn.map((j) => j.id)));
  }

  // Approvals, Tasks, Notifications, Checklists
  await db.delete(checklistExecutions).where(eq(checklistExecutions.issueNotes, '[DEMO]'));
  await db.delete(notifications).where(like(notifications.title, '[DEMO]%'));
  await db.delete(tasks).where(like(tasks.title, '[DEMO]%'));
  await db.delete(approvalRequests).where(like(approvalRequests.refNumber, 'DEMO-%'));

  // Production & QC
  await db.delete(nonConformances).where(like(nonConformances.ncNumber, 'DEMO-NC-%'));
  await db.delete(qualityInspections).where(like(qualityInspections.inspectionNumber, 'DEMO-QC-%'));
  await db.delete(productionOrders).where(like(productionOrders.prodNumber, 'DEMO-PRD-%'));
  const demoBoms = await db.select({ id: productionBoms.id }).from(productionBoms).where(like(productionBoms.code, 'DEMO-BOM-%'));
  if (demoBoms.length > 0) {
    await db.delete(productionBomItems).where(inArray(productionBomItems.bomId, demoBoms.map((b) => b.id)));
    await db.delete(productionBoms).where(inArray(productionBoms.id, demoBoms.map((b) => b.id)));
  }

  // Inventory, Waste, Counts, Transfers, Procurement
  await db.delete(wasteRecords).where(like(wasteRecords.notes, '[DEMO]%'));
  const demoCounts = await db.select({ id: stockCounts.id }).from(stockCounts).where(like(stockCounts.countNumber, 'DEMO-OPN-%'));
  if (demoCounts.length > 0) {
    await db.delete(stockCountItems).where(inArray(stockCountItems.stockCountId, demoCounts.map((c) => c.id)));
    await db.delete(stockCounts).where(inArray(stockCounts.id, demoCounts.map((c) => c.id)));
  }
  const demoTrf = await db.select({ id: stockTransfers.id }).from(stockTransfers).where(like(stockTransfers.transferNumber, 'DEMO-TRF-%'));
  if (demoTrf.length > 0) {
    await db.delete(stockTransferItems).where(inArray(stockTransferItems.transferId, demoTrf.map((t) => t.id)));
    await db.delete(stockTransfers).where(inArray(stockTransfers.id, demoTrf.map((t) => t.id)));
  }

  await db.delete(supplierInvoices).where(like(supplierInvoices.invoiceNumber, 'DEMO-INV-%'));
  const demoGr = await db.select({ id: goodsReceipts.id }).from(goodsReceipts).where(like(goodsReceipts.grNumber, 'DEMO-GR-%'));
  if (demoGr.length > 0) {
    await db.delete(goodsReceiptItems).where(inArray(goodsReceiptItems.grId, demoGr.map((g) => g.id)));
    await db.delete(goodsReceipts).where(inArray(goodsReceipts.id, demoGr.map((g) => g.id)));
  }
  const demoPo = await db.select({ id: purchaseOrders.id }).from(purchaseOrders).where(like(purchaseOrders.poNumber, 'DEMO-PO-%'));
  if (demoPo.length > 0) {
    await db.delete(purchaseOrderItems).where(inArray(purchaseOrderItems.poId, demoPo.map((p) => p.id)));
    await db.delete(purchaseOrders).where(inArray(purchaseOrders.id, demoPo.map((p) => p.id)));
  }
  const demoPr = await db.select({ id: purchaseRequisitions.id }).from(purchaseRequisitions).where(like(purchaseRequisitions.prNumber, 'DEMO-PR-%'));
  if (demoPr.length > 0) {
    await db.delete(purchaseRequisitionItems).where(inArray(purchaseRequisitionItems.prId, demoPr.map((p) => p.id)));
    await db.delete(purchaseRequisitions).where(inArray(purchaseRequisitions.id, demoPr.map((p) => p.id)));
  }
  await db.delete(inventoryBatches).where(like(inventoryBatches.batchNumber, 'DEMO-BTC-%'));

  const demoSups = await db.select({ id: suppliers.id }).from(suppliers).where(like(suppliers.code, 'DEMO-SUP-%'));
  if (demoSups.length > 0) {
    const supIds = demoSups.map((s) => s.id);
    await db.delete(supplierEvaluations).where(inArray(supplierEvaluations.supplierId, supIds));
    await db.delete(supplierItems).where(inArray(supplierItems.supplierId, supIds));
    await db.delete(suppliers).where(inArray(suppliers.id, supIds));
  }

  // Employees
  if (demoEmpIds.length > 0) {
    await db.delete(employees).where(inArray(employees.id, demoEmpIds));
  }

  // Demo Products & Channel mappings
  const demoProds = await db.select({ id: products.id }).from(products).where(like(products.sku, 'DEMO-%'));
  if (demoProds.length > 0) {
    const pIds = demoProds.map((p) => p.id);
    await db.delete(channelProductMappings).where(inArray(channelProductMappings.productId, pIds));
    await db.delete(productCostSnapshots).where(inArray(productCostSnapshots.productId, pIds));
    const demoRecs = await db.select({ id: recipes.id }).from(recipes).where(inArray(recipes.productId, pIds));
    if (demoRecs.length > 0) {
      await db.delete(recipes).where(inArray(recipes.id, demoRecs.map((r) => r.id)));
    }
    await db.delete(products).where(inArray(products.id, pIds));
  }

  // Remaining channel mappings for demo
  await db.delete(channelProductMappings).where(
    or(
      like(channelProductMappings.externalSku, 'GOFOOD-%'),
      like(channelProductMappings.externalSku, 'GRABFOOD-%'),
      like(channelProductMappings.externalSku, 'SHOPEEFOOD-%')
    )
  );

  // Demo Ingredients & Ledger
  await db.delete(stockLedger).where(like(stockLedger.idempotencyKey, 'demo-led-%'));
  const demoIngs = await db.select({ id: ingredients.id }).from(ingredients).where(like(ingredients.code, 'DEMO-ING-%'));
  if (demoIngs.length > 0) {
    const iIds = demoIngs.map((i) => i.id);
    await db.delete(inventoryBalances).where(inArray(inventoryBalances.ingredientId, iIds));
    await db.delete(warehouseStockBalances).where(inArray(warehouseStockBalances.ingredientId, iIds));
    await db.delete(ingredients).where(inArray(ingredients.id, iIds));
  }

  // Demo Warehouse, Cost Center & Second Outlet
  const [wh2] = await db.select().from(warehouses).where(eq(warehouses.code, 'WH-DEMO-02'));
  if (wh2) {
    await db.delete(warehouseStockBalances).where(eq(warehouseStockBalances.warehouseId, wh2.id));
    await db.delete(warehouses).where(eq(warehouses.id, wh2.id));
  }
  await db.delete(costCenters).where(eq(costCenters.code, 'CC-DEMO-OUT2'));
  const [out2] = await db.select().from(outlets).where(eq(outlets.code, 'OUT-DEMO-02'));
  if (out2) {
    await db.delete(inventoryBalances).where(eq(inventoryBalances.outletId, out2.id));
    await db.delete(outlets).where(and(eq(outlets.id, out2.id), eq(outlets.code, 'OUT-DEMO-02')));
  }

  await logAudit({
    userId: actorUserId,
    userEmail: actorEmail,
    action: 'clear_demo_data',
    entity: 'system',
    entityId: 'demo',
    reason: 'Hapus seluruh data demo yang diawali DEMO-.',
    ipAddress,
  });

  return getDemoStatus();
}
