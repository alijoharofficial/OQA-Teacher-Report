import { scoringConfig, type ScoringConfig } from './config';
import type { DeductionTier, MonthToDate } from './score';
import { formatPkr } from './time';

/** Plain-English copy for the monthly salary deduction, shared by every place that shows it. */

export const monthlyRuleSentence =
  'Your monthly score is the average of all your classes this month. One deduction is taken from your total salary based on that score.';

export function safeThreshold(config: ScoringConfig = scoringConfig): number {
  return Math.max(...config.monthlyDeductionTiers.map((t) => t.below));
}

export function deductionTone(tier: DeductionTier | null): 'success' | 'warning' | 'danger' {
  if (!tier || tier.deductPKR === 0) return 'success';
  return tier.deductPKR <= 500 ? 'warning' : 'danger';
}

export function deductionHeadline(tier: DeductionTier | null): string {
  if (!tier || tier.deductPKR === 0) return 'No deduction this month';
  return `−${formatPkr(tier.deductPKR)} from salary if the month ended now`;
}

/** "0.38 above the −500 tier" or "Raise your average to 3.50 to drop to −500". */
export function deductionHint(tier: DeductionTier | null): string | null {
  if (!tier) return null;
  if (tier.deductPKR === 0)
    return tier.pointsToNextTier !== null && tier.nextTierDeductPKR !== null
      ? `${tier.pointsToNextTier.toFixed(2)} above the −${formatPkr(tier.nextTierDeductPKR).replace(' PKR', '')} tier`
      : null;
  if (tier.improveAt === null) return null;
  return tier.improveDeductPKR
    ? `Raise your average to ${tier.improveAt.toFixed(2)} to drop to −${formatPkr(tier.improveDeductPKR).replace(' PKR', '')}`
    : `Raise your average to ${tier.improveAt.toFixed(2)} to avoid any deduction`;
}

/** "Impact on this month: average now 3.86 → −500 PKR from salary." */
export function impactLine(mtd: MonthToDate): string {
  if (mtd.average === null) return 'Impact on this month: no scored classes yet.';
  const pkr = mtd.tier?.deductPKR ?? 0;
  return `Impact on this month: average now ${mtd.average.toFixed(2)} → ${
    pkr ? `−${formatPkr(pkr)} from salary` : 'no deduction'
  }.`;
}
