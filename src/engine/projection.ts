import type { ProjectionPoint, TimeTravelInput, TimeTravelResult, TimeTravelWarning } from '@shared/types';
import { roundPaise } from './money';

function realValue(nominalPaise: number, inflationBps: number, years: number): number {
  const rate = inflationBps / 10000;
  return nominalPaise / Math.pow(1 + rate, years);
}

/**
 * Deterministic projection. Monthly compounding for SIP; inflation applied annually to express real value.
 * All inputs/outputs in paise/bps.
 */
export function projectTimeTravel(input: TimeTravelInput): TimeTravelResult {
  const {
    monthlyIncomePaise, monthlyExpensesPaise, currentSavingsPaise,
    monthlySipPaise, expectedReturnBps, inflationBps, horizonYears,
  } = input;
  const monthlySurplusPaise = monthlyIncomePaise - monthlyExpensesPaise;
  const warnings: TimeTravelWarning[] = [];
  if (monthlySipPaise > monthlySurplusPaise) warnings.push('SIP_EXCEEDS_SURPLUS');
  if (expectedReturnBps < inflationBps) warnings.push('RETURN_BELOW_INFLATION');

  const monthlyRate = expectedReturnBps / 10000 / 12;
  let balance = currentSavingsPaise;
  let invested = currentSavingsPaise;
  const points: ProjectionPoint[] = [
    { year: 0, investedPaise: roundPaise(invested), nominalPaise: roundPaise(balance), realPaise: roundPaise(balance) },
  ];

  for (let year = 1; year <= Math.max(0, horizonYears); year++) {
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + monthlyRate) + monthlySipPaise;
      invested += monthlySipPaise;
    }
    points.push({
      year,
      investedPaise: roundPaise(invested),
      nominalPaise: roundPaise(balance),
      realPaise: roundPaise(realValue(balance, inflationBps, year)),
    });
  }

  const last = points[points.length - 1]!;
  return {
    points,
    finalNominalPaise: last.nominalPaise,
    finalRealPaise: last.realPaise,
    totalInvestedPaise: last.investedPaise,
    monthlySurplusPaise,
    warnings,
  };
}
