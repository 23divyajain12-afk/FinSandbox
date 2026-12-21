import type { Paise } from '@shared/types';

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function roundPaise(value: number): Paise {
  return Math.round(value);
}

export function toRupees(paise: Paise): number {
  return paise / 100;
}

export function fromRupees(rupees: number): Paise {
  return roundPaise(rupees * 100);
}

export function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return numerator / denominator;
}
