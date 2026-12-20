export type MvpTab =
  | 'dashboard'
  | 'pos'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'procurement'
  | 'warehouse'
  | 'production'
  | 'hr'
  | 'approvals'
  | 'finance'
  | 'accounting'
  | 'payroll'
  | 'crm'
  | 'roastery'
  | 'bi'
  | 'financial_control'
  | 'channels_training'
  | 'advanced_platform'
  | 'doc_analyzer'
  | 'admin';

export interface MvpOpsDashboardData {
  procurement: {
    activeSuppliers: number;
    pendingPr: number;
    openPo: number;
    totalCommittedSpend: number;
    flaggedInvoices: number;
  };
  inventory: {
    lowStockReorderCount: number;
    expiringBatches14d: number;
    quarantineBatches: number;
    inTransitTransfers: number;
  };
  productionQc: {
    activeProductionOrders: number;
    openNonConformances: number;
  };
  hrWorkforce: {
    activeEmployees: number;
    presentToday: number;
    pendingLeaves: number;
    contractsExpiringSoon: number;
  };
  operations: {
    pendingApprovals: number;
    openTasks: number;
    unreadNotifications: number;
    checklistsToday: number;
    checklistAvgPct: number;
  };
}


export interface MvpUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  roleCode: string;
  roleName: string;
  roleLevel: number;
  permissions: string[];
  allOutlets: boolean;
  hasApprovalPin: boolean;
}

export interface MvpCompany {
  id: number;
  code: string;
  name: string;
  legalName: string | null;
  npwp: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  timezone: string;
  taxIncluded: boolean;
}

export interface MvpOutlet {
  id: number;
  companyId: number;
  code: string;
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  openingHours: string;
  taxRatePercent: string;
  serviceChargePercent: string;
  openingCashDefault: string;
  maxCashierDiscountPct: string;
  receiptHeader: string | null;
  receiptFooter: string | null;
  status: 'active' | 'inactive' | 'maintenance';
}

export interface MvpCategory {
  id: number;
  code: string;
  name: string;
  description: string | null;
  sortOrder: number;
}

export interface MvpModifierOption {
  id: number;
  groupId: number;
  name: string;
  additionalPrice: string;
  isDefault: boolean;
  isAvailable: boolean;
}

export interface MvpModifierGroup {
  id: number;
  code: string;
  name: string;
  selectionType: 'single' | 'multiple';
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  options: MvpModifierOption[];
}

export interface MvpProduct {
  id: number;
  categoryId: number;
  categoryName: string;
  sku: string;
  name: string;
  productType: 'beverage' | 'food' | 'pastry' | 'snack' | 'beans' | 'merchandise';
  sellingPrice: string;
  description: string | null;
  isTaxable: boolean;
  isAvailable: boolean;
  status: 'active' | 'inactive';
  modifierGroupIds: number[];
  recipeId: number | null;
  activeRecipeVersionId: number | null;
  activeRecipeVersionNumber: number | null;
  recipeCost: string | null;
  isCostComplete: boolean;
  grossProfit: string | null;
  grossMarginPct: string | null;
  foodCostPct: string | null;
}

export interface MvpUom {
  id: number;
  code: string;
  name: string;
  dimension: string;
  factorToBase: string;
}

export interface MvpPaymentMethod {
  id: number;
  code: string;
  name: string;
  type: string;
  isCash: boolean;
  isActive: boolean;
}

export interface MvpTaxConfig {
  id: number;
  code: string;
  name: string;
  ratePercent: string;
  isActive: boolean;
}

export interface MvpDiscountConfig {
  id: number;
  code: string;
  name: string;
  type: 'percent' | 'fixed';
  value: string;
  maxAmount: string | null;
  requiresApproval: boolean;
  isActive: boolean;
}

export interface MvpIngredientCategory {
  id: number;
  code: string;
  name: string;
}

export interface MvpIngredient {
  id: number;
  categoryId: number;
  code: string;
  name: string;
  baseUomId: number;
  purchaseUomId: number;
  conversionFactor: string;
  minimumStock: string;
  standardCost: string | null;
  supplierRef: string | null;
  isActive: boolean;
}

export interface MvpCatalog {
  categories: MvpCategory[];
  products: MvpProduct[];
  modifierGroups: MvpModifierGroup[];
  uoms: MvpUom[];
  paymentMethods: MvpPaymentMethod[];
  taxes: MvpTaxConfig[];
  discounts: MvpDiscountConfig[];
  ingredientCategories: MvpIngredientCategory[];
  ingredients: MvpIngredient[];
}

export interface MvpShift {
  id: number;
  shiftNumber: string;
  outletId: number;
  userId: number;
  cashierName?: string;
  outletName?: string;
  status: 'open' | 'closed';
  openingCash: string;
  cashSales: string;
  nonCashSales: string;
  cashIn: string;
  cashOut: string;
  refundCash: string;
  expectedCash: string;
  actualCash: string | null;
  cashVariance: string | null;
  varianceNote: string | null;
  openedAt: string;
  closedAt: string | null;
}

export interface MvpCashMovement {
  id: number;
  outletId: number;
  shiftId: number | null;
  type: 'cash_in' | 'cash_out';
  amount: string;
  category: string;
  reason: string;
  createdAt: string;
}

export interface MvpOrderItem {
  id: number;
  productId: number;
  productSkuSnapshot: string;
  productNameSnapshot: string;
  categoryNameSnapshot: string;
  quantity: string;
  unitPriceSnapshot: string;
  modifiersTotal: string;
  lineTotal: string;
  unitCostSnapshot: string | null;
  isCostComplete: boolean;
  notes: string | null;
}

export interface MvpOrderPayment {
  id: number;
  paymentCodeSnapshot: string;
  paymentNameSnapshot: string;
  amount: string;
  amountTendered: string;
  changeAmount: string;
  referenceNo: string | null;
  status: string;
}

export interface MvpOrder {
  id: number;
  clientUuid: string;
  orderNumber: string;
  outletId: number;
  outletName?: string;
  cashierName?: string;
  customerName: string | null;
  notes: string | null;
  orderStatus: string;
  paymentStatus: string;
  channel?: string;
  subtotal: string;
  discountAmount: string;
  discountCode: string | null;
  taxRatePercent: string;
  taxAmount: string;
  grandTotal: string;
  totalRecipeCost: string | null;
  isCostComplete: boolean;
  isOfflineOrigin: boolean;
  syncStatus: string;
  conflictNote: string | null;
  voidReason: string | null;
  refundReason: string | null;
  businessDate: string;
  createdAt: string;
  items: MvpOrderItem[];
  payments: MvpOrderPayment[];
}

export interface MvpCostingItem {
  productId: number;
  sku: string;
  name: string;
  categoryName: string;
  sellingPrice: number;
  recipeVersion: string | null;
  recipeCost: number | null;
  isCostComplete: boolean;
  grossProfit: number | null;
  grossMarginPct: number | null;
  foodCostPct: number | null;
}

export interface MvpRecipeVersionLine {
  id: number;
  ingredientId: number;
  ingredientName: string;
  ingredientCode: string;
  quantity: string;
  uomId: number;
  uomCode: string;
  baseQuantity: string;
  unitCost: number | null;
  lineCost: number | null;
}

export interface MvpRecipeVersion {
  id: number;
  versionNumber: number;
  effectiveDate: string;
  yieldQty: string;
  standardPortion: string;
  prepTimeSeconds: number;
  instructions: string | null;
  estimatedCost: string | null;
  isCostComplete: boolean;
  status: string;
  ingredients: MvpRecipeVersionLine[];
}

export interface MvpRecipe {
  id: number;
  productId: number;
  code: string;
  name: string;
  productName: string;
  productSku: string;
  sellingPrice: number;
  recipeCost: number | null;
  isCostComplete: boolean;
  grossProfit: number | null;
  grossMarginPct: number | null;
  foodCostPct: number | null;
  activeVersion: MvpRecipeVersion | null;
  versions: MvpRecipeVersion[];
}

export interface MvpInventoryBalance {
  ingredientId: number;
  code: string;
  name: string;
  uomCode: string;
  baseUomId: number;
  currentQty: number;
  minimumStock: number;
  isLowStock: boolean;
  standardCost: number | null;
  stockValue: number | null;
}

export interface MvpLedgerEntry {
  id: number;
  ingredientName: string;
  ingredientCode: string;
  uomCode: string;
  transactionType: string;
  qtyDelta: string;
  balanceBefore: string;
  balanceAfter: string;
  refType: string;
  refId: string;
  reason: string | null;
  recordedByName: string;
  createdAt: string;
}

export interface MvpWasteRecord {
  id: number;
  ingredientName: string;
  quantity: string;
  uomCode: string;
  baseQuantity: string;
  estimatedValue: string | null;
  reason: string;
  notes: string | null;
  wasteDate: string;
  recordedByName: string;
  createdAt: string;
}

export interface MvpStockCountItem {
  id: number;
  ingredientId: number;
  ingredientName: string;
  uomCode: string;
  systemQty: string;
  physicalQty: string;
  varianceQty: string;
  varianceValue: string | null;
}

export interface MvpStockCount {
  id: number;
  countNumber: string;
  status: 'draft' | 'finalized';
  notes: string | null;
  createdAt: string;
  finalizedAt: string | null;
  items: MvpStockCountItem[];
}

export interface MvpFinanceSummary {
  outletId: number;
  businessDate: string;
  orderCount: number;
  grossSales: number;
  discountTotal: number;
  taxTotal: number;
  refundTotal: number;
  voidTotal: number;
  netSales: number;
  cashSales: number;
  nonCashSales: number;
  cashIn: number;
  cashOut: number;
  openingCashTotal: number;
  expectedCash: number;
  wasteValue: number;
  paymentBreakdown: { name: string; amount: number }[];
}

export interface MvpDailyClosing {
  id: number;
  businessDate: string;
  orderCount: number;
  netSales: string;
  expectedCash: string;
  actualCash: string;
  cashVariance: string;
  wasteValue: string;
  notes: string | null;
  createdAt: string;
}

export interface MvpDashboardComparison {
  prevPeriod: { startDate: string; endDate: string; days: number };
  netSales: number;
  transactionCount: number;
  avgOrderValue: number;
  grossProfit: number | null;
  grossMarginPct: number | null;
  wasteValue: number;
  deltas: {
    netSalesPct: number | null;
    transactionCountPct: number | null;
    avgOrderValuePct: number | null;
    grossProfitPct: number | null;
    grossMarginDiffPts: number | null;
    wasteValuePct: number | null;
  };
}

export interface MvpDashboardData {
  empty: boolean;
  period?: { startDate: string; endDate: string };
  comparison?: MvpDashboardComparison;
  kpis: {
    grossSales: number;
    discountTotal: number;
    taxTotal: number;
    netSales: number;
    transactionCount: number;
    avgOrderValue: number;
    totalCogs: number | null;
    grossProfit: number | null;
    grossMarginPct: number | null;
    foodCostPct: number | null;
    isCostComplete: boolean;
    expectedCash: number;
    openShiftCount: number;
    totalCashVariance: number;
    stockValue: number;
    lowStockCount: number;
    wasteValue: number;
  } | null;
  lowStockAlerts?: { ingredientName: string; currentQty: number; minimumStock: number; outletId: number }[];
  topProducts?: { name: string; sku: string; qty: number; revenue: number }[];
  categorySales?: { name: string; revenue: number }[];
  paymentBreakdown?: { name: string; amount: number }[];
  outletSales?: { outletId: number; name: string; orders: number; netSales: number }[];
  channelSales?: { channel: string; revenue: number; orders: number }[];
  dailyTrend?: {
    date: string;
    netSales: number;
    orders: number;
    cogs?: number | null;
    grossProfit?: number | null;
  }[];
}

export interface OfflineOrderPayload {
  clientUuid: string;
  outletId: number;
  shiftId: number | null;
  customerName?: string;
  notes?: string;
  discountCode?: string | null;
  discountAmount?: number;
  discountReason?: string;
  paymentMethodId: number;
  amountTendered: number;
  referenceNo?: string;
  isOfflineOrigin: true;
  clientCreatedAt: string;
  items: {
    productId: number;
    quantity: number;
    modifierOptionIds: number[];
    notes?: string;
    clientUnitPrice: number;
  }[];
  // Local display snapshot for receipt/queue inspection
  displaySummary: {
    outletName: string;
    paymentName: string;
    grandTotal: number;
    itemCount: number;
  };
}

export interface OfflineQueueItem {
  clientUuid: string;
  status: 'pending' | 'synced' | 'failed';
  createdAt: string;
  lastError: string | null;
  orderNumber: string | null;
  conflicts: string[];
  attempts: number;
  payload: OfflineOrderPayload;
}
