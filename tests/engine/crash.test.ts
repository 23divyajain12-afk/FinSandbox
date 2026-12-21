import { describe, expect, it } from 'vitest';
import { runCrash } from '../../src/engine/crash';

const scenario = {
  id: 'crash-2020-like',
  title: 'Sharp market drop',
  equityDrawdownBps: 3500,
  recoveryMonths: 10,
  months: 12,
};

describe('runCrash', () => {
  it('scores holding through a crash higher than panic selling', () => {
    const hold = runCrash(scenario, [], 100000000, 0.6);
    const sell = runCrash(scenario, [{ month: 1, action: 'sell' }], 100000000, 0.6);
    expect(hold.score).toBeGreaterThanOrEqual(sell.score);
    expect(sell.lessonKey).toBe('panic_sell_locks_loss');
  });

  it('is deterministic: same inputs give same result', () => {
    const a = runCrash(scenario, [{ month: 3, action: 'rebalance' }], 100000000, 0.6);
    const b = runCrash(scenario, [{ month: 3, action: 'rebalance' }], 100000000, 0.6);
    expect(a).toEqual(b);
  });
});
