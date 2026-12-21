export type Language = 'en-IN' | 'hi-IN' | 'mr-IN' | 'ta-IN';
export type AiProviderId = 'gemini' | 'offline';
export type ChallengeId = 'crash-panic-v1' | 'upi-scam-v1' | 'fine-print-v1';
export type Paise = number; // integer paise
export type Bps = number; // 100 bps = 1%
export type AgeBand = '18-24' | '25-34' | '35-44' | '45-59' | '60+';
export type IncomeBand = 'under-25k' | '25k-50k' | '50k-1l' | '1l-2l' | '2l-plus';
export type SurplusBand = 'none' | 'under-5k' | '5k-15k' | '15k-50k' | '50k-plus';
export type GoalCategory = 'emergency' | 'home' | 'education' | 'retirement' | 'travel' | 'other';
export type PillarId = 'liquidity' | 'protection' | 'diversification' | 'debt' | 'consistency';

export interface Goal {
  id: string;
  category: GoalCategory;
  label?: string; // local-only
  targetPaise: Paise;
  targetYear: number;
}

export interface LocalProfile {
  nickname?: string; // local-only
  city?: string; // local-only
  ageBand?: AgeBand;
  monthlyIncomePaise: Paise;
  monthlyExpensesPaise: Paise;
  emergencyFundPaise: Paise;
  equityPaise: Paise;
  debtPaise: Paise;
  insuranceCoverPaise: Paise;
  goals: Goal[];
}

export interface TimeTravelInput {
  monthlyIncomePaise: Paise;
  monthlyExpensesPaise: Paise;
  currentSavingsPaise: Paise;
  monthlySipPaise: Paise;
  expectedReturnBps: Bps;
  inflationBps: Bps;
  horizonYears: number;
}

export interface ProjectionPoint {
  year: number;
  investedPaise: Paise;
  nominalPaise: Paise;
  realPaise: Paise;
}

export type TimeTravelWarning = 'SIP_EXCEEDS_SURPLUS' | 'RETURN_BELOW_INFLATION';

export interface TimeTravelResult {
  points: ProjectionPoint[];
  finalNominalPaise: Paise;
  finalRealPaise: Paise;
  totalInvestedPaise: Paise;
  monthlySurplusPaise: Paise;
  warnings: TimeTravelWarning[];
}

export interface TimeTravelSnapshot {
  id: string;
  label: string;
  createdAt: string;
  input: TimeTravelInput;
}

export type CrashAction = 'hold' | 'sell' | 'rebalance' | 'pause-sip';
export interface CrashDecision {
  month: number;
  action: CrashAction;
}

export interface CrashResult {
  score: number; // 0..100
  endingValuePaise: Paise;
  baselineValuePaise: Paise;
  decisions: CrashDecision[];
  lessonKey: string;
}

export interface SimResult {
  challengeId: ChallengeId;
  score: number; // 0..100
  outcome: 'safe' | 'caution' | 'loss';
  dayKey: string; // YYYY-MM-DD local
  durationMs: number;
  completedAt: string;
}

export interface LocalAppState {
  schemaVersion: 1;
  profile: LocalProfile;
  settings: {
    language: Language;
    voiceOutput: boolean;
    nudgesEnabled: boolean;
    reduceMotion: boolean;
  };
  sims: Partial<Record<ChallengeId, SimResult>>;
  snapshots: TimeTravelSnapshot[];
  activeSnapshotId?: string;
  baselineSnapshotId?: string;
  nudgesDone: Record<string, boolean>;
  anonHandle?: string;
}

export interface WealthScoreResult {
  version: 'wealth-v1';
  score: number; // 0..100
  band: 'Starting' | 'Building' | 'Steady' | 'Resilient';
  pillars: Record<PillarId, { score: number; weight: number }>;
}

export type PiiKind = 'phone' | 'email' | 'pan' | 'aadhaar' | 'upi' | 'bankAccount' | 'ifsc' | 'otp';

export interface ScrubReport {
  droppedFields: string[];
  generalizedFields: string[];
  redactions: Partial<Record<PiiKind, number>>;
}

export interface ScrubResult<T> {
  value: T;
  report: ScrubReport;
}

export interface MentorRequest {
  language: Language;
  question: string;
  context: {
    ageBand?: AgeBand;
    incomeBand?: IncomeBand;
    surplusBand?: SurplusBand;
    emergencyMonthsBand?: 'under-3' | '3-6' | '6-plus';
    wealthScore?: number;
    topGap?: PillarId;
    goalCategories?: GoalCategory[];
  };
}

export interface MentorResponse {
  answer: string;
  keyPoints: string[];
  followUp?: string;
  action?: {
    kind: 'open-mode';
    mode: 'time-travel' | 'crash' | 'micro-sim' | 'schemes';
    label: string;
  };
  meta: { provider: AiProviderId; language: Language };
}

export interface SchemesRequest {
  language: Language;
  profile: {
    ageBand?: AgeBand;
    occupation?: 'salaried' | 'self-employed' | 'student' | 'retired' | 'other';
    annualIncomeBand?: IncomeBand;
    taxRegime?: 'old' | 'new' | 'unsure';
    goalCategories?: GoalCategory[];
  };
  query?: string;
}

export interface SchemeItem {
  id: string;
  kind: 'scheme' | 'tax';
  name: string;
  summary: string;
  benefitPoints: string[];
  eligibilityPoints: string[];
  source: { title: string; url: string };
}

export interface SchemesResponse {
  items: SchemeItem[];
  disclaimer: string;
  meta: {
    provider: AiProviderId;
    grounded: boolean;
    language: Language;
    fetchedAt: string;
    fallback?: boolean;
    dataVerifiedAt?: string;
  };
}

export interface LeaderboardEntry {
  anon_handle: string;
  challenge_id: ChallengeId;
  sim_score: number;
}

export interface RankedLeaderboardEntry extends LeaderboardEntry {
  rank: number;
}

export interface LeaderboardListResponse {
  challenge_id: ChallengeId;
  entries: RankedLeaderboardEntry[];
  total: number;
}

export interface LeaderboardSubmitResponse {
  entry: LeaderboardEntry;
  rank: number;
}

export interface ApiErrorBody {
  error: {
    code: 'VALIDATION_ERROR' | 'PII_REJECTED' | 'RATE_LIMITED' | 'UPSTREAM_ERROR' | 'INTERNAL';
    message: string;
    fields?: string[];
  };
}

export interface AIProvider {
  mentor(req: MentorRequest): Promise<MentorResponse>;
  schemes(req: SchemesRequest): Promise<SchemesResponse>;
}
