import { describe, expect, it } from 'vitest';
import upiScenarios from '../../src/data/upiScenarios.json';
import finePrintCases from '../../src/data/finePrintCases.json';

describe('bundled micro-sim fixtures', () => {
  it('provides the fields used by the UPI simulation screen', () => {
    for (const scenario of upiScenarios) {
      expect(scenario.channel).toEqual(expect.any(String));
      expect(scenario.messageLines.length).toBeGreaterThan(0);
      expect(scenario.clues.length).toBeGreaterThan(0);
      for (const clue of scenario.clues) {
        expect(scenario.messageLines.join('\n')).toContain(clue.label);
      }
    }
  });

  it('provides the fields used by the fine-print simulation screen', () => {
    for (const scenario of finePrintCases) {
      expect(scenario.headlineCostPaise).toEqual(expect.any(Number));
      expect(scenario.clauses.length).toBeGreaterThan(0);
      expect(scenario.clauses.every((clause) => typeof clause.text === 'string')).toBe(true);
    }
  });
});
