import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ============================================================
// 1. ORGANIZATION & IDENTITY (P01, P06, M02)
// ============================================================

export const companies = pgTable('companies', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  legalName: text('legal_name'),
  currency: text('currency').notNull().default('IDR'),
  timezone: text('timezone').notNull().default('Asia/Jakarta'),
  npwp: text('npwp'),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  taxIncluded: boolean('tax_included').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessUnits = pgTable('business_units', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  level: integer('level').notNull().default(1), // 100=Super Admin, 90=Owner, ..., 10=Barista
  isSystem: boolean('is_system').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const permissions = pgTable('permissions', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  module: text('module').notNull(),
  name: text('name').notNull(),
  description: text('description'),
});

export const rolePermissions = pgTable(
  'role_permissions',
  {
    id: serial('id').primaryKey(),
    roleId: integer('role_id')
      .references(() => roles.id, { onDelete: 'cascade' })
      .notNull(),
    permissionId: integer('permission_id')
      .references(() => permissions.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (t) => [uniqueIndex('role_permissions_pair_idx').on(t.roleId, t.permissionId)]
);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  employeeCode: text('employee_code'),
  phone: text('phone'),
  roleId: integer('role_id')
    .references(() => roles.id)
    .notNull(),
  approvalPinHash: text('approval_pin_hash'), // scrypt hash for void/refund/discount PIN
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at'),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const outlets = pgTable('outlets', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  businessUnitId: integer('business_unit_id').references(() => businessUnits.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  address: text('address'),
  city: text('city'),
  phone: text('phone'),
  email: text('email'),
  openingHours: text('opening_hours').default('07:00 - 22:00'),
  timezone: text('timezone').notNull().default('Asia/Jakarta'),
  taxRatePercent: numeric('tax_rate_percent', { precision: 5, scale: 2 })
    .notNull()
    .default('10.00'), // [ASUMSI] PB1 10% - configurable
  serviceChargePercent: numeric('service_charge_percent', { precision: 5, scale: 2 })
    .notNull()
    .default('0.00'),
  openingCashDefault: numeric('opening_cash_default', { precision: 14, scale: 2 })
    .notNull()
    .default('500000.00'),
  receiptHeader: text('receipt_header'),
  receiptFooter: text('receipt_footer').default('Terima kasih atas kunjungan Anda!'),
  maxCashierDiscountPct: numeric('max_cashier_discount_pct', { precision: 5, scale: 2 })
    .notNull()
    .default('10.00'),
  managerUserId: integer('manager_user_id').references(() => users.id),
  status: text('status').notNull().default('active'), // active | inactive | maintenance
  deletedAt: timestamp('deleted_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userOutlets = pgTable(
  'user_outlets',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    outletId: integer('outlet_id')
      .references(() => outlets.id, { onDelete: 'cascade' })
      .notNull(),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('user_outlets_pair_idx').on(t.userId, t.outletId)]
);

export const loginHistory = pgTable(
  'login_history',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id),
    email: text('email').notNull(),
    action: text('action').notNull(), // login | logout | denied
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('login_history_user_idx').on(t.userId, t.createdAt)]
);

// ============================================================
// 2. MASTER DATA & CATALOG (P06, M05)
// ============================================================

export const unitsOfMeasure = pgTable('units_of_measure', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  dimension: text('dimension').notNull(), // weight | volume | count
  baseCode: text('base_code').notNull(),
  conversionToBase: numeric('conversion_to_base', { precision: 14, scale: 6 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productCategories = pgTable('product_categories', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  deletedAt: timestamp('deleted_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const ingredientCategories = pgTable('ingredient_categories', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const ingredients = pgTable('ingredients', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  categoryId: integer('category_id')
    .references(() => ingredientCategories.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  baseUomId: integer('base_uom_id')
    .references(() => unitsOfMeasure.id)
    .notNull(),
  purchaseUomId: integer('purchase_uom_id')
    .references(() => unitsOfMeasure.id)
    .notNull(),
  conversionFactor: numeric('conversion_factor', { precision: 14, scale: 4 })
    .notNull()
    .default('1.0000'),
  minimumStock: numeric('minimum_stock', { precision: 14, scale: 4 })
    .notNull()
    .default('0.0000'),
  standardCost: numeric('standard_cost', { precision: 14, scale: 4 }), // nullable: honest incomplete costing
  barcode: text('barcode'),
  maxStock: numeric('max_stock', { precision: 14, scale: 4 }),
  reorderPoint: numeric('reorder_point', { precision: 14, scale: 4 }),
  safetyStock: numeric('safety_stock', { precision: 14, scale: 4 }),
  valuationMethod: text('valuation_method').notNull().default('weighted_avg'),
  trackBatch: boolean('track_batch').notNull().default(false),
  trackExpiry: boolean('track_expiry').notNull().default(false),
  defaultSupplierId: integer('default_supplier_id'),
  supplierRef: text('supplier_ref'),
  isActive: boolean('is_active').notNull().default(true),
  deletedAt: timestamp('deleted_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const ingredientCostHistory = pgTable(
  'ingredient_cost_history',
  {
    id: serial('id').primaryKey(),
    ingredientId: integer('ingredient_id')
      .references(() => ingredients.id)
      .notNull(),
    previousCost: numeric('previous_cost', { precision: 14, scale: 4 }),
    newCost: numeric('new_cost', { precision: 14, scale: 4 }).notNull(),
    reason: text('reason'),
    changedBy: integer('changed_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('ing_cost_hist_idx').on(t.ingredientId, t.createdAt)]
);

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  categoryId: integer('category_id')
    .references(() => productCategories.id)
    .notNull(),
  sku: text('sku').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  productType: text('product_type').notNull().default('beverage'), // beverage | food | pastry | snack | beans | merchandise
  sellingPrice: numeric('selling_price', { precision: 14, scale: 2 }).notNull(),
  isTaxable: boolean('is_taxable').notNull().default(true),
  taxRateOverride: numeric('tax_rate_override', { precision: 5, scale: 2 }),
  isAvailable: boolean('is_available').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('active'), // active | inactive
  deletedAt: timestamp('deleted_at'),
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const productPrices = pgTable(
  'product_prices',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id)
      .notNull(),
    outletId: integer('outlet_id').references(() => outlets.id),
    previousPrice: numeric('previous_price', { precision: 14, scale: 2 }),
    newPrice: numeric('new_price', { precision: 14, scale: 2 }).notNull(),
    reason: text('reason'),
    changedBy: integer('changed_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('prod_prices_idx').on(t.productId, t.createdAt)]
);

export const productOutlets = pgTable(
  'product_outlets',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    outletId: integer('outlet_id')
      .references(() => outlets.id, { onDelete: 'cascade' })
      .notNull(),
    isAvailable: boolean('is_available').notNull().default(true),
    priceOverride: numeric('price_override', { precision: 14, scale: 2 }),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('product_outlets_pair_idx').on(t.productId, t.outletId)]
);

export const modifierGroups = pgTable('modifier_groups', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  minSelection: integer('min_selection').notNull().default(0),
  maxSelection: integer('max_selection').notNull().default(1),
  isRequired: boolean('is_required').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const modifierOptions = pgTable('modifier_options', {
  id: serial('id').primaryKey(),
  groupId: integer('group_id')
    .references(() => modifierGroups.id, { onDelete: 'cascade' })
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  additionalPrice: numeric('additional_price', { precision: 14, scale: 2 })
    .notNull()
    .default('0.00'),
  ingredientId: integer('ingredient_id').references(() => ingredients.id),
  ingredientQty: numeric('ingredient_qty', { precision: 14, scale: 4 }),
  ingredientUomId: integer('ingredient_uom_id').references(() => unitsOfMeasure.id),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productModifierGroups = pgTable(
  'product_modifier_groups',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    modifierGroupId: integer('modifier_group_id')
      .references(() => modifierGroups.id, { onDelete: 'cascade' })
      .notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [uniqueIndex('prod_mod_group_pair_idx').on(t.productId, t.modifierGroupId)]
);

export const paymentMethods = pgTable('payment_methods', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  isCash: boolean('is_cash').notNull().default(false),
  requiresOnlineConfirm: boolean('requires_online_confirm').notNull().default(false),
  mdrPercent: numeric('mdr_percent', { precision: 5, scale: 2 }).notNull().default('0.00'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const taxConfigs = pgTable('tax_configs', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  ratePercent: numeric('rate_percent', { precision: 5, scale: 2 }).notNull(),
  isInclusive: boolean('is_inclusive').notNull().default(false),
  isDefault: boolean('is_default').notNull().default(false),
  validationNote: text('validation_note'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const discountConfigs = pgTable('discount_configs', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  type: text('type').notNull(), // percent | fixed
  value: numeric('value', { precision: 14, scale: 2 }).notNull(),
  maxAmount: numeric('max_amount', { precision: 14, scale: 2 }),
  requiresApproval: boolean('requires_approval').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// 3. RECIPE & COSTING (M06, M07)
// ============================================================

export const recipes = pgTable('recipes', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id)
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull()
    .unique(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  activeVersionId: integer('active_version_id'),
  status: text('status').notNull().default('active'), // active | draft | inactive
  createdBy: integer('created_by'),
  updatedBy: integer('updated_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const recipeVersions = pgTable(
  'recipe_versions',
  {
    id: serial('id').primaryKey(),
    recipeId: integer('recipe_id')
      .references(() => recipes.id, { onDelete: 'cascade' })
      .notNull(),
    versionNumber: integer('version_number').notNull(),
    effectiveDate: text('effective_date').notNull(),
    yieldQty: numeric('yield_qty', { precision: 12, scale: 4 }).notNull().default('1.0000'),
    standardPortion: text('standard_portion').default('1 cup'),
    prepTimeSeconds: integer('prep_time_seconds').default(90),
    instructions: text('instructions'),
    status: text('status').notNull().default('active'), // draft | active | archived
    estimatedCost: numeric('estimated_cost', { precision: 14, scale: 2 }),
    isCostComplete: boolean('is_cost_complete').notNull().default(false),
    createdBy: integer('created_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('recipe_versions_num_idx').on(t.recipeId, t.versionNumber)]
);

export const recipeIngredients = pgTable('recipe_ingredients', {
  id: serial('id').primaryKey(),
  recipeVersionId: integer('recipe_version_id')
    .references(() => recipeVersions.id, { onDelete: 'cascade' })
    .notNull(),
  ingredientId: integer('ingredient_id')
    .references(() => ingredients.id)
    .notNull(),
  quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
  uomId: integer('uom_id')
    .references(() => unitsOfMeasure.id)
    .notNull(),
  baseQuantity: numeric('base_quantity', { precision: 14, scale: 4 }).notNull(),
  notes: text('notes'),
});

export const productCostSnapshots = pgTable(
  'product_cost_snapshots',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id)
      .notNull(),
    recipeVersionId: integer('recipe_version_id').references(() => recipeVersions.id),
    sellingPrice: numeric('selling_price', { precision: 14, scale: 2 }).notNull(),
    recipeCost: numeric('recipe_cost', { precision: 14, scale: 2 }),
    grossProfit: numeric('gross_profit', { precision: 14, scale: 2 }),
    grossMarginPct: numeric('gross_margin_pct', { precision: 7, scale: 2 }),
    foodCostPct: numeric('food_cost_pct', { precision: 7, scale: 2 }),
    isCostComplete: boolean('is_cost_complete').notNull().default(false),
    computedBy: integer('computed_by').references(() => users.id),
    computedAt: timestamp('computed_at').defaultNow().notNull(),
  },
  (t) => [index('prod_cost_snap_idx').on(t.productId, t.computedAt)]
);

// ============================================================
// 4. POS, ORDERS, PAYMENTS & SHIFTS (M03, M04)
// ============================================================

export const cashierShifts = pgTable(
  'cashier_shifts',
  {
    id: serial('id').primaryKey(),
    shiftNumber: text('shift_number').notNull().unique(),
    outletId: integer('outlet_id')
      .references(() => outlets.id)
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    status: text('status').notNull().default('open'), // open | closed
    openedAt: timestamp('opened_at').defaultNow().notNull(),
    closedAt: timestamp('closed_at'),
    openingCash: numeric('opening_cash', { precision: 14, scale: 2 }).notNull(),
    cashSales: numeric('cash_sales', { precision: 14, scale: 2 }).notNull().default('0.00'),
    nonCashSales: numeric('non_cash_sales', { precision: 14, scale: 2 }).notNull().default('0.00'),
    cashIn: numeric('cash_in', { precision: 14, scale: 2 }).notNull().default('0.00'),
    cashOut: numeric('cash_out', { precision: 14, scale: 2 }).notNull().default('0.00'),
    refundCash: numeric('refund_cash', { precision: 14, scale: 2 }).notNull().default('0.00'),
    expectedCash: numeric('expected_cash', { precision: 14, scale: 2 }).notNull().default('0.00'),
    actualCash: numeric('actual_cash', { precision: 14, scale: 2 }),
    cashVariance: numeric('cash_variance', { precision: 14, scale: 2 }),
    varianceNote: text('variance_note'),
    closedBy: integer('closed_by').references(() => users.id),
    reviewedBy: integer('reviewed_by').references(() => users.id),
    reviewedAt: timestamp('reviewed_at'),
  },
  (t) => [index('shifts_outlet_status_idx').on(t.outletId, t.status, t.openedAt)]
);

export const cashMovements = pgTable(
  'cash_movements',
  {
    id: serial('id').primaryKey(),
    outletId: integer('outlet_id')
      .references(() => outlets.id)
      .notNull(),
    shiftId: integer('shift_id').references(() => cashierShifts.id),
    type: text('type').notNull(), // cash_in | cash_out
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    category: text('category').notNull(), // modal_tambahan | kas_kecil | setor_bank | refund | lainnya
    reason: text('reason').notNull(),
    recordedBy: integer('recorded_by')
      .references(() => users.id)
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('cash_mov_outlet_idx').on(t.outletId, t.createdAt)]
);

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    clientUuid: text('client_uuid').notNull().unique(), // Offline POS idempotency UUID
    orderNumber: text('order_number').notNull().unique(),
    outletId: integer('outlet_id')
      .references(() => outlets.id)
      .notNull(),
    shiftId: integer('shift_id').references(() => cashierShifts.id),
    cashierUserId: integer('cashier_user_id')
      .references(() => users.id)
      .notNull(),
    channel: text('channel').notNull().default('pos'),
    customerName: text('customer_name'),
    notes: text('notes'),
    orderStatus: text('order_status').notNull().default('paid'), // draft | pending_payment | paid | cancelled | refunded
    paymentStatus: text('payment_status').notNull().default('paid'), // unpaid | pending | paid | refunded
    subtotal: numeric('subtotal', { precision: 14, scale: 2 }).notNull(),
    discountAmount: numeric('discount_amount', { precision: 14, scale: 2 })
      .notNull()
      .default('0.00'),
    discountCode: text('discount_code'),
    discountReason: text('discount_reason'),
    discountApprovedBy: integer('discount_approved_by').references(() => users.id),
    taxRatePercent: numeric('tax_rate_percent', { precision: 5, scale: 2 })
      .notNull()
      .default('0.00'),
    taxAmount: numeric('tax_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
    grandTotal: numeric('grand_total', { precision: 14, scale: 2 }).notNull(),
    totalRecipeCost: numeric('total_recipe_cost', { precision: 14, scale: 2 }),
    isCostComplete: boolean('is_cost_complete').notNull().default(false),
    isOfflineOrigin: boolean('is_offline_origin').notNull().default(false),
    clientCreatedAt: timestamp('client_created_at'),
    syncStatus: text('sync_status').notNull().default('synced'), // synced | conflict
    conflictNote: text('conflict_note'),
    voidReason: text('void_reason'),
    voidedBy: integer('voided_by').references(() => users.id),
    voidedAt: timestamp('voided_at'),
    refundReason: text('refund_reason'),
    refundedBy: integer('refunded_by').references(() => users.id),
    refundedAt: timestamp('refunded_at'),
    paidAt: timestamp('paid_at'),
    businessDate: text('business_date').notNull(), // YYYY-MM-DD in outlet timezone
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('orders_outlet_date_idx').on(t.outletId, t.businessDate, t.orderStatus),
    index('orders_shift_idx').on(t.shiftId),
  ]
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id)
      .notNull(),
    productSkuSnapshot: text('product_sku_snapshot').notNull(),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    categoryNameSnapshot: text('category_name_snapshot'),
    recipeVersionId: integer('recipe_version_id').references(() => recipeVersions.id),
    quantity: numeric('quantity', { precision: 12, scale: 2 }).notNull(),
    unitPriceSnapshot: numeric('unit_price_snapshot', { precision: 14, scale: 2 }).notNull(),
    modifiersTotal: numeric('modifiers_total', { precision: 14, scale: 2 })
      .notNull()
      .default('0.00'),
    lineTotal: numeric('line_total', { precision: 14, scale: 2 }).notNull(),
    unitCostSnapshot: numeric('unit_cost_snapshot', { precision: 14, scale: 2 }),
    isCostComplete: boolean('is_cost_complete').notNull().default(false),
    notes: text('notes'),
  },
  (t) => [index('order_items_order_idx').on(t.orderId)]
);

export const orderItemModifiers = pgTable('order_item_modifiers', {
  id: serial('id').primaryKey(),
  orderItemId: integer('order_item_id')
    .references(() => orderItems.id, { onDelete: 'cascade' })
    .notNull(),
  modifierOptionId: integer('modifier_option_id').references(() => modifierOptions.id),
  groupNameSnapshot: text('group_name_snapshot').notNull(),
  optionNameSnapshot: text('option_name_snapshot').notNull(),
  additionalPriceSnapshot: numeric('additional_price_snapshot', { precision: 14, scale: 2 })
    .notNull()
    .default('0.00'),
  ingredientId: integer('ingredient_id').references(() => ingredients.id),
  ingredientBaseQty: numeric('ingredient_base_qty', { precision: 14, scale: 4 }),
});

export const orderPayments = pgTable(
  'order_payments',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    paymentMethodId: integer('payment_method_id')
      .references(() => paymentMethods.id)
      .notNull(),
    paymentCodeSnapshot: text('payment_code_snapshot').notNull(),
    paymentNameSnapshot: text('payment_name_snapshot').notNull(),
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    amountTendered: numeric('amount_tendered', { precision: 14, scale: 2 }).notNull(),
    changeAmount: numeric('change_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
    referenceNo: text('reference_no'),
    status: text('status').notNull().default('paid'), // pending | paid | failed | refunded
    paidAt: timestamp('paid_at'),
    recordedBy: integer('recorded_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('order_payments_order_idx').on(t.orderId)]
);

// ============================================================
// 5. INVENTORY & STOCK LEDGER (M09)
// ============================================================

export const inventoryBalances = pgTable(
  'inventory_balances',
  {
    id: serial('id').primaryKey(),
    outletId: integer('outlet_id')
      .references(() => outlets.id)
      .notNull(),
    ingredientId: integer('ingredient_id')
      .references(() => ingredients.id)
      .notNull(),
    currentQty: numeric('current_qty', { precision: 14, scale: 4 }).notNull().default('0.0000'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('inv_bal_pair_idx').on(t.outletId, t.ingredientId)]
);

export const stockLedger = pgTable(
  'stock_ledger',
  {
    id: serial('id').primaryKey(),
    outletId: integer('outlet_id')
      .references(() => outlets.id)
      .notNull(),
    warehouseId: integer('warehouse_id'),
    batchId: integer('batch_id'),
    ingredientId: integer('ingredient_id')
      .references(() => ingredients.id)
      .notNull(),
    transactionType: text('transaction_type').notNull(), // opening_balance | goods_receipt | sales_consumption | transfer_out | transfer_in | production_consumption | production_output | waste | stock_adjustment | stock_count_adjustment | expiry_loss | return | reversal
    qtyDelta: numeric('qty_delta', { precision: 14, scale: 4 }).notNull(),
    unitCostSnapshot: numeric('unit_cost_snapshot', { precision: 14, scale: 4 }),
    balanceAfter: numeric('balance_after', { precision: 14, scale: 4 }).notNull(),
    refType: text('ref_type').notNull(), // order | waste | stock_count | adjustment | opening | goods_receipt | transfer | production | qc
    refId: text('ref_id').notNull(),
    idempotencyKey: text('idempotency_key').unique(), // guarantees zero double-deduction
    reason: text('reason'),
    recordedBy: integer('recorded_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('stock_ledger_outlet_ing_idx').on(t.outletId, t.ingredientId, t.createdAt)]
);

export const wasteRecords = pgTable(
  'waste_records',
  {
    id: serial('id').primaryKey(),
    outletId: integer('outlet_id')
      .references(() => outlets.id)
      .notNull(),
    ingredientId: integer('ingredient_id')
      .references(() => ingredients.id)
      .notNull(),
    quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
    uomId: integer('uom_id')
      .references(() => unitsOfMeasure.id)
      .notNull(),
    baseQuantity: numeric('base_quantity', { precision: 14, scale: 4 }).notNull(),
    estimatedValue: numeric('estimated_value', { precision: 14, scale: 2 }),
    reason: text('reason').notNull(), // expired | spillage | preparation_error | product_defect | operational_waste | other
    notes: text('notes'),
    wasteDate: text('waste_date').notNull(), // YYYY-MM-DD
    warehouseId: integer('warehouse_id'),
    batchId: integer('batch_id'),
    approvalStatus: text('approval_status').notNull().default('approved'), // pending | approved | rejected
    approvedBy: integer('approved_by').references(() => users.id),
    recordedBy: integer('recorded_by')
      .references(() => users.id)
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('waste_outlet_date_idx').on(t.outletId, t.wasteDate)]
);

export const stockCounts = pgTable('stock_counts', {
  id: serial('id').primaryKey(),
  countNumber: text('count_number').notNull().unique(),
  outletId: integer('outlet_id')
    .references(() => outlets.id)
    .notNull(),
  status: text('status').notNull().default('draft'), // draft | pending_approval | finalized | rejected
  warehouseId: integer('warehouse_id'),
  countMode: text('count_mode').notNull().default('standard'), // standard | blind
  notes: text('notes'),
  countedBy: integer('counted_by')
    .references(() => users.id)
    .notNull(),
  approvedBy: integer('approved_by').references(() => users.id),
  finalizedAt: timestamp('finalized_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stockCountItems = pgTable('stock_count_items', {
  id: serial('id').primaryKey(),
  stockCountId: integer('stock_count_id')
    .references(() => stockCounts.id, { onDelete: 'cascade' })
    .notNull(),
  ingredientId: integer('ingredient_id')
    .references(() => ingredients.id)
    .notNull(),
  systemQty: numeric('system_qty', { precision: 14, scale: 4 }).notNull(),
  physicalQty: numeric('physical_qty', { precision: 14, scale: 4 }).notNull(),
  varianceQty: numeric('variance_qty', { precision: 14, scale: 4 }).notNull(),
  unitCostSnapshot: numeric('unit_cost_snapshot', { precision: 14, scale: 4 }),
  varianceValue: numeric('variance_value', { precision: 14, scale: 2 }),
  notes: text('notes'),
});

// ============================================================
// 6. FINANCE, DAILY CLOSING & SYSTEM (M22, P03)
// ============================================================

export const dailyClosings = pgTable(
  'daily_closings',
  {
    id: serial('id').primaryKey(),
    outletId: integer('outlet_id')
      .references(() => outlets.id)
      .notNull(),
    businessDate: text('business_date').notNull(), // YYYY-MM-DD
    status: text('status').notNull().default('closed'), // open | closed
    orderCount: integer('order_count').notNull().default(0),
    grossSales: numeric('gross_sales', { precision: 14, scale: 2 }).notNull().default('0.00'),
    discountTotal: numeric('discount_total', { precision: 14, scale: 2 })
      .notNull()
      .default('0.00'),
    taxTotal: numeric('tax_total', { precision: 14, scale: 2 }).notNull().default('0.00'),
    refundTotal: numeric('refund_total', { precision: 14, scale: 2 }).notNull().default('0.00'),
    voidTotal: numeric('void_total', { precision: 14, scale: 2 }).notNull().default('0.00'),
    netSales: numeric('net_sales', { precision: 14, scale: 2 }).notNull().default('0.00'),
    cashSales: numeric('cash_sales', { precision: 14, scale: 2 }).notNull().default('0.00'),
    nonCashSales: numeric('non_cash_sales', { precision: 14, scale: 2 }).notNull().default('0.00'),
    cashIn: numeric('cash_in', { precision: 14, scale: 2 }).notNull().default('0.00'),
    cashOut: numeric('cash_out', { precision: 14, scale: 2 }).notNull().default('0.00'),
    expectedCash: numeric('expected_cash', { precision: 14, scale: 2 }).notNull().default('0.00'),
    actualCash: numeric('actual_cash', { precision: 14, scale: 2 }).notNull().default('0.00'),
    cashVariance: numeric('cash_variance', { precision: 14, scale: 2 }).notNull().default('0.00'),
    wasteValue: numeric('waste_value', { precision: 14, scale: 2 }).notNull().default('0.00'),
    notes: text('notes'),
    closedBy: integer('closed_by')
      .references(() => users.id)
      .notNull(),
    closedAt: timestamp('closed_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('daily_closings_outlet_date_idx').on(t.outletId, t.businessDate)]
);

export const journalExports = pgTable('journal_exports', {
  id: serial('id').primaryKey(),
  outletId: integer('outlet_id').references(() => outlets.id),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  rowCount: integer('row_count').notNull().default(0),
  totalDebit: numeric('total_debit', { precision: 14, scale: 2 }).notNull().default('0.00'),
  totalCredit: numeric('total_credit', { precision: 14, scale: 2 }).notNull().default('0.00'),
  exportedBy: integer('exported_by')
    .references(() => users.id)
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const idempotencyRecords = pgTable('idempotency_records', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  scope: text('scope').notNull(),
  responseStatus: integer('response_status').notNull(),
  responseBody: text('response_body').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const syncConflicts = pgTable('sync_conflicts', {
  id: serial('id').primaryKey(),
  outletId: integer('outlet_id')
    .references(() => outlets.id)
    .notNull(),
  clientUuid: text('client_uuid').notNull(),
  conflictType: text('conflict_type').notNull(),
  detail: text('detail').notNull(),
  payload: jsonb('payload'),
  status: text('status').notNull().default('open'), // open | resolved
  resolvedBy: integer('resolved_by').references(() => users.id),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id),
    userEmail: text('user_email'),
    outletId: integer('outlet_id').references(() => outlets.id),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    previousValue: jsonb('previous_value'),
    newValue: jsonb('new_value'),
    reason: text('reason'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('audit_logs_entity_idx').on(t.entity, t.createdAt)]
);

export const systemSettings = pgTable('system_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  description: text('description'),
  updatedBy: integer('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================
// 7. PHASE 2 — PROCUREMENT & SUPPLIERS (M08)
// ============================================================

export const suppliers = pgTable('suppliers', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull().default('bahan_baku'),
  contactPerson: text('contact_person'),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  city: text('city'),
  npwp: text('npwp'),
  paymentTermsDays: integer('payment_terms_days').notNull().default(14),
  leadTimeDays: integer('lead_time_days').notNull().default(2),
  rating: numeric('rating', { precision: 3, scale: 2 }).default('0.00'),
  contractNotes: text('contract_notes'),
  isActive: boolean('is_active').notNull().default(true),
  deletedAt: timestamp('deleted_at'),
  createdBy: integer('created_by').references(() => users.id),
  updatedBy: integer('updated_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const supplierItems = pgTable(
  'supplier_items',
  {
    id: serial('id').primaryKey(),
    supplierId: integer('supplier_id').references(() => suppliers.id, { onDelete: 'cascade' }).notNull(),
    ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
    supplierSku: text('supplier_sku'),
    purchaseUomId: integer('purchase_uom_id').references(() => unitsOfMeasure.id).notNull(),
    unitPrice: numeric('unit_price', { precision: 14, scale: 2 }).notNull(),
    minOrderQty: numeric('min_order_qty', { precision: 14, scale: 4 }).notNull().default('1.0000'),
    leadTimeDays: integer('lead_time_days').notNull().default(2),
    effectiveDate: text('effective_date').notNull(),
    isAvailable: boolean('is_available').notNull().default(true),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('supplier_item_pair_idx').on(t.supplierId, t.ingredientId)]
);

export const supplierPriceHistory = pgTable(
  'supplier_price_history',
  {
    id: serial('id').primaryKey(),
    supplierItemId: integer('supplier_item_id').references(() => supplierItems.id, { onDelete: 'cascade' }).notNull(),
    previousPrice: numeric('previous_price', { precision: 14, scale: 2 }),
    newPrice: numeric('new_price', { precision: 14, scale: 2 }).notNull(),
    reason: text('reason'),
    changedBy: integer('changed_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('sup_price_hist_idx').on(t.supplierItemId, t.createdAt)]
);

export const supplierEvaluations = pgTable('supplier_evaluations', {
  id: serial('id').primaryKey(),
  supplierId: integer('supplier_id').references(() => suppliers.id, { onDelete: 'cascade' }).notNull(),
  period: text('period').notNull(), // YYYY-MM
  qualityScore: integer('quality_score').notNull(), // 1..5
  deliveryScore: integer('delivery_score').notNull(), // 1..5
  priceScore: integer('price_score').notNull(), // 1..5
  notes: text('notes'),
  evaluatedBy: integer('evaluated_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// 8. PHASE 2 — WAREHOUSES, BATCHES & TRANSFERS (M09)
// ============================================================

export const warehouses = pgTable('warehouses', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id), // null for central warehouse
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  type: text('type').notNull().default('outlet'), // central | outlet | production | storage
  address: text('address'),
  picUserId: integer('pic_user_id').references(() => users.id),
  isActive: boolean('is_active').notNull().default(true),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const warehouseLocations = pgTable('warehouse_locations', {
  id: serial('id').primaryKey(),
  warehouseId: integer('warehouse_id').references(() => warehouses.id, { onDelete: 'cascade' }).notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  zone: text('zone').default('dry'), // dry | chilled | frozen | packaging
  isActive: boolean('is_active').notNull().default(true),
});

export const warehouseStockBalances = pgTable(
  'warehouse_stock_balances',
  {
    id: serial('id').primaryKey(),
    warehouseId: integer('warehouse_id').references(() => warehouses.id).notNull(),
    ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
    currentQty: numeric('current_qty', { precision: 14, scale: 4 }).notNull().default('0.0000'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('wh_stock_bal_pair_idx').on(t.warehouseId, t.ingredientId)]
);

export const inventoryBatches = pgTable(
  'inventory_batches',
  {
    id: serial('id').primaryKey(),
    companyId: integer('company_id').references(() => companies.id).notNull(),
    warehouseId: integer('warehouse_id').references(() => warehouses.id).notNull(),
    outletId: integer('outlet_id').references(() => outlets.id),
    ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
    supplierId: integer('supplier_id').references(() => suppliers.id),
    batchNumber: text('batch_number').notNull(),
    sourceType: text('source_type').notNull().default('goods_receipt'), // goods_receipt | production | opening
    sourceRef: text('source_ref'),
    productionDate: text('production_date'),
    receivedDate: text('received_date').notNull(),
    expiryDate: text('expiry_date'),
    initialQty: numeric('initial_qty', { precision: 14, scale: 4 }).notNull(),
    remainingQty: numeric('remaining_qty', { precision: 14, scale: 4 }).notNull(),
    unitCost: numeric('unit_cost', { precision: 14, scale: 4 }),
    status: text('status').notNull().default('available'), // available | reserved | quarantine | expired | recalled | depleted
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('inv_batches_wh_ing_exp_idx').on(t.warehouseId, t.ingredientId, t.expiryDate)]
);

export const purchaseRequisitions = pgTable('purchase_requisitions', {
  id: serial('id').primaryKey(),
  prNumber: text('pr_number').notNull().unique(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  warehouseId: integer('warehouse_id').references(() => warehouses.id),
  source: text('source').notNull().default('manual'), // manual | warehouse | reorder_suggestion
  status: text('status').notNull().default('draft'), // draft | pending_approval | approved | rejected | converted | cancelled
  neededDate: text('needed_date').notNull(),
  reason: text('reason').notNull(),
  estimatedTotal: numeric('estimated_total', { precision: 14, scale: 2 }).notNull().default('0.00'),
  isEmergency: boolean('is_emergency').notNull().default(false),
  requestedBy: integer('requested_by').references(() => users.id).notNull(),
  approvedBy: integer('approved_by').references(() => users.id),
  approvedAt: timestamp('approved_at'),
  rejectionReason: text('rejection_reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const purchaseRequisitionItems = pgTable('purchase_requisition_items', {
  id: serial('id').primaryKey(),
  prId: integer('pr_id').references(() => purchaseRequisitions.id, { onDelete: 'cascade' }).notNull(),
  ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
  quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
  uomId: integer('uom_id').references(() => unitsOfMeasure.id).notNull(),
  baseQuantity: numeric('base_quantity', { precision: 14, scale: 4 }).notNull(),
  estimatedUnitPrice: numeric('estimated_unit_price', { precision: 14, scale: 2 }).notNull().default('0.00'),
  notes: text('notes'),
});

export const purchaseOrders = pgTable('purchase_orders', {
  id: serial('id').primaryKey(),
  poNumber: text('po_number').notNull().unique(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  warehouseId: integer('warehouse_id').references(() => warehouses.id),
  prId: integer('pr_id').references(() => purchaseRequisitions.id),
  supplierId: integer('supplier_id').references(() => suppliers.id).notNull(),
  status: text('status').notNull().default('draft'), // draft | pending_approval | approved | sent | partially_received | fully_received | closed | cancelled
  expectedDeliveryDate: text('expected_delivery_date'),
  subtotal: numeric('subtotal', { precision: 14, scale: 2 }).notNull().default('0.00'),
  taxRatePercent: numeric('tax_rate_percent', { precision: 5, scale: 2 }).notNull().default('0.00'),
  taxAmount: numeric('tax_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
  grandTotal: numeric('grand_total', { precision: 14, scale: 2 }).notNull().default('0.00'),
  notes: text('notes'),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  approvedBy: integer('approved_by').references(() => users.id),
  approvedAt: timestamp('approved_at'),
  sentAt: timestamp('sent_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const purchaseOrderItems = pgTable('purchase_order_items', {
  id: serial('id').primaryKey(),
  poId: integer('po_id').references(() => purchaseOrders.id, { onDelete: 'cascade' }).notNull(),
  ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
  quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
  receivedQty: numeric('received_qty', { precision: 14, scale: 4 }).notNull().default('0.0000'),
  uomId: integer('uom_id').references(() => unitsOfMeasure.id).notNull(),
  baseQuantity: numeric('base_quantity', { precision: 14, scale: 4 }).notNull(),
  unitPrice: numeric('unit_price', { precision: 14, scale: 2 }).notNull(),
  lineTotal: numeric('line_total', { precision: 14, scale: 2 }).notNull(),
});

export const goodsReceipts = pgTable('goods_receipts', {
  id: serial('id').primaryKey(),
  grNumber: text('gr_number').notNull().unique(),
  idempotencyKey: text('idempotency_key').unique(),
  poId: integer('po_id').references(() => purchaseOrders.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  warehouseId: integer('warehouse_id').references(() => warehouses.id).notNull(),
  supplierId: integer('supplier_id').references(() => suppliers.id).notNull(),
  receivedDate: text('received_date').notNull(),
  deliveryNoteNo: text('delivery_note_no'),
  temperatureC: numeric('temperature_c', { precision: 5, scale: 2 }),
  qcStatus: text('qc_status').notNull().default('passed'), // passed | partial | quarantine | failed
  notes: text('notes'),
  receivedBy: integer('received_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const goodsReceiptItems = pgTable('goods_receipt_items', {
  id: serial('id').primaryKey(),
  grId: integer('gr_id').references(() => goodsReceipts.id, { onDelete: 'cascade' }).notNull(),
  poItemId: integer('po_item_id').references(() => purchaseOrderItems.id).notNull(),
  ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
  orderedQty: numeric('ordered_qty', { precision: 14, scale: 4 }).notNull(),
  acceptedQty: numeric('accepted_qty', { precision: 14, scale: 4 }).notNull(),
  rejectedQty: numeric('rejected_qty', { precision: 14, scale: 4 }).notNull().default('0.0000'),
  uomId: integer('uom_id').references(() => unitsOfMeasure.id).notNull(),
  acceptedBaseQty: numeric('accepted_base_qty', { precision: 14, scale: 4 }).notNull(),
  unitPrice: numeric('unit_price', { precision: 14, scale: 2 }).notNull(),
  batchNumber: text('batch_number'),
  expiryDate: text('expiry_date'),
  qualityNote: text('quality_note'),
  batchId: integer('batch_id').references(() => inventoryBatches.id),
});

export const supplierInvoices = pgTable('supplier_invoices', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  poId: integer('po_id').references(() => purchaseOrders.id).notNull(),
  grId: integer('gr_id').references(() => goodsReceipts.id),
  supplierId: integer('supplier_id').references(() => suppliers.id).notNull(),
  invoiceDate: text('invoice_date').notNull(),
  invoicedAmount: numeric('invoiced_amount', { precision: 14, scale: 2 }).notNull(),
  poAmount: numeric('po_amount', { precision: 14, scale: 2 }).notNull(),
  receivedAmount: numeric('received_amount', { precision: 14, scale: 2 }).notNull(),
  varianceAmount: numeric('variance_amount', { precision: 14, scale: 2 }).notNull(),
  matchStatus: text('match_status').notNull().default('matched'), // matched | variance_flagged
  notes: text('notes'),
  recordedBy: integer('recorded_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stockTransfers = pgTable('stock_transfers', {
  id: serial('id').primaryKey(),
  transferNumber: text('transfer_number').notNull().unique(),
  idempotencyKey: text('idempotency_key').unique(),
  fromWarehouseId: integer('from_warehouse_id').references(() => warehouses.id).notNull(),
  toWarehouseId: integer('to_warehouse_id').references(() => warehouses.id).notNull(),
  fromOutletId: integer('from_outlet_id').references(() => outlets.id),
  toOutletId: integer('to_outlet_id').references(() => outlets.id),
  status: text('status').notNull().default('draft'), // draft | pending_approval | approved | in_transit | partially_received | received | cancelled
  notes: text('notes'),
  requestedBy: integer('requested_by').references(() => users.id).notNull(),
  approvedBy: integer('approved_by').references(() => users.id),
  dispatchedBy: integer('dispatched_by').references(() => users.id),
  receivedBy: integer('received_by').references(() => users.id),
  dispatchedAt: timestamp('dispatched_at'),
  receivedAt: timestamp('received_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stockTransferItems = pgTable('stock_transfer_items', {
  id: serial('id').primaryKey(),
  transferId: integer('transfer_id').references(() => stockTransfers.id, { onDelete: 'cascade' }).notNull(),
  ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
  batchId: integer('batch_id').references(() => inventoryBatches.id),
  requestedQty: numeric('requested_qty', { precision: 14, scale: 4 }).notNull(),
  dispatchedQty: numeric('dispatched_qty', { precision: 14, scale: 4 }).notNull().default('0.0000'),
  receivedQty: numeric('received_qty', { precision: 14, scale: 4 }).notNull().default('0.0000'),
  varianceNote: text('variance_note'),
});

// ============================================================
// 9. PHASE 2 — SIMPLE PRODUCTION & QUALITY CONTROL (M11, M12)
// ============================================================

export const productionBoms = pgTable('production_boms', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  outputIngredientId: integer('output_ingredient_id').references(() => ingredients.id).notNull(),
  standardYieldQty: numeric('standard_yield_qty', { precision: 14, scale: 4 }).notNull(),
  shelfLifeDays: integer('shelf_life_days').notNull().default(7),
  instructions: text('instructions'),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productionBomItems = pgTable('production_bom_items', {
  id: serial('id').primaryKey(),
  bomId: integer('bom_id').references(() => productionBoms.id, { onDelete: 'cascade' }).notNull(),
  ingredientId: integer('ingredient_id').references(() => ingredients.id).notNull(),
  quantity: numeric('quantity', { precision: 14, scale: 4 }).notNull(),
  uomId: integer('uom_id').references(() => unitsOfMeasure.id).notNull(),
  baseQuantity: numeric('base_quantity', { precision: 14, scale: 4 }).notNull(),
});

export const productionOrders = pgTable('production_orders', {
  id: serial('id').primaryKey(),
  prodNumber: text('prod_number').notNull().unique(),
  bomId: integer('bom_id').references(() => productionBoms.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  warehouseId: integer('warehouse_id').references(() => warehouses.id).notNull(),
  status: text('status').notNull().default('planned'), // planned | in_progress | qc_pending | completed | rejected | cancelled
  plannedQty: numeric('planned_qty', { precision: 14, scale: 4 }).notNull(),
  actualQty: numeric('actual_qty', { precision: 14, scale: 4 }),
  wasteQty: numeric('waste_qty', { precision: 14, scale: 4 }).default('0.0000'),
  yieldPct: numeric('yield_pct', { precision: 6, scale: 2 }),
  totalCost: numeric('total_cost', { precision: 14, scale: 2 }),
  batchNumber: text('batch_number'),
  expiryDate: text('expiry_date'),
  outputBatchId: integer('output_batch_id').references(() => inventoryBatches.id),
  qcStatus: text('qc_status').default('pending'), // pending | passed | failed
  notes: text('notes'),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  completedBy: integer('completed_by').references(() => users.id),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const qualityInspections = pgTable('quality_inspections', {
  id: serial('id').primaryKey(),
  inspectionNumber: text('inspection_number').notNull().unique(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  refType: text('ref_type').notNull(), // goods_receipt | production_order | batch
  refId: text('ref_id').notNull(),
  batchId: integer('batch_id').references(() => inventoryBatches.id),
  templateName: text('template_name').notNull(),
  result: text('result').notNull(), // passed | failed | quarantine
  checklistJson: jsonb('checklist_json'),
  notes: text('notes'),
  inspectedBy: integer('inspected_by').references(() => users.id).notNull(),
  inspectedAt: timestamp('inspected_at').defaultNow().notNull(),
});

export const nonConformances = pgTable('non_conformances', {
  id: serial('id').primaryKey(),
  ncNumber: text('nc_number').notNull().unique(),
  inspectionId: integer('inspection_id').references(() => qualityInspections.id),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  severity: text('severity').notNull().default('medium'), // low | medium | high | critical
  description: text('description').notNull(),
  correctiveAction: text('corrective_action'),
  status: text('status').notNull().default('open'), // open | in_progress | closed
  assignedTo: integer('assigned_to').references(() => users.id),
  dueDate: text('due_date'),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  closedAt: timestamp('closed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// 10. PHASE 2 — HRIS & WORKFORCE (M14, M15)
// ============================================================

export const employeeDepartments = pgTable('employee_departments', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const employeePositions = pgTable('employee_positions', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  departmentId: integer('department_id').references(() => employeeDepartments.id),
  isActive: boolean('is_active').notNull().default(true),
});

export const employees = pgTable('employees', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  userId: integer('user_id').references(() => users.id), // optional 1:1 link to user account
  employeeCode: text('employee_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text('email'),
  phone: text('phone'),
  address: text('address'),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  departmentId: integer('department_id').references(() => employeeDepartments.id),
  positionId: integer('position_id').references(() => employeePositions.id),
  joinDate: text('join_date').notNull(),
  contractEndDate: text('contract_end_date'),
  status: text('status').notNull().default('active'), // active | probation | on_leave | suspended | resigned | terminated
  notes: text('notes'),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const shiftTemplates = pgTable('shift_templates', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  startTime: text('start_time').notNull(), // HH:mm
  endTime: text('end_time').notNull(), // HH:mm
  breakMinutes: integer('break_minutes').notNull().default(60),
  graceLateMinutes: integer('grace_late_minutes').notNull().default(10),
  isActive: boolean('is_active').notNull().default(true),
});

export const employeeShifts = pgTable(
  'employee_shifts',
  {
    id: serial('id').primaryKey(),
    outletId: integer('outlet_id').references(() => outlets.id).notNull(),
    employeeId: integer('employee_id').references(() => employees.id, { onDelete: 'cascade' }).notNull(),
    shiftTemplateId: integer('shift_template_id').references(() => shiftTemplates.id).notNull(),
    shiftDate: text('shift_date').notNull(), // YYYY-MM-DD
    status: text('status').notNull().default('scheduled'), // scheduled | swap_requested | completed | absent
    notes: text('notes'),
    assignedBy: integer('assigned_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('emp_shift_unique_idx').on(t.employeeId, t.shiftDate, t.shiftTemplateId)]
);

export const attendanceRecords = pgTable(
  'attendance_records',
  {
    id: serial('id').primaryKey(),
    outletId: integer('outlet_id').references(() => outlets.id).notNull(),
    employeeId: integer('employee_id').references(() => employees.id).notNull(),
    employeeShiftId: integer('employee_shift_id').references(() => employeeShifts.id),
    attendanceDate: text('attendance_date').notNull(),
    clockInAt: timestamp('clock_in_at'),
    clockOutAt: timestamp('clock_out_at'),
    workMinutes: integer('work_minutes').default(0),
    lateMinutes: integer('late_minutes').default(0),
    status: text('status').notNull().default('present'), // present | late | early_leave | absent | leave
    notes: text('notes'),
    recordedBy: integer('recorded_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('att_outlet_date_idx').on(t.outletId, t.attendanceDate)]
);

export const leaveRequests = pgTable('leave_requests', {
  id: serial('id').primaryKey(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  employeeId: integer('employee_id').references(() => employees.id).notNull(),
  leaveType: text('leave_type').notNull(), // annual | sick | unpaid | permit
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  daysCount: integer('days_count').notNull().default(1),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('pending'), // pending | approved | rejected | cancelled
  reviewedBy: integer('reviewed_by').references(() => users.id),
  reviewedAt: timestamp('reviewed_at'),
  reviewNote: text('review_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// 11. PHASE 2 — APPROVAL ENGINE, TASKS, NOTIFICATIONS & CHECKLISTS (P02, P03)
// ============================================================

export const approvalWorkflows = pgTable('approval_workflows', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  transactionType: text('transaction_type').notNull(), // purchase_requisition | purchase_order | stock_transfer | stock_count | waste | leave_request
  name: text('name').notNull(),
  minAmount: numeric('min_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
  approverRoleCode: text('approver_role_code').notNull(),
  slaHours: integer('sla_hours').notNull().default(24),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const approvalRequests = pgTable('approval_requests', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  transactionType: text('transaction_type').notNull(),
  entityId: integer('entity_id').notNull(),
  refNumber: text('ref_number').notNull(),
  title: text('title').notNull(),
  amount: numeric('amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
  requiredRoleCode: text('required_role_code').notNull(),
  status: text('status').notNull().default('pending'), // pending | approved | rejected | revision_requested
  requestedBy: integer('requested_by').references(() => users.id).notNull(),
  slaDueAt: timestamp('sla_due_at'),
  decidedBy: integer('decided_by').references(() => users.id),
  decidedAt: timestamp('decided_at'),
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const approvalActions = pgTable('approval_actions', {
  id: serial('id').primaryKey(),
  requestId: integer('request_id').references(() => approvalRequests.id, { onDelete: 'cascade' }).notNull(),
  action: text('action').notNull(), // approve | reject | request_revision | comment
  actorId: integer('actor_id').references(() => users.id).notNull(),
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  title: text('title').notNull(),
  description: text('description'),
  priority: text('priority').notNull().default('medium'), // low | medium | high | urgent
  status: text('status').notNull().default('open'), // open | in_progress | done | cancelled
  assignedTo: integer('assigned_to').references(() => users.id),
  dueDate: text('due_date'),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id), // null = role/broadcast
    outletId: integer('outlet_id').references(() => outlets.id),
    severity: text('severity').notNull().default('info'), // info | warning | urgent
    category: text('category').notNull(), // approval | inventory | expiry | procurement | workforce | task | qc
    title: text('title').notNull(),
    message: text('message').notNull(),
    refType: text('ref_type'),
    refId: text('ref_id'),
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('notif_user_read_idx').on(t.userId, t.isRead, t.createdAt)]
);

export const checklistTemplates = pgTable('checklist_templates', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(), // opening | closing | cleaning | equipment | inventory | receiving | food_safety | production
  itemsJson: jsonb('items_json').notNull(), // string[]
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const checklistExecutions = pgTable('checklist_executions', {
  id: serial('id').primaryKey(),
  templateId: integer('template_id').references(() => checklistTemplates.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  executionDate: text('execution_date').notNull(),
  resultsJson: jsonb('results_json').notNull(), // { label: string; checked: boolean; note?: string }[]
  completionPct: numeric('completion_pct', { precision: 5, scale: 2 }).notNull().default('0.00'),
  status: text('status').notNull().default('submitted'), // submitted | verified | flagged
  issueNotes: text('issue_notes'),
  executedBy: integer('executed_by').references(() => users.id).notNull(),
  verifiedBy: integer('verified_by').references(() => users.id),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// 12. PHASE 3 — FULL FINANCE & ACCOUNTING (M22)
// ============================================================

export const accountCategories = pgTable('account_categories', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(), // ASSET | LIABILITY | EQUITY | REVENUE | COGS | OPEX | OTHER_INCOME | OTHER_EXPENSE
  name: text('name').notNull(),
  normalBalance: text('normal_balance').notNull(), // debit | credit
  sortOrder: integer('sort_order').notNull().default(1),
});

export const accounts = pgTable('accounts', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  categoryId: integer('category_id').references(() => accountCategories.id).notNull(),
  parentId: integer('parent_id'),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  accountType: text('account_type').notNull().default('detail'), // header | detail
  normalBalance: text('normal_balance').notNull(), // debit | credit
  mappingKey: text('mapping_key'), // pos_cash | pos_noncash | sales_revenue | sales_tax | cogs | inventory | ap | ar | payroll_expense | payroll_payable | opex_default | loyalty_liability
  isSystem: boolean('is_system').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const costCenters = pgTable('cost_centers', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  type: text('type').notNull().default('outlet'), // head_office | outlet | production | roastery
  isActive: boolean('is_active').notNull().default(true),
});

export const accountingPeriods = pgTable('accounting_periods', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(), // YYYY-MM
  name: text('name').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  status: text('status').notNull().default('open'), // open | closing | closed
  closedBy: integer('closed_by').references(() => users.id),
  closedAt: timestamp('closed_at'),
  reopenedReason: text('reopened_reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const journalEntries = pgTable(
  'journal_entries',
  {
    id: serial('id').primaryKey(),
    journalNumber: text('journal_number').notNull().unique(),
    companyId: integer('company_id').references(() => companies.id).notNull(),
    periodId: integer('period_id').references(() => accountingPeriods.id).notNull(),
    outletId: integer('outlet_id').references(() => outlets.id),
    entryDate: text('entry_date').notNull(),
    sourceModule: text('source_module').notNull().default('manual'), // manual | pos | procurement | inventory | payroll | expense | ap | ar | production | roastery | reversal
    sourceRef: text('source_ref'),
    idempotencyKey: text('idempotency_key').unique(),
    description: text('description').notNull(),
    totalDebit: numeric('total_debit', { precision: 16, scale: 2 }).notNull().default('0.00'),
    totalCredit: numeric('total_credit', { precision: 16, scale: 2 }).notNull().default('0.00'),
    status: text('status').notNull().default('draft'), // draft | pending_approval | posted | reversed
    reversalOfId: integer('reversal_of_id'),
    createdBy: integer('created_by').references(() => users.id).notNull(),
    approvedBy: integer('approved_by').references(() => users.id),
    postedAt: timestamp('posted_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('journal_period_date_idx').on(t.periodId, t.entryDate)]
);

export const journalLines = pgTable(
  'journal_lines',
  {
    id: serial('id').primaryKey(),
    journalId: integer('journal_id').references(() => journalEntries.id, { onDelete: 'cascade' }).notNull(),
    accountId: integer('account_id').references(() => accounts.id).notNull(),
    costCenterId: integer('cost_center_id').references(() => costCenters.id),
    outletId: integer('outlet_id').references(() => outlets.id),
    description: text('description'),
    debit: numeric('debit', { precision: 16, scale: 2 }).notNull().default('0.00'),
    credit: numeric('credit', { precision: 16, scale: 2 }).notNull().default('0.00'),
  },
  (t) => [index('journal_lines_acc_idx').on(t.accountId, t.journalId)]
);

export const bankAccounts = pgTable('bank_accounts', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  accountId: integer('account_id').references(() => accounts.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  bankName: text('bank_name').notNull(),
  accountNumber: text('account_number'),
  type: text('type').notNull().default('bank'), // cash | bank | petty_cash | ewallet
  currentBalance: numeric('current_balance', { precision: 16, scale: 2 }).notNull().default('0.00'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bankTransactions = pgTable('bank_transactions', {
  id: serial('id').primaryKey(),
  bankAccountId: integer('bank_account_id').references(() => bankAccounts.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  txDate: text('tx_date').notNull(),
  type: text('type').notNull(), // in | out
  amount: numeric('amount', { precision: 16, scale: 2 }).notNull(),
  refType: text('ref_type').notNull().default('manual'), // manual | ap_payment | ar_receipt | expense | transfer | pos_deposit
  refId: text('ref_id'),
  description: text('description').notNull(),
  isReconciled: boolean('is_reconciled').notNull().default(false),
  reconciledAt: timestamp('reconciled_at'),
  recordedBy: integer('recorded_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const apPayments = pgTable('ap_payments', {
  id: serial('id').primaryKey(),
  paymentNumber: text('payment_number').notNull().unique(),
  supplierInvoiceId: integer('supplier_invoice_id').references(() => supplierInvoices.id).notNull(),
  supplierId: integer('supplier_id').references(() => suppliers.id).notNull(),
  bankAccountId: integer('bank_account_id').references(() => bankAccounts.id).notNull(),
  paymentDate: text('payment_date').notNull(),
  amount: numeric('amount', { precision: 16, scale: 2 }).notNull(),
  referenceNo: text('reference_no'),
  notes: text('notes'),
  journalId: integer('journal_id').references(() => journalEntries.id),
  paidBy: integer('paid_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const arInvoices = pgTable('ar_invoices', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  customerName: text('customer_name').notNull(),
  invoiceDate: text('invoice_date').notNull(),
  dueDate: text('due_date').notNull(),
  amount: numeric('amount', { precision: 16, scale: 2 }).notNull(),
  paidAmount: numeric('paid_amount', { precision: 16, scale: 2 }).notNull().default('0.00'),
  status: text('status').notNull().default('open'), // open | partial | paid | overdue | cancelled
  description: text('description').notNull(),
  journalId: integer('journal_id').references(() => journalEntries.id),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const arReceipts = pgTable('ar_receipts', {
  id: serial('id').primaryKey(),
  receiptNumber: text('receipt_number').notNull().unique(),
  arInvoiceId: integer('ar_invoice_id').references(() => arInvoices.id).notNull(),
  bankAccountId: integer('bank_account_id').references(() => bankAccounts.id).notNull(),
  receiptDate: text('receipt_date').notNull(),
  amount: numeric('amount', { precision: 16, scale: 2 }).notNull(),
  referenceNo: text('reference_no'),
  journalId: integer('journal_id').references(() => journalEntries.id),
  recordedBy: integer('recorded_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const expenseCategories = pgTable('expense_categories', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  accountId: integer('account_id').references(() => accounts.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const expenseTransactions = pgTable('expense_transactions', {
  id: serial('id').primaryKey(),
  expenseNumber: text('expense_number').notNull().unique(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  costCenterId: integer('cost_center_id').references(() => costCenters.id),
  categoryId: integer('category_id').references(() => expenseCategories.id).notNull(),
  bankAccountId: integer('bank_account_id').references(() => bankAccounts.id),
  expenseDate: text('expense_date').notNull(),
  amount: numeric('amount', { precision: 16, scale: 2 }).notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('pending_approval'), // draft | pending_approval | approved | paid | rejected
  journalId: integer('journal_id').references(() => journalEntries.id),
  requestedBy: integer('requested_by').references(() => users.id).notNull(),
  approvedBy: integer('approved_by').references(() => users.id),
  approvedAt: timestamp('approved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================
// 13. PHASE 3 — PAYROLL & COMPENSATION (M16)
// ============================================================

export const payComponents = pgTable('pay_components', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  componentType: text('component_type').notNull(), // earning | deduction
  calculationType: text('calculation_type').notNull().default('fixed'), // fixed | percent_basic | per_day | per_hour
  defaultValue: numeric('default_value', { precision: 14, scale: 2 }).notNull().default('0.00'),
  isTaxable: boolean('is_taxable').notNull().default(false),
  validationNote: text('validation_note'), // [VALIDASI] regulasi PPh 21 / BPJS / UMR / Lembur
  isActive: boolean('is_active').notNull().default(true),
});

export const employeeCompensations = pgTable('employee_compensations', {
  id: serial('id').primaryKey(),
  employeeId: integer('employee_id').references(() => employees.id, { onDelete: 'cascade' }).notNull().unique(),
  basicSalary: numeric('basic_salary', { precision: 14, scale: 2 }).notNull().default('0.00'),
  fixedAllowance: numeric('fixed_allowance', { precision: 14, scale: 2 }).notNull().default('0.00'),
  transportAllowance: numeric('transport_allowance', { precision: 14, scale: 2 }).notNull().default('0.00'),
  mealAllowancePerDay: numeric('meal_allowance_per_day', { precision: 14, scale: 2 }).notNull().default('0.00'),
  overtimeRatePerHour: numeric('overtime_rate_per_hour', { precision: 14, scale: 2 }).notNull().default('0.00'),
  bpjsDeductionPct: numeric('bpjs_deduction_pct', { precision: 5, scale: 2 }).notNull().default('0.00'), // [VALIDASI]
  taxDeductionPct: numeric('tax_deduction_pct', { precision: 5, scale: 2 }).notNull().default('0.00'), // [VALIDASI]
  bankName: text('bank_name'),
  bankAccountNumber: text('bank_account_number'),
  ptkpStatus: text('ptkp_status').default('TK/0'), // [VALIDASI]
  effectiveDate: text('effective_date').notNull(),
  updatedBy: integer('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const payrollRuns = pgTable('payroll_runs', {
  id: serial('id').primaryKey(),
  runNumber: text('run_number').notNull().unique(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  periodCode: text('period_code').notNull(), // YYYY-MM
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  status: text('status').notNull().default('draft'), // draft | pending_approval | approved | locked | paid
  totalGross: numeric('total_gross', { precision: 16, scale: 2 }).notNull().default('0.00'),
  totalDeductions: numeric('total_deductions', { precision: 16, scale: 2 }).notNull().default('0.00'),
  totalNet: numeric('total_net', { precision: 16, scale: 2 }).notNull().default('0.00'),
  employeeCount: integer('employee_count').notNull().default(0),
  journalId: integer('journal_id').references(() => journalEntries.id),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  approvedBy: integer('approved_by').references(() => users.id),
  paidAt: timestamp('paid_at'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payrollLines = pgTable('payroll_lines', {
  id: serial('id').primaryKey(),
  runId: integer('run_id').references(() => payrollRuns.id, { onDelete: 'cascade' }).notNull(),
  employeeId: integer('employee_id').references(() => employees.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  daysPresent: integer('days_present').notNull().default(0),
  lateMinutes: integer('late_minutes').notNull().default(0),
  overtimeHours: numeric('overtime_hours', { precision: 6, scale: 2 }).notNull().default('0.00'),
  basicSalary: numeric('basic_salary', { precision: 14, scale: 2 }).notNull().default('0.00'),
  allowancesTotal: numeric('allowances_total', { precision: 14, scale: 2 }).notNull().default('0.00'),
  overtimePay: numeric('overtime_pay', { precision: 14, scale: 2 }).notNull().default('0.00'),
  serviceChargePay: numeric('service_charge_pay', { precision: 14, scale: 2 }).notNull().default('0.00'),
  grossPay: numeric('gross_pay', { precision: 14, scale: 2 }).notNull().default('0.00'),
  bpjsDeduction: numeric('bpjs_deduction', { precision: 14, scale: 2 }).notNull().default('0.00'),
  taxDeduction: numeric('tax_deduction', { precision: 14, scale: 2 }).notNull().default('0.00'),
  lateDeduction: numeric('late_deduction', { precision: 14, scale: 2 }).notNull().default('0.00'),
  otherDeduction: numeric('other_deduction', { precision: 14, scale: 2 }).notNull().default('0.00'),
  totalDeduction: numeric('total_deduction', { precision: 14, scale: 2 }).notNull().default('0.00'),
  netPay: numeric('net_pay', { precision: 14, scale: 2 }).notNull().default('0.00'),
  detailJson: jsonb('detail_json'),
});

// ============================================================
// 14. PHASE 3 — CRM, LOYALTY & MARKETING (M18, M19, M20)
// ============================================================

export const membershipTiers = pgTable('membership_tiers', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(), // BASIC | SILVER | GOLD | PLATINUM
  name: text('name').notNull(),
  minTotalSpend: numeric('min_total_spend', { precision: 14, scale: 2 }).notNull().default('0.00'),
  earnRateMultiplier: numeric('earn_rate_multiplier', { precision: 4, scale: 2 }).notNull().default('1.00'), // points per Rp10.000
  pointValueIdr: numeric('point_value_idr', { precision: 10, scale: 2 }).notNull().default('100.00'),
  benefitNotes: text('benefit_notes'),
  sortOrder: integer('sort_order').notNull().default(1),
});

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  customerCode: text('customer_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  phone: text('phone').unique(),
  email: text('email'),
  birthDate: text('birth_date'),
  tierId: integer('tier_id').references(() => membershipTiers.id),
  segment: text('segment').notNull().default('new'), // new | active | frequent | high_value | inactive | at_risk
  status: text('status').notNull().default('active'), // active | inactive | anonymized
  marketingConsent: boolean('marketing_consent').notNull().default(false),
  pointBalance: integer('point_balance').notNull().default(0),
  totalSpend: numeric('total_spend', { precision: 16, scale: 2 }).notNull().default('0.00'),
  visitCount: integer('visit_count').notNull().default(0),
  lastPurchaseAt: timestamp('last_purchase_at'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const customerFeedback = pgTable('customer_feedback', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  customerId: integer('customer_id').references(() => customers.id),
  type: text('type').notNull().default('feedback'), // feedback | complaint | suggestion
  category: text('category').notNull().default('service'), // product | service | cleanliness | price | app
  priority: text('priority').notNull().default('medium'), // low | medium | high | urgent
  rating: integer('rating').default(5),
  message: text('message').notNull(),
  resolutionNote: text('resolution_note'),
  status: text('status').notNull().default('open'), // open | in_progress | resolved
  assignedTo: integer('assigned_to').references(() => users.id),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const loyaltyLedger = pgTable(
  'loyalty_ledger',
  {
    id: serial('id').primaryKey(),
    customerId: integer('customer_id').references(() => customers.id).notNull(),
    outletId: integer('outlet_id').references(() => outlets.id),
    txType: text('tx_type').notNull(), // earn | redeem | adjustment | expiry | reversal
    pointsDelta: integer('points_delta').notNull(),
    balanceAfter: integer('balance_after').notNull(),
    refType: text('ref_type').notNull(), // order | voucher | manual | campaign
    refId: text('ref_id').notNull(),
    idempotencyKey: text('idempotency_key').unique(),
    reason: text('reason'),
    recordedBy: integer('recorded_by').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('loyalty_cust_idx').on(t.customerId, t.createdAt)]
);

export const marketingCampaigns = pgTable('marketing_campaigns', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  objective: text('objective').notNull().default('retention'), // acquisition | retention | upsell | seasonal
  channel: text('channel').notNull().default('in_store'), // in_store | whatsapp | email | social | multi
  targetSegment: text('target_segment').default('all'),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  budgetAmount: numeric('budget_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
  actualCost: numeric('actual_cost', { precision: 14, scale: 2 }).notNull().default('0.00'),
  attributedSales: numeric('attributed_sales', { precision: 16, scale: 2 }).notNull().default('0.00'),
  redemptionCount: integer('redemption_count').notNull().default(0),
  status: text('status').notNull().default('draft'), // draft | pending_approval | active | paused | completed | rejected
  description: text('description'),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  approvedBy: integer('approved_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vouchers = pgTable('vouchers', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  campaignId: integer('campaign_id').references(() => marketingCampaigns.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  discountType: text('discount_type').notNull().default('fixed'), // fixed | percent
  discountValue: numeric('discount_value', { precision: 14, scale: 2 }).notNull(),
  minTransaction: numeric('min_transaction', { precision: 14, scale: 2 }).notNull().default('0.00'),
  usageLimit: integer('usage_limit').notNull().default(100),
  usedCount: integer('used_count').notNull().default(0),
  validFrom: text('valid_from').notNull(),
  validUntil: text('valid_until').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const voucherRedemptions = pgTable('voucher_redemptions', {
  id: serial('id').primaryKey(),
  voucherId: integer('voucher_id').references(() => vouchers.id).notNull(),
  customerId: integer('customer_id').references(() => customers.id),
  orderId: integer('order_id').references(() => orders.id),
  discountApplied: numeric('discount_applied', { precision: 14, scale: 2 }).notNull(),
  redeemedAt: timestamp('redeemed_at').defaultNow().notNull(),
});

// ============================================================
// 15. PHASE 3 — ROASTERY, MULTI-OUTLET BUDGETS & BI
// ============================================================

export const greenBeanLots = pgTable('green_bean_lots', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  lotNumber: text('lot_number').notNull().unique(),
  origin: text('origin').notNull(),
  variety: text('variety'),
  process: text('process'), // washed | natural | honey | anaerobic
  supplierId: integer('supplier_id').references(() => suppliers.id),
  warehouseId: integer('warehouse_id').references(() => warehouses.id),
  initialWeightKg: numeric('initial_weight_kg', { precision: 12, scale: 3 }).notNull(),
  remainingWeightKg: numeric('remaining_weight_kg', { precision: 12, scale: 3 }).notNull(),
  costPerKg: numeric('cost_per_kg', { precision: 14, scale: 2 }).notNull(),
  moisturePct: numeric('moisture_pct', { precision: 5, scale: 2 }),
  receivedDate: text('received_date').notNull(),
  status: text('status').notNull().default('available'), // available | quarantine | depleted
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const roastProfiles = pgTable('roast_profiles', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  roastLevel: text('roast_level').notNull().default('medium'), // light | medium_light | medium | medium_dark | dark
  targetChargeTempC: numeric('target_charge_temp_c', { precision: 5, scale: 1 }),
  targetDropTempC: numeric('target_drop_temp_c', { precision: 5, scale: 1 }),
  targetDurationSec: integer('target_duration_sec'),
  targetWeightLossPct: numeric('target_weight_loss_pct', { precision: 5, scale: 2 }).default('15.00'),
  notes: text('notes'),
  isActive: boolean('is_active').notNull().default(true),
});

export const roastBatches = pgTable('roast_batches', {
  id: serial('id').primaryKey(),
  batchNumber: text('batch_number').notNull().unique(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  warehouseId: integer('warehouse_id').references(() => warehouses.id),
  greenBeanLotId: integer('green_bean_lot_id').references(() => greenBeanLots.id).notNull(),
  profileId: integer('profile_id').references(() => roastProfiles.id).notNull(),
  outputIngredientId: integer('output_ingredient_id').references(() => ingredients.id),
  roastDate: text('roast_date').notNull(),
  greenWeightKg: numeric('green_weight_kg', { precision: 12, scale: 3 }).notNull(),
  roastedWeightKg: numeric('roasted_weight_kg', { precision: 12, scale: 3 }).notNull(),
  weightLossPct: numeric('weight_loss_pct', { precision: 5, scale: 2 }).notNull(),
  roastYieldPct: numeric('roast_yield_pct', { precision: 5, scale: 2 }).notNull(),
  durationSec: integer('duration_sec'),
  dropTempC: numeric('drop_temp_c', { precision: 5, scale: 1 }),
  roastingFeeCost: numeric('roasting_fee_cost', { precision: 14, scale: 2 }).notNull().default('0.00'),
  totalBatchCost: numeric('total_batch_cost', { precision: 14, scale: 2 }).notNull(),
  costPerRoastedKg: numeric('cost_per_roasted_kg', { precision: 14, scale: 2 }).notNull(),
  cuppingScore: numeric('cupping_score', { precision: 4, scale: 2 }),
  qcStatus: text('qc_status').notNull().default('passed'), // pending | passed | quarantine | failed
  notes: text('notes'),
  roastedBy: integer('roasted_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const outletBudgets = pgTable(
  'outlet_budgets',
  {
    id: serial('id').primaryKey(),
    companyId: integer('company_id').references(() => companies.id).notNull(),
    outletId: integer('outlet_id').references(() => outlets.id).notNull(),
    periodCode: text('period_code').notNull(), // YYYY-MM
    salesTarget: numeric('sales_target', { precision: 16, scale: 2 }).notNull().default('0.00'),
    cogsBudgetPct: numeric('cogs_budget_pct', { precision: 5, scale: 2 }).notNull().default('32.00'),
    laborBudgetPct: numeric('labor_budget_pct', { precision: 5, scale: 2 }).notNull().default('22.00'),
    opexBudget: numeric('opex_budget', { precision: 16, scale: 2 }).notNull().default('0.00'),
    notes: text('notes'),
    updatedBy: integer('updated_by').references(() => users.id),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('outlet_budget_period_idx').on(t.outletId, t.periodCode)]
);

export const kpiDefinitions = pgTable('kpi_definitions', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  domain: text('domain').notNull(), // finance | operations | hr | marketing | production | roastery
  formula: text('formula').notNull(),
  dataSource: text('data_source').notNull(),
  refreshFrequency: text('refresh_frequency').notNull().default('realtime'),
  targetNote: text('target_note'),
  isActive: boolean('is_active').notNull().default(true),
});

// ============================================================
// 16. PHASE 4 & 5 — ORGANIZATION HIERARCHY, FINANCIAL CONTROL,
//     CHANNELS, TRAINING, FRANCHISE, AUTOMATION & FORECASTING
// ============================================================

export const regions = pgTable('regions', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  managerUserId: integer('manager_user_id').references(() => users.id),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const areas = pgTable('areas', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  regionId: integer('region_id').references(() => regions.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  managerUserId: integer('manager_user_id').references(() => users.id),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bankTransfers = pgTable('bank_transfers', {
  id: serial('id').primaryKey(),
  transferNumber: text('transfer_number').notNull().unique(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  fromBankAccountId: integer('from_bank_account_id').references(() => bankAccounts.id).notNull(),
  toBankAccountId: integer('to_bank_account_id').references(() => bankAccounts.id).notNull(),
  transferDate: text('transfer_date').notNull(),
  amount: numeric('amount', { precision: 16, scale: 2 }).notNull(),
  feeAmount: numeric('fee_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
  reference: text('reference'),
  notes: text('notes'),
  journalEntryId: integer('journal_entry_id').references(() => journalEntries.id),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const closingChecklists = pgTable('closing_checklists', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  periodId: integer('period_id').references(() => accountingPeriods.id).notNull(),
  stepCode: text('step_code').notNull(),
  title: text('title').notNull(),
  isCompleted: boolean('is_completed').notNull().default(false),
  completedBy: integer('completed_by').references(() => users.id),
  completedAt: timestamp('completed_at'),
  notes: text('notes'),
});

export const financialAlerts = pgTable('financial_alerts', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  periodCode: text('period_code').notNull(),
  metricCode: text('metric_code').notNull(), // cogs_pct | labor_pct | prime_cost_pct | net_margin_pct | waste_pct
  severity: text('severity').notNull().default('warning'), // info | warning | critical
  actualValue: numeric('actual_value', { precision: 10, scale: 2 }).notNull(),
  thresholdValue: numeric('threshold_value', { precision: 10, scale: 2 }).notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'), // open | acknowledged | resolved
  resolvedBy: integer('resolved_by').references(() => users.id),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const financialForecasts = pgTable('financial_forecasts', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  periodCode: text('period_code').notNull(),
  projectedRevenue: numeric('projected_revenue', { precision: 16, scale: 2 }).notNull().default('0.00'),
  projectedCogs: numeric('projected_cogs', { precision: 16, scale: 2 }).notNull().default('0.00'),
  projectedLabor: numeric('projected_labor', { precision: 16, scale: 2 }).notNull().default('0.00'),
  projectedOpex: numeric('projected_opex', { precision: 16, scale: 2 }).notNull().default('0.00'),
  projectedNetCashFlow: numeric('projected_net_cash_flow', { precision: 16, scale: 2 }).notNull().default('0.00'),
  assumptionNote: text('assumption_note'),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const serviceChargePools = pgTable('service_charge_pools', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id).notNull(),
  periodCode: text('period_code').notNull(),
  totalCollected: numeric('total_collected', { precision: 16, scale: 2 }).notNull().default('0.00'),
  employeeCount: integer('employee_count').notNull().default(0),
  amountPerEmployee: numeric('amount_per_employee', { precision: 14, scale: 2 }).notNull().default('0.00'),
  status: text('status').notNull().default('draft'), // draft | distributed
  notes: text('notes'),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const salaryChangeHistory = pgTable('salary_change_history', {
  id: serial('id').primaryKey(),
  employeeId: integer('employee_id').references(() => employees.id).notNull(),
  previousBasicSalary: numeric('previous_basic_salary', { precision: 14, scale: 2 }).notNull(),
  newBasicSalary: numeric('new_basic_salary', { precision: 14, scale: 2 }).notNull(),
  effectiveDate: text('effective_date').notNull(),
  reason: text('reason'),
  changedBy: integer('changed_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const loyaltyRules = pgTable('loyalty_rules', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  spendPerPointIdr: numeric('spend_per_point_idr', { precision: 12, scale: 2 }).notNull().default('10000.00'),
  pointValueIdr: numeric('point_value_idr', { precision: 12, scale: 2 }).notNull().default('100.00'),
  expiryMonths: integer('expiry_months').notNull().default(12),
  minRedeemPoints: integer('min_redeem_points').notNull().default(10),
  isActive: boolean('is_active').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const promotionRules = pgTable('promotion_rules', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  ruleType: text('rule_type').notNull().default('discount_pct'), // discount_pct | discount_fixed | bundle | bogo
  discountValue: numeric('discount_value', { precision: 14, scale: 2 }).notNull().default('0.00'),
  minOrderAmount: numeric('min_order_amount', { precision: 14, scale: 2 }).notNull().default('0.00'),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  maxMarginDropPct: numeric('max_margin_drop_pct', { precision: 5, scale: 2 }).default('15.00'),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: integer('created_by').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const salesChannels = pgTable('sales_channels', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(), // DINE_IN | TAKEAWAY | GOFOOD | GRABFOOD | SHOPEEFOOD | WHATSAPP
  name: text('name').notNull(),
  channelType: text('channel_type').notNull().default('direct'), // direct | delivery | social | corporate
  commissionPct: numeric('commission_pct', { precision: 5, scale: 2 }).notNull().default('0.00'),
  markupPct: numeric('markup_pct', { precision: 5, scale: 2 }).notNull().default('0.00'),
  adapterStatus: text('adapter_status').notNull().default('manual'), // manual | webhook_ready | connected
  isActive: boolean('is_active').notNull().default(true),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const channelProductMappings = pgTable(
  'channel_product_mappings',
  {
    id: serial('id').primaryKey(),
    channelId: integer('channel_id').references(() => salesChannels.id).notNull(),
    productId: integer('product_id').references(() => products.id).notNull(),
    externalSku: text('external_sku'),
    channelPrice: numeric('channel_price', { precision: 14, scale: 2 }).notNull(),
    isListed: boolean('is_listed').notNull().default(true),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('channel_product_uniq_idx').on(t.channelId, t.productId)]
);

export const trainingPrograms = pgTable('training_programs', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull().default('barista'), // barista | service | food_safety | management | pos
  durationHours: numeric('duration_hours', { precision: 5, scale: 1 }).notNull().default('2.0'),
  passingScore: integer('passing_score').notNull().default(80),
  validityMonths: integer('validity_months').default(12),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const trainingEnrollments = pgTable('training_enrollments', {
  id: serial('id').primaryKey(),
  programId: integer('program_id').references(() => trainingPrograms.id).notNull(),
  employeeId: integer('employee_id').references(() => employees.id).notNull(),
  status: text('status').notNull().default('assigned'), // assigned | in_progress | passed | failed | expired
  score: integer('score'),
  completedDate: text('completed_date'),
  certificateNo: text('certificate_no'),
  expiresDate: text('expires_date'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const franchisePartners = pgTable('franchise_partners', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  partnerCode: text('partner_code').notNull().unique(),
  partnerName: text('partner_name').notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  contactPhone: text('contact_phone'),
  contactEmail: text('contact_email'),
  agreementRef: text('agreement_ref'),
  initialFee: numeric('initial_fee', { precision: 16, scale: 2 }).notNull().default('0.00'),
  royaltyPct: numeric('royalty_pct', { precision: 5, scale: 2 }).notNull().default('5.00'),
  marketingFeePct: numeric('marketing_fee_pct', { precision: 5, scale: 2 }).notNull().default('2.00'),
  status: text('status').notNull().default('active'), // applicant | active | suspended | terminated
  startDate: text('start_date'),
  endDate: text('end_date'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const franchiseRoyalties = pgTable('franchise_royalties', {
  id: serial('id').primaryKey(),
  partnerId: integer('partner_id').references(() => franchisePartners.id).notNull(),
  periodCode: text('period_code').notNull(),
  grossSalesBase: numeric('gross_sales_base', { precision: 16, scale: 2 }).notNull().default('0.00'),
  royaltyAmount: numeric('royalty_amount', { precision: 16, scale: 2 }).notNull().default('0.00'),
  marketingFeeAmount: numeric('marketing_fee_amount', { precision: 16, scale: 2 }).notNull().default('0.00'),
  totalDue: numeric('total_due', { precision: 16, scale: 2 }).notNull().default('0.00'),
  status: text('status').notNull().default('draft'), // draft | invoiced | paid
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const automationRules = pgTable('automation_rules', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  triggerType: text('trigger_type').notNull(), // low_stock | prime_cost_high | expiry_soon | waste_spike | approval_overdue
  thresholdValue: numeric('threshold_value', { precision: 14, scale: 2 }).notNull().default('0.00'),
  actionType: text('action_type').notNull().default('notification'), // notification | financial_alert | task_draft
  isEnabled: boolean('is_enabled').notNull().default(true),
  lastRunAt: timestamp('last_run_at'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const automationLogs = pgTable('automation_logs', {
  id: serial('id').primaryKey(),
  ruleId: integer('rule_id').references(() => automationRules.id).notNull(),
  status: text('status').notNull().default('success'), // success | skipped | error
  summary: text('summary').notNull(),
  itemsFlagged: integer('items_flagged').notNull().default(0),
  executedBy: integer('executed_by').references(() => users.id),
  executedAt: timestamp('executed_at').defaultNow().notNull(),
});

export const demandForecasts = pgTable('demand_forecasts', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  productId: integer('product_id').references(() => products.id),
  periodCode: text('period_code').notNull(),
  method: text('method').notNull().default('moving_average'), // moving_average | seasonal_manual
  historicalAvgQty: numeric('historical_avg_qty', { precision: 12, scale: 2 }).notNull().default('0.00'),
  forecastQty: numeric('forecast_qty', { precision: 12, scale: 2 }).notNull().default('0.00'),
  actualQty: numeric('actual_qty', { precision: 12, scale: 2 }),
  note: text('note'),
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const equipmentItems = pgTable('equipment_items', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id').references(() => companies.id).notNull(),
  outletId: integer('outlet_id').references(() => outlets.id),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull().default('espresso_machine'),
  status: text('status').notNull().default('operational'),
  lastServiceDate: text('last_service_date'),
  nextServiceDate: text('next_service_date'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const maintenanceTickets = pgTable('maintenance_tickets', {
  id: serial('id').primaryKey(),
  equipmentId: integer('equipment_id').references(() => equipmentItems.id).notNull(),
  ticketNumber: text('ticket_number').notNull().unique(),
  title: text('title').notNull(),
  severity: text('severity').notNull().default('medium'),
  status: text('status').notNull().default('open'),
  estimatedCost: numeric('estimated_cost', { precision: 14, scale: 2 }).notNull().default('0.00'),
  reportedBy: integer('reported_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
