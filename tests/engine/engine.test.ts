import { describe, expect, it } from 'vitest';
import { emi } from '../../src/engine/emi';
import { sipFutureValue } from '../../src/engine/sip';
import { projectTimeTravel } from '../../src/engine/projection';

describe('emi', () => {
  it('computes a standard EMI deterministically', () => {
    const r = emi(10000000, 1000, 12); // ₹1,00,000 at 10% for 12 months
    expect(r.emiPaise).toBe(879159); // ~₹8,791.59
    expect(r.totalPaymentPaise).toBe(r.emiPaise * 12);
    expect(r.totalInterestPaise).toBe(r.totalPaymentPaise - 10000000);
  });

  it('handles zero interest', () => {
    const r = emi(120000, 0, 12);
    expect(r.emiPaise).toBe(10000);
    expect(r.totalInterestPaise).toBe(0);
  });
});

describe('sipFutureValue', () => {
  it('computes monthly SIP future value', () => {
    const r = sipFutureValue(1000000, 1200, 12); // ₹10,000/mo, 12%, 1 year
    expect(r.investedPaise).toBe(12000000);
    expect(r.valuePaise).toBeGreaterThan(r.investedPaise);
    // known approx for this formula: ~₹12,80,932 (paise)
    expect(r.valuePaise).toBeGreaterThan(12700000);
    expect(r.valuePaise).toBeLessThan(12950000);
  });
});

describe('projectTimeTravel', () => {
  it('returns deterministic points and warnings', () => {
    const r = projectTimeTravel({
      monthlyIncomePaise: 6000000,
      monthlyExpensesPaise: 3500000,
      currentSavingsPaise: 10000000,
      monthlySipPaise: 2500000,
      expectedReturnBps: 1200,
      inflationBps: 600,
      horizonYears: 5,
    });
    expect(r.points).toHaveLength(6);
    expect(r.points[0]!.year).toBe(0);
    expect(r.points[5]!.year).toBe(5);
    expect(r.finalNominalPaise).toBeGreaterThan(r.totalInvestedPaise);
    expect(r.finalRealPaise).toBeLessThan(r.finalNominalPaise);
    expect(r.warnings).toEqual([]);
  });

  it('warns when SIP exceeds surplus and return below inflation', () => {
    const r = projectTimeTravel({
      monthlyIncomePaise: 3000000,
      monthlyExpensesPaise: 2800000,
      currentSavingsPaise: 0,
      monthlySipPaise: 500000,
      expectedReturnBps: 500,
      inflationBps: 600,
      horizonYears: 2,
    });
    expect(r.warnings).toContain('SIP_EXCEEDS_SURPLUS');
    expect(r.warnings).toContain('RETURN_BELOW_INFLATION');
  });
});
