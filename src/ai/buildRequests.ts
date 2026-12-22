import type {
  LocalProfile,
  MentorRequest,
  SchemesRequest,
  ScrubReport,
  ScrubResult,
  WealthScoreResult,
  Language,
  IncomeBand,
} from '@shared/types';

export interface OutboundPreview {
  label: string; // e.g. "POST /api/mentor"
  payload: unknown;
  report?: ScrubReport;
  at: string;
  mode: 'preview' | 'sent';
}
import {
  bandMonthlyIncome,
  bandSurplus,
  scrubMentorRequest,
  scrubSchemesRequest,
} from '@shared/privacy/scrub';

function emergencyMonthsBand(profile: LocalProfile): 'under-3' | '3-6' | '6-plus' {
  const months = profile.monthlyExpensesPaise > 0 ? profile.emergencyFundPaise / profile.monthlyExpensesPaise : 0;
  if (months < 3) return 'under-3';
  if (months < 6) return '3-6';
  return '6-plus';
}

function topGap(score: WealthScoreResult): MentorRequest['context']['topGap'] {
  const entries = Object.entries(score.pillars) as [keyof WealthScoreResult['pillars'], { score: number }][];
  entries.sort((a, b) => a[1].score - b[1].score);
  return entries[0]?.[0];
}

export function buildMentorScrub(
  profile: LocalProfile,
  language: Language,
  question: string,
  score: WealthScoreResult,
): ScrubResult<MentorRequest> {
  return scrubMentorRequest({
    language,
    question,
    context: {
      ageBand: profile.ageBand,
      incomeBand: bandMonthlyIncome(profile.monthlyIncomePaise),
      surplusBand: bandSurplus(profile.monthlyIncomePaise, profile.monthlyExpensesPaise),
      emergencyMonthsBand: emergencyMonthsBand(profile),
      wealthScore: score.score,
      topGap: topGap(score),
      goalCategories: profile.goals.map((g) => g.category),
    },
  });
}

export function buildSchemesScrub(
  profile: LocalProfile,
  language: Language,
  opts: { occupation?: SchemesRequest['profile']['occupation']; taxRegime?: SchemesRequest['profile']['taxRegime']; ageBand?: SchemesRequest['profile']['ageBand']; incomeBand?: IncomeBand; query?: string },
): ScrubResult<SchemesRequest> {
  const annualBand = bandMonthlyIncome(profile.monthlyIncomePaise) as IncomeBand;
  return scrubSchemesRequest({
    language,
    profile: {
      ageBand: opts.ageBand ?? profile.ageBand,
      occupation: opts.occupation,
      annualIncomeBand: opts.incomeBand ?? annualBand,
      taxRegime: opts.taxRegime,
      goalCategories: profile.goals.map((g) => g.category),
    },
    query: opts.query,
  });
}
