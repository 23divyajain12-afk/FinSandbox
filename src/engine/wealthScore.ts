import type { LocalProfile, SimResult, WealthScoreResult, PillarId } from '@shared/types';
import { clamp, pct } from './money';

function scoreLiquidity(profile: LocalProfile): number {
  const monthlyExpenses = Math.max(1, profile.monthlyExpensesPaise);
  const months = profile.emergencyFundPaise / monthlyExpenses;
  // 0 months => 0, 6+ months => 100
  return Math.round(clamp((months / 6) * 100, 0, 100));
}

function scoreProtection(profile: LocalProfile): number {
  const annualIncome = Math.max(1, profile.monthlyIncomePaise * 12);
  const coverRatio = profile.insuranceCoverPaise / annualIncome;
  // 10x annual income => 100
  return Math.round(clamp((coverRatio / 10) * 100, 0, 100));
}

function scoreDiversification(profile: LocalProfile): number {
  const total = profile.emergencyFundPaise + profile.equityPaise + Math.max(0, profile.debtPaise);
  if (total <= 0) return 0;
  const cash = profile.emergencyFundPaise / total;
  const equity = profile.equityPaise / total;
  // reward having both cash and equity; penalize all-in-one
  const balance = 1 - Math.abs(cash - 0.4) - Math.abs(equity - 0.5);
  return Math.round(clamp(balance * 120, 0, 100));
}

function scoreDebt(profile: LocalProfile): number {
  const income = Math.max(1, profile.monthlyIncomePaise);
  const ratio = profile.debtPaise / (income * 12); // debt to annual income
  // 0 => 100, 1.5+ => 0
  return Math.round(clamp((1 - ratio / 1.5) * 100, 0, 100));
}

function scoreConsistency(sims: Partial<Record<string, SimResult>>): number {
  const vals = Object.values(sims).filter(Boolean) as SimResult[];
  if (vals.length === 0) return 30; // neutral starting point
  const avg = vals.reduce((a, s) => a + s.score, 0) / vals.length;
  return Math.round(clamp(avg, 0, 100));
}

export function computeWealthScore(
  profile: LocalProfile,
  sims: Partial<Record<string, SimResult>>,
): WealthScoreResult {
  const pillars: Record<PillarId, { score: number; weight: number }> = {
    liquidity: { score: scoreLiquidity(profile), weight: 0.25 },
    protection: { score: scoreProtection(profile), weight: 0.2 },
    diversification: { score: scoreDiversification(profile), weight: 0.2 },
    debt: { score: scoreDebt(profile), weight: 0.2 },
    consistency: { score: scoreConsistency(sims), weight: 0.15 },
  };
  const total = (Object.values(pillars) as { score: number; weight: number }[]).reduce(
    (sum, p) => sum + p.score * p.weight,
    0,
  );
  const score = Math.round(clamp(total, 0, 100));
  const band = score < 35 ? 'Starting' : score < 60 ? 'Building' : score < 80 ? 'Steady' : 'Resilient';
  return { version: 'wealth-v1', score, band, pillars };
}
