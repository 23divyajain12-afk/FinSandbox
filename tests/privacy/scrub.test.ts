import { describe, expect, it } from 'vitest';
import { redactPii, looksLikePii, scrubMentorRequest, scrubSchemesRequest, bandMonthlyIncome, bandSurplus } from '../../shared/privacy/scrub';

describe('PII scrubber', () => {
  it('redacts common Indian PII patterns', () => {
    const r = redactPii('Call me at +919876543210 or test@example.com PAN ABCDE1234F UPI name@ok aadhaar 1234 5678 9012 IFSC HDFC0001234 OTP 123456');
    expect(r.text).not.toContain('9876543210');
    expect(r.text).not.toContain('test@example.com');
    expect(r.text).not.toContain('ABCDE1234F');
    expect(r.text).toContain('[REDACTED_');
    expect(Object.keys(r.redactions).length).toBeGreaterThan(0);
  });

  it('detects PII-like strings', () => {
    expect(looksLikePii('person@gmail.com')).toBe(true);
    expect(looksLikePii('ABCDE1234F')).toBe(true);
    expect(looksLikePii('MoneyMentor_21')).toBe(false);
  });

  it('scrubs mentor request to allowlisted/banded fields only', () => {
    const result = scrubMentorRequest({
      language: 'en-IN',
      question: 'My PAN is ABCDE1234F, how should I invest?',
      nickname: 'Ravi',
      city: 'Pune',
      context: { ageBand: '25-34', incomeBand: '50k-1l', surplusBand: '15k-50k', wealthScore: 62, topGap: 'liquidity' },
    });
    expect(result.value.question).not.toContain('ABCDE1234F');
    expect((result.value as any).nickname).toBeUndefined();
    expect((result.value as any).city).toBeUndefined();
    expect(result.value.context.incomeBand).toBe('50k-1l');
    expect(result.report.droppedFields).toContain('nickname');
  });

  it('scrubs schemes request and drops freeform/local fields', () => {
    const result = scrubSchemesRequest({
      language: 'en-IN',
      query: 'tax saving for 9876543210',
      profile: { ageBand: '25-34', occupation: 'salaried', annualIncomeBand: '5k-15k' as any, city: 'Delhi' },
    });
    expect(result.value.query).not.toContain('9876543210');
    expect((result.value.profile as any).city).toBeUndefined();
    expect(result.report.droppedFields).toContain('city');
  });

  it('bands income and surplus', () => {
    expect(bandMonthlyIncome(6000000)).toBe('50k-1l');
    expect(bandSurplus(6000000, 3500000)).toBe('15k-50k');
  });
});
