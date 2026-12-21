import type { ChallengeId, SimResult } from '@shared/types';
import { clamp } from './money';

export type MicroSimKind = 'upi-scam' | 'fine-print';

export function scoreMicroSim(
  kind: MicroSimKind,
  correct: boolean,
  secondsTaken: number,
  dayKey: string,
  completedAt: string,
): SimResult {
  const challengeId: ChallengeId = kind === 'upi-scam' ? 'upi-scam-v1' : 'fine-print-v1';
  const speedBonus = correct ? clamp(Math.round((60 - clamp(secondsTaken, 0, 60)) / 6), 0, 10) : 0;
  const score = correct ? clamp(70 + speedBonus, 0, 100) : 15;
  return {
    challengeId,
    score,
    outcome: correct ? (score >= 85 ? 'safe' : 'caution') : 'loss',
    dayKey,
    durationMs: Math.round(secondsTaken * 1000),
    completedAt,
  };
}

/** Deterministic daily pick based on a YYYY-MM-DD day key. */
export function pickDaily<T>(items: T[], dayKey: string): T {
  if (items.length === 0) throw new Error('No scenarios');
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  return items[hash % items.length]!;
}
