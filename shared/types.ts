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
  loanPrincipalPaise?: Paise;
  loanAnnualRateBps?: Bps;
  emiTenureMonths?: number;
  emiPrepaymentPaise?: Paise;
  emergencyFundPct?: number;
  creditUtilizationBps?: Bps;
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

export interface SimLogEntry {
  dayKey: string; // YYYY-MM-DD local
  challengeId: ChallengeId;
  score: number; // 0..100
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
  simLog: SimLogEntry[]; // append-only history of finished sims (cap ~90), powers the streak badge
  outboundLog?: { label: string; at: string; mode: 'preview' | 'sent' }[];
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

// --- Micro-sim scenario contracts (shared by fixtures, UI and the generation API) ---

export type MicroSimKind = 'upi-scam' | 'fine-print';

export interface UpiClue {
  id: string;
  label: string; // exact text shown as a tappable highlight inside the mock message
  hint: string; // revealed when the user inspects the clue
}

export interface UpiScenarioData {
  id: string;
  kind: 'upi-scam';
  prompt: string; // one-line situation narration
  amountPaise: Paise;
  channel: string; // fake SMS sender header, e.g. "BX-KYCBNK"
  messageLines: string[]; // the mock SMS / collect-request body; clue labels appear verbatim in these lines
  clues: UpiClue[];
  options: { id: string; label: string; safe: boolean; explanation: string }[];
}

export type FinePrintTrapKind = 'fee' | 'rate' | 'limit' | 'renewal';

export interface FinePrintClause {
  id: string;
  text: string;
  trap?: {
    kind: FinePrintTrapKind;
    note: string; // shown when the clause is tapped
    costPaise?: Paise; // optional hidden cost added to the live "True 1-Year Cost" counter
  };
}

export interface FinePrintCaseData {
  id: string;
  kind: 'fine-print';
  title: string;
  headlineCostPaise: Paise; // advertised / sticker 1-year cost
  clauses: FinePrintClause[];
  question: string;
  options: { id: string; label: string; correct: boolean; explanation: string }[];
  trap: string; // one-line summary of the core trap
}

export type MicroScenarioData = UpiScenarioData | FinePrintCaseData;

export interface ScenarioGenerateRequest {
  kind: MicroSimKind;
  language: Language;
  avoidIds: string[]; // scenario ids already seen this session, max 10
}

export interface ScenarioGenerateResponse {
  scenario: MicroScenarioData;
  meta: { provider: AiProviderId; language: Language; fallback?: boolean };
}

export interface AIProvider {
  mentor(req: MentorRequest): Promise<MentorResponse>;
  schemes(req: SchemesRequest): Promise<SchemesResponse>;
  scenario(req: ScenarioGenerateRequest): Promise<ScenarioGenerateResponse>;
}
