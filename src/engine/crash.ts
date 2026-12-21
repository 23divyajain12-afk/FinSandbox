import type { CrashAction, CrashDecision, CrashResult, Paise } from '@shared/types';
import { clamp, roundPaise } from './money';

export interface CrashScenario {
  id: string;
  title: string;
  equityDrawdownBps: number; // e.g. 3500 = -35%
  recoveryMonths: number;
  months: number;
}

const MONTHLY_DEBT_BPS = 600 / 12; // 6% annual debt proxy

/**
 * Deterministic 60s crash panic simulation.
 * Month 0 applies the drawdown to the equity sleeve. For each later month the
 * user's decision is applied at the start of the month, then the market moves:
 * equity recovers linearly to its pre-crash level over `recoveryMonths`; debt
 * grows at a small fixed proxy rate. The baseline is "hold everything".
 */
export function runCrash(
  scenario: CrashScenario,
  decisions: CrashDecision[],
  initialCorpusPaise: Paise,
  equityPct: number, // 0..1
): CrashResult {
  const eqPct = clamp(equityPct, 0, 1);
  const initialEquity = initialCorpusPaise * eqPct;
  const initialDebt = initialCorpusPaise * (1 - eqPct);
  const shockFactor = 1 - scenario.equityDrawdownBps / 10000;
  const recoveryPerMonthBps = scenario.recoveryMonths > 0 ? scenario.equityDrawdownBps / scenario.recoveryMonths : 0;

  let equity = initialEquity * shockFactor;
  let debt = initialDebt;
  let soldAtLoss = false;

  const byMonth = new Map<number, CrashAction>();
  for (const d of decisions) byMonth.set(d.month, d.action);

  for (let month = 1; month <= scenario.months; month++) {
    const action = byMonth.get(month) ?? 'hold';
    if (action === 'sell' && equity > 0) {
      debt += equity;
      equity = 0;
      soldAtLoss = true;
    } else if (action === 'rebalance' && !soldAtLoss && equity + debt > 0) {
      const total = equity + debt;
      equity = total * eqPct;
      debt = total * (1 - eqPct);
    }
    // Market move for the month: recovery return on equity, fixed proxy on debt.
    const recoveryBps = month <= scenario.recoveryMonths ? recoveryPerMonthBps : 0;
    equity = equity * (1 + recoveryBps / 10000);
    debt = debt * (1 + MONTHLY_DEBT_BPS / 10000);
  }

  // Baseline: hold through everything.
  let baselineEquity = initialEquity * shockFactor;
  let baselineDebt = initialDebt;
  for (let month = 1; month <= scenario.months; month++) {
    const recoveryBps = month <= scenario.recoveryMonths ? recoveryPerMonthBps : 0;
    baselineEquity = baselineEquity * (1 + recoveryBps / 10000);
    baselineDebt = baselineDebt * (1 + MONTHLY_DEBT_BPS / 10000);
  }

  const ending = roundPaise(equity + debt);
  const baseline = roundPaise(baselineEquity + baselineDebt);
  const ratio = baseline <= 0 ? 0 : ending / baseline;
  let score = Math.round(clamp(ratio * 100, 0, 100));
  if (soldAtLoss) score = Math.min(score, 45);
  const lessonKey = soldAtLoss
    ? 'panic_sell_locks_loss'
    : score >= 85
      ? 'stayed_the_course'
      : 'mixed_recovery';

  return { score, endingValuePaise: ending, baselineValuePaise: baseline, decisions, lessonKey };
}
