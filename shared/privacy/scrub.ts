import type { IncomeBand, Paise, PiiKind, ScrubReport, ScrubResult, SurplusBand, MentorRequest, SchemesRequest } from '../types.js';

const PII_PATTERNS: Record<PiiKind, RegExp> = {
  phone: /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/g,
  email: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
  pan: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi,
  aadhaar: /(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g,
  upi: /\b[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}\b/g,
  bankAccount: /(?<!\d)\d{9,18}(?!\d)/g,
  ifsc: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi,
  otp: /\b(?:otp|one[-\s]?time(?:\s+password)?|pin)\s*[:=-]?\s*\d{4,8}\b/gi,
};

export function redactPii(input: string): { text: string; redactions: Partial<Record<PiiKind, number>> } {
  let text = input;
  const redactions: Partial<Record<PiiKind, number>> = {};
  for (const [kind, pattern] of Object.entries(PII_PATTERNS) as [PiiKind, RegExp][]) {
    const matches = text.match(pattern);
    if (matches?.length) {
      redactions[kind] = matches.length;
      text = text.replace(pattern, `[REDACTED_${kind.toUpperCase()}]`);
    }
  }
  return { text: text.replace(/\s+/g, ' ').trim(), redactions };
}

export function looksLikePii(input: string): boolean {
  return (Object.values(PII_PATTERNS) as RegExp[]).some((p) => {
    p.lastIndex = 0;
    return p.test(input);
  });
}

export function bandMonthlyIncome(paise: Paise): IncomeBand {
  const rupees = paise / 100;
  if (rupees < 25000) return 'under-25k';
  if (rupees < 50000) return '25k-50k';
  if (rupees < 100000) return '50k-1l';
  if (rupees < 200000) return '1l-2l';
  return '2l-plus';
}

export function bandSurplus(monthlyIncomePaise: Paise, monthlyExpensesPaise: Paise): SurplusBand {
  const surplus = (monthlyIncomePaise - monthlyExpensesPaise) / 100;
  if (surplus <= 0) return 'none';
  if (surplus < 5000) return 'under-5k';
  if (surplus < 15000) return '5k-15k';
  if (surplus < 50000) return '15k-50k';
  return '50k-plus';
}

export function scrubMentorRequest(input: unknown): ScrubResult<MentorRequest> {
  const report: ScrubReport = { droppedFields: [], generalizedFields: [], redactions: {} };
  const raw = (input ?? {}) as Record<string, unknown>;
  const ctx = ((raw.context ?? {}) as Record<string, unknown>);
  const questionRaw = typeof raw.question === 'string' ? raw.question : '';
  const redacted = redactPii(questionRaw);
  report.redactions = redacted.redactions;

  // Explicitly drop known local-only/freeform fields if present.
  for (const field of ['nickname', 'city', 'name', 'phone', 'email', 'pan', 'aadhaar', 'account']) {
    if (field in raw || field in ctx) report.droppedFields.push(field);
  }

  const value: MentorRequest = {
    language: (raw.language as MentorRequest['language']) ?? 'en-IN',
    question: redacted.text.slice(0, 500),
    context: {
      ageBand: ctx.ageBand as MentorRequest['context']['ageBand'],
      incomeBand: ctx.incomeBand as MentorRequest['context']['incomeBand'],
      surplusBand: ctx.surplusBand as MentorRequest['context']['surplusBand'],
      emergencyMonthsBand: ctx.emergencyMonthsBand as MentorRequest['context']['emergencyMonthsBand'],
      wealthScore: typeof ctx.wealthScore === 'number' ? Math.max(0, Math.min(100, Math.round(ctx.wealthScore))) : undefined,
      topGap: ctx.topGap as MentorRequest['context']['topGap'],
      goalCategories: Array.isArray(ctx.goalCategories) ? (ctx.goalCategories as MentorRequest['context']['goalCategories']) : undefined,
    },
  };

  return { value, report };
}

export function scrubSchemesRequest(input: unknown): ScrubResult<SchemesRequest> {
  const report: ScrubReport = { droppedFields: [], generalizedFields: [], redactions: {} };
  const raw = (input ?? {}) as Record<string, unknown>;
  const profile = ((raw.profile ?? {}) as Record<string, unknown>);
  const queryRaw = typeof raw.query === 'string' ? raw.query : undefined;
  const redacted = queryRaw ? redactPii(queryRaw) : undefined;
  if (redacted) report.redactions = redacted.redactions;

  for (const field of ['nickname', 'city', 'name', 'phone', 'email', 'pan', 'aadhaar', 'account', 'exactIncome']) {
    if (field in raw || field in profile) report.droppedFields.push(field);
  }

  const value: SchemesRequest = {
    language: (raw.language as SchemesRequest['language']) ?? 'en-IN',
    profile: {
      ageBand: profile.ageBand as SchemesRequest['profile']['ageBand'],
      occupation: profile.occupation as SchemesRequest['profile']['occupation'],
      annualIncomeBand: profile.annualIncomeBand as SchemesRequest['profile']['annualIncomeBand'],
      taxRegime: profile.taxRegime as SchemesRequest['profile']['taxRegime'],
      goalCategories: Array.isArray(profile.goalCategories) ? (profile.goalCategories as SchemesRequest['profile']['goalCategories']) : undefined,
    },
    query: redacted?.text ? redacted.text.slice(0, 120) : undefined,
  };

  return { value, report };
}
