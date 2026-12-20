import { describe, expect, it } from 'vitest';
import {
  calcBreakEvenRevenue,
  calcChannelNetRevenue,
  calcFranchiseRoyalty,
  calcGrossMarginPct,
  calcLaborRatioPct,
  calcLoyaltyPointsEarned,
  calcMovingAverageForecast,
  calcPrimeCostPct,
  calcReorderSuggestion,
  calcServiceChargeSplit,
  isJournalBalanced,
} from '../financialMath.ts';

describe('Financial & Operational Math (Stages 4–5)', () => {
  it('computes gross margin, labor ratio, and prime cost accurately', () => {
    expect(calcGrossMarginPct(10_000_000, 3_000_000)).toBe(70);
    expect(calcLaborRatioPct(10_000_000, 2_200_000)).toBe(22);
    expect(calcPrimeCostPct(10_000_000, 3_000_000, 2_200_000)).toBe(52);
    expect(calcGrossMarginPct(0, 500_000)).toBe(0);
  });

  it('computes break-even revenue cleanly', () => {
    expect(calcBreakEvenRevenue(32_500_000, 65)).toBe(50_000_000);
    expect(calcBreakEvenRevenue(0, 65)).toBe(0);
    expect(calcBreakEvenRevenue(10_000_000, 0)).toBe(0);
  });

  it('validates double-entry journal balance strictly', () => {
    expect(isJournalBalanced([{ debit: 150_000, credit: 0 }, { debit: 0, credit: 150_000 }]).balanced).toBe(true);
    expect(isJournalBalanced([{ debit: 150_000, credit: 0 }, { debit: 0, credit: 140_000 }]).balanced).toBe(false);
    expect(isJournalBalanced([{ debit: 0, credit: 0 }]).balanced).toBe(false);
  });

  it('calculates delivery channel commission and net revenue', () => {
    const res = calcChannelNetRevenue(35_000, 20);
    expect(res.commissionAmount).toBe(7_000);
    expect(res.netRevenue).toBe(28_000);
  });

  it('splits service charge pool safely without over-distributing', () => {
    const res = calcServiceChargeSplit(1_000_000, 3);
    expect(res.amountPerEmployee).toBe(333_333.33);
    expect(res.remainder).toBe(0.01);
  });

  it('computes loyalty points earned with tier multiplier', () => {
    expect(calcLoyaltyPointsEarned(100_000, 10_000, 1)).toBe(10);
    expect(calcLoyaltyPointsEarned(100_000, 10_000, 1.5)).toBe(15);
    expect(calcLoyaltyPointsEarned(0, 10_000, 2)).toBe(0);
  });

  it('computes franchise royalty and marketing fees accurately', () => {
    const res = calcFranchiseRoyalty(200_000_000, 5, 2);
    expect(res.royaltyAmount).toBe(10_000_000);
    expect(res.marketingFeeAmount).toBe(4_000_000);
    expect(res.totalDue).toBe(14_000_000);
  });

  it('generates moving average demand forecast and reorder suggestion', () => {
    expect(calcMovingAverageForecast([100, 120, 140], 1.1)).toBe(132);
    const reorder = calcReorderSuggestion({
      currentStock: 10,
      minStock: 20,
      maxStock: 60,
      dailyConsumption: 5,
      leadTimeDays: 3,
    });
    expect(reorder.shouldReorder).toBe(true);
    expect(reorder.reorderPoint).toBe(25);
    expect(reorder.suggestedQty).toBe(50);
  });
});
