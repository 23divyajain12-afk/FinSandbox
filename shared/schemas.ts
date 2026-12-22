import { z } from 'zod';

export const LanguageSchema = z.enum(['en-IN', 'hi-IN', 'mr-IN', 'ta-IN']);
export const ChallengeIdSchema = z.enum(['crash-panic-v1', 'upi-scam-v1', 'fine-print-v1']);
export const AgeBandSchema = z.enum(['18-24', '25-34', '35-44', '45-59', '60+']);
export const IncomeBandSchema = z.enum(['under-25k', '25k-50k', '50k-1l', '1l-2l', '2l-plus']);
export const SurplusBandSchema = z.enum(['none', 'under-5k', '5k-15k', '15k-50k', '50k-plus']);
export const GoalCategorySchema = z.enum(['emergency', 'home', 'education', 'retirement', 'travel', 'other']);
export const PillarIdSchema = z.enum(['liquidity', 'protection', 'diversification', 'debt', 'consistency']);

export const MentorRequestSchema = z
  .object({
    language: LanguageSchema,
    question: z.string().trim().min(1).max(500),
    context: z
      .object({
        ageBand: AgeBandSchema.optional(),
        incomeBand: IncomeBandSchema.optional(),
        surplusBand: SurplusBandSchema.optional(),
        emergencyMonthsBand: z.enum(['under-3', '3-6', '6-plus']).optional(),
        wealthScore: z.number().int().min(0).max(100).optional(),
        topGap: PillarIdSchema.optional(),
        goalCategories: z.array(GoalCategorySchema).max(6).optional(),
      })
      .strict(),
  })
  .strict();

export const MentorResponseSchema = z
  .object({
    answer: z.string().min(1).max(1200),
    keyPoints: z.array(z.string().min(1).max(180)).max(4),
    followUp: z.string().min(1).max(180).optional(),
    action: z
      .object({
        kind: z.literal('open-mode'),
        mode: z.enum(['time-travel', 'crash', 'micro-sim', 'schemes']),
        label: z.string().min(1).max(60),
      })
      .strict()
      .optional(),
    meta: z
      .object({
        provider: z.enum(['gemini', 'offline']),
        language: LanguageSchema,
      })
      .strict(),
  })
  .strict();

export const SchemesRequestSchema = z
  .object({
    language: LanguageSchema,
    profile: z
      .object({
        ageBand: AgeBandSchema.optional(),
        occupation: z.enum(['salaried', 'self-employed', 'student', 'retired', 'other']).optional(),
        annualIncomeBand: IncomeBandSchema.optional(),
        taxRegime: z.enum(['old', 'new', 'unsure']).optional(),
        goalCategories: z.array(GoalCategorySchema).max(6).optional(),
      })
      .strict(),
    query: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

export const SchemeItemSchema = z
  .object({
    id: z.string().min(1).max(80),
    kind: z.enum(['scheme', 'tax']),
    name: z.string().min(1).max(120),
    summary: z.string().min(1).max(280),
    benefitPoints: z.array(z.string().min(1).max(180)).min(1).max(4),
    eligibilityPoints: z.array(z.string().min(1).max(180)).min(1).max(4),
    source: z
      .object({
        title: z.string().min(1).max(120),
        url: z.string().url(),
      })
      .strict(),
  })
  .strict();

export const SchemesResponseSchema = z
  .object({
    items: z.array(SchemeItemSchema).max(6),
    disclaimer: z.string().min(1).max(300),
    meta: z
      .object({
        provider: z.enum(['gemini', 'offline']),
        grounded: z.boolean(),
        language: LanguageSchema,
        fetchedAt: z.string().datetime(),
        fallback: z.boolean().optional(),
        dataVerifiedAt: z.string().optional(),
      })
      .strict(),
  })
  .strict();

export const AnonHandleSchema = z
  .string()
  .regex(/^[A-Za-z][A-Za-z0-9_]{2,19}$/, 'Handle must be 3-20 chars: letters, numbers, underscore; start with a letter.');

export const LeaderboardEntrySchema = z
  .object({
    anon_handle: AnonHandleSchema,
    challenge_id: ChallengeIdSchema,
    sim_score: z.number().int().min(0).max(100),
  })
  .strict();

export const LeaderboardListQuerySchema = z
  .object({
    challenge_id: ChallengeIdSchema,
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export const ScenarioGenerateRequestSchema = z
  .object({
    kind: z.enum(['upi-scam', 'fine-print']),
    language: LanguageSchema,
    avoidIds: z.array(z.string().min(1).max(80)).max(10),
  })
  .strict();

export type MentorRequestInput = z.infer<typeof MentorRequestSchema>;
export type MentorResponseOutput = z.infer<typeof MentorResponseSchema>;
export type SchemesRequestInput = z.infer<typeof SchemesRequestSchema>;
export type SchemesResponseOutput = z.infer<typeof SchemesResponseSchema>;
export type LeaderboardEntryInput = z.infer<typeof LeaderboardEntrySchema>;
