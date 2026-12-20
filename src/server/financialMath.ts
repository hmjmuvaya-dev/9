/**
 * Pure, deterministic financial, operational, forecasting & franchise math helpers.
 * All monetary outputs are rounded to 2 decimal places (IDR).
 */

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calcGrossMarginPct(netSales: number, cogs: number): number {
  if (netSales <= 0) return 0;
  return round2(((netSales - cogs) / netSales) * 100);
}

export function calcPrimeCostPct(netSales: number, cogs: number, laborCost: number): number {
  if (netSales <= 0) return 0;
  return round2(((cogs + laborCost) / netSales) * 100);
}

export function calcLaborRatioPct(netSales: number, laborCost: number): number {
  if (netSales <= 0) return 0;
  return round2((laborCost / netSales) * 100);
}

/**
 * Break-even revenue = Fixed Costs / Contribution Margin Ratio
 * where Contribution Margin Ratio = (Net Sales - Variable Costs) / Net Sales
 */
export function calcBreakEvenRevenue(fixedOpex: number, contributionMarginPct: number): number {
  if (fixedOpex <= 0 || contributionMarginPct <= 0) return 0;
  return round2(fixedOpex / (contributionMarginPct / 100));
}

export function isJournalBalanced(
  lines: { debit: number; credit: number }[],
  tolerance = 0.01
): { balanced: boolean; totalDebit: number; totalCredit: number; diff: number } {
  const totalDebit = round2(lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0));
  const totalCredit = round2(lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0));
  const diff = round2(Math.abs(totalDebit - totalCredit));
  return {
    balanced: lines.length >= 2 && totalDebit > 0 && diff <= tolerance,
    totalDebit,
    totalCredit,
    diff,
  };
}

export function calcChannelNetRevenue(
  grossAmount: number,
  commissionPct: number
): { commissionAmount: number; netRevenue: number } {
  const commissionAmount = round2(grossAmount * (Math.max(0, commissionPct) / 100));
  return {
    commissionAmount,
    netRevenue: round2(grossAmount - commissionAmount),
  };
}

export function calcServiceChargeSplit(
  totalCollected: number,
  employeeCount: number
): { amountPerEmployee: number; remainder: number } {
  if (totalCollected <= 0 || employeeCount <= 0) {
    return { amountPerEmployee: 0, remainder: 0 };
  }
  const perEmp = Math.floor((totalCollected / employeeCount) * 100) / 100;
  const remainder = round2(totalCollected - perEmp * employeeCount);
  return { amountPerEmployee: round2(perEmp), remainder };
}

export function calcLoyaltyPointsEarned(
  netSpendIdr: number,
  spendPerPointIdr: number,
  tierMultiplier = 1
): number {
  if (netSpendIdr <= 0 || spendPerPointIdr <= 0) return 0;
  return Math.max(0, Math.floor((netSpendIdr / spendPerPointIdr) * Math.max(1, tierMultiplier)));
}

export function calcFranchiseRoyalty(
  grossSalesBase: number,
  royaltyPct: number,
  marketingFeePct: number
): { royaltyAmount: number; marketingFeeAmount: number; totalDue: number } {
  const base = Math.max(0, grossSalesBase);
  const royaltyAmount = round2(base * (Math.max(0, royaltyPct) / 100));
  const marketingFeeAmount = round2(base * (Math.max(0, marketingFeePct) / 100));
  return {
    royaltyAmount,
    marketingFeeAmount,
    totalDue: round2(royaltyAmount + marketingFeeAmount),
  };
}

export function calcMovingAverageForecast(series: number[], growthFactor = 1): number {
  const valid = series.filter((n) => Number.isFinite(n) && n >= 0);
  if (valid.length === 0) return 0;
  const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
  return round2(avg * Math.max(0, growthFactor));
}

export function calcReorderSuggestion(input: {
  currentStock: number;
  minStock: number;
  maxStock: number;
  dailyConsumption: number;
  leadTimeDays: number;
}): { reorderPoint: number; shouldReorder: boolean; suggestedQty: number } {
  const safety = Math.max(0, input.minStock);
  const leadDemand = Math.max(0, input.dailyConsumption) * Math.max(0, input.leadTimeDays);
  const reorderPoint = round2(Math.max(safety, safety * 0.5 + leadDemand));
  const targetMax = input.maxStock > reorderPoint ? input.maxStock : reorderPoint * 1.5;
  const shouldReorder = input.currentStock <= reorderPoint;
  const suggestedQty = shouldReorder ? round2(Math.max(0, targetMax - input.currentStock)) : 0;
  return { reorderPoint, shouldReorder, suggestedQty };
}
