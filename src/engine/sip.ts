import type { Paise } from '@shared/types';
import { roundPaise } from './money';

export interface SipResult {
  investedPaise: Paise;
  valuePaise: Paise;
  gainsPaise: Paise;
}

/** Monthly SIP future value. annualReturnBps: 1200 = 12%. */
export function sipFutureValue(monthlyPaise: Paise, annualReturnBps: number, months: number): SipResult {
  if (months <= 0 || monthlyPaise <= 0) return { investedPaise: 0, valuePaise: 0, gainsPaise: 0 };
  const i = annualReturnBps / 10000 / 12;
  let value: number;
  if (i === 0) {
    value = monthlyPaise * months;
  } else {
    value = monthlyPaise * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
  }
  const investedPaise = monthlyPaise * months;
  const valuePaise = roundPaise(value);
  return { investedPaise, valuePaise, gainsPaise: valuePaise - investedPaise };
}
