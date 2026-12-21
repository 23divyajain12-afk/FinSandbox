import { describe, expect, it } from 'vitest';
import { computeWealthScore } from '../../src/engine/wealthScore';
import type { LocalProfile, SimResult } from '../../shared/types';

const baseProfile: LocalProfile = {
  monthlyIncomePaise: 6000000,
  monthlyExpensesPaise: 3500000,
  emergencyFundPaise: 21000000, // 6 months
  equityPaise: 40000000,
  debtPaise: 10000000,
  insuranceCoverPaise: 72000000, // 10x annual income
  goals: [],
};

describe('computeWealthScore', () => {
  it('produces a bounded score and band', () => {
    const r = computeWealthScore(baseProfile, {});
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(['Starting', 'Building', 'Steady', 'Resilient']).toContain(r.band);
    expect(r.version).toBe('wealth-v1');
  });

  it('rises when consistency sims improve', () => {
    const sims: Partial<Record<string, SimResult>> = {
      'upi-scam-v1': { challengeId: 'upi-scam-v1', score: 90, outcome: 'safe', dayKey: '2026-01-01', durationMs: 12000, completedAt: '' },
    };
    const r1 = computeWealthScore(baseProfile, {});
    const r2 = computeWealthScore(baseProfile, sims);
    expect(r2.pillars.consistency.score).toBeGreaterThan(r1.pillars.consistency.score);
  });

  it('penalizes high debt relative to income', () => {
    const highDebt = { ...baseProfile, debtPaise: 120000000 }; // 2x annual income
    const r = computeWealthScore(highDebt, {});
    expect(r.pillars.debt.score).toBeLessThan(computeWealthScore(baseProfile, {}).pillars.debt.score);
  });
});
