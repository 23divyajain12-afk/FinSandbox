import type { Paise } from '@shared/types';
import { roundPaise } from './money';

export interface EmiResult {
  emiPaise: Paise;
  totalInterestPaise: Paise;
  totalPaymentPaise: Paise;
}

/** Deterministic EMI. annualRateBps: 100 bps = 1%. */
export function emi(principalPaise: Paise, annualRateBps: number, months: number): EmiResult {
  if (months <= 0 || principalPaise <= 0) return { emiPaise: 0, totalInterestPaise: 0, totalPaymentPaise: 0 };
  const r = annualRateBps / 10000 / 12;
  let emiPaise: Paise;
  if (r === 0) {
    emiPaise = roundPaise(principalPaise / months);
  } else {
    const pow = Math.pow(1 + r, months);
    emiPaise = roundPaise((principalPaise * r * pow) / (pow - 1));
  }
  const totalPaymentPaise = emiPaise * months;
  return {
    emiPaise,
    totalPaymentPaise,
    totalInterestPaise: totalPaymentPaise - principalPaise,
  };
}
