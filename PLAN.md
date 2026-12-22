# Finance Sandbox — Build Plan

Mobile-first Indian (₹) personal finance literacy prototype using interactive simulations (no quizzes). Deterministic math runs only in `src/engine/`; the LLM explains, labels, and cites.

## Stack & non-negotiables

- **Frontend:** React + TypeScript + Vite + Tailwind CSS + Recharts.
- **Backend:** Minimal Node.js + Express proxy in `server/` using `@google/genai` SDK. `GEMINI_API_KEY` from `.env` only. No Ollama.
- **Storage:** Browser `localStorage` + SQLite file (`server/data/finance-sandbox.db` by default, `DATABASE_PATH` env override). No external DB server — SQLite is a single local file with ACID transactions. Leaderboard scores persist in the SQLite `leaderboard_entries` table.
- **Math boundary:** EMI, SIP, inflation/projection, crash outcomes, micro-sim scoring, and WealthScore are pure TypeScript in `src/engine/`. No LLM, no network, no randomness in scoring (daily scenarios seeded by local date key), no wall-clock reads inside engine functions.
- **AI boundary:** Gemini is used only for mentor explanation and scheme/tax discovery. Gemini never computes money outcomes.
- **Privacy:** client-side allowlist + PII scrubber before any AI/leaderboard call; server re-scrubs/validates as defence in depth. Privacy Inspector shows raw local state vs exact scrubbed outbound JSON.
- **Currency/rates:** integer paise (`Paise = number`) and basis points (`Bps = number`) with explicit rounding. Display as INR (`₹`).

## Architecture

```text
UI event → pure engine (src/engine) → local state → localStorage
                 └→ build request → scrubber → Privacy Inspector preview
                                    → /api/* → Zod strict parse → server re-scrub
                                    → AIProvider (Gemini | Offline)
```

- Vite proxies `/api` in dev; Express serves built SPA in prod.
- `shared/` contains contracts used by both browser and server.
- Feature containers own state/effects/charts/API calls; `src/components/stitch/` stays presentational.

## Folder structure

```text
finance-sandbox/
├─ PLAN.md README.md .env.example package.json
├─ vite.config.ts tsconfig.json tsconfig.node.json tailwind.config.ts postcss.config.js
├─ index.html
├─ shared/
│  ├─ types.ts
│  ├─ schemas.ts
│  ├─ privacy/scrub.ts
│  └─ data/
│     ├─ schemes.fallback.json
│     └─ source-allowlist.json
├─ src/
│  ├─ main.tsx App.tsx index.css vite-env.d.ts
│  ├─ engine/
│  │  ├─ money.ts emi.ts sip.ts projection.ts
│  │  ├─ crash.ts microSims.ts wealthScore.ts index.ts
│  ├─ state/ AppStore.tsx persistence.ts defaults.ts
│  ├─ ai/ apiClient.ts buildRequests.ts
│  ├─ lib/ formatINR.ts i18n.ts speech.ts dates.ts
│  ├─ data/ crashScenarios.json upiScenarios.json finePrintCases.json nudges.json
│  ├─ features/
│  │  ├─ home/ timeTravel/ microSims/ crash/
│  │  ├─ mentor/ schemes/ leaderboard/ nudges/ privacy/
│  ├─ components/
│  │  ├─ stitch/        # Stitch-generated presentational components
│  │  ├─ charts/        # Recharts wrappers using design tokens
│  │  └─ ui/            # Drawer, Button, Slider, Tabs, Skeleton, Toast
├─ server/
│  ├─ index.ts app.ts env.ts
│  ├─ ai/provider.ts geminiProvider.ts offlineProvider.ts prompts.ts
│  ├─ routes/mentor.ts schemes.ts leaderboard.ts health.ts
│  ├─ middleware/errors.ts rateLimit.ts validate.ts
│  ├─ store/leaderboardStore.ts
│  └─ data/leaderboard.json
└─ tests/
   ├─ engine/*.test.ts
   ├─ privacy/scrub.test.ts
   └─ server/*.test.ts
```

## Key TypeScript types (shared/contracts)

```ts
export type Language = 'en-IN' | 'hi-IN' | 'mr-IN' | 'ta-IN';
export type AiProviderId = 'gemini' | 'offline';
export type ChallengeId = 'crash-panic-v1' | 'upi-scam-v1' | 'fine-print-v1';
export type Paise = number; // integer paise
export type Bps = number;   // 100 bps = 1%
export type AgeBand = '18-24' | '25-34' | '35-44' | '45-59' | '60+';
export type IncomeBand = 'under-25k' | '25k-50k' | '50k-1l' | '1l-2l' | '2l-plus';
export type SurplusBand = 'none' | 'under-5k' | '5k-15k' | '15k-50k' | '50k-plus';
export type GoalCategory = 'emergency' | 'home' | 'education' | 'retirement' | 'travel' | 'other';
export type PillarId = 'liquidity' | 'protection' | 'diversification' | 'debt' | 'consistency';

export interface Goal { id: string; category: GoalCategory; label?: string; targetPaise: Paise; targetYear: number; }

export interface LocalProfile {
  nickname?: string; city?: string; // local-only, never sent
  ageBand?: AgeBand;
  monthlyIncomePaise: Paise; monthlyExpensesPaise: Paise;
  emergencyFundPaise: Paise; equityPaise: Paise; debtPaise: Paise; insuranceCoverPaise: Paise;
  goals: Goal[];
}

export interface TimeTravelInput {
  monthlyIncomePaise: Paise; monthlyExpensesPaise: Paise; currentSavingsPaise: Paise;
  monthlySipPaise: Paise; expectedReturnBps: Bps; inflationBps: Bps; horizonYears: number;
}
export interface ProjectionPoint { year: number; investedPaise: Paise; nominalPaise: Paise; realPaise: Paise; }
export type TimeTravelWarning = 'SIP_EXCEEDS_SURPLUS' | 'RETURN_BELOW_INFLATION';
export interface TimeTravelResult {
  points: ProjectionPoint[]; finalNominalPaise: Paise; finalRealPaise: Paise;
  totalInvestedPaise: Paise; monthlySurplusPaise: Paise; warnings: TimeTravelWarning[];
}
export interface TimeTravelSnapshot { id: string; label: string; createdAt: string; input: TimeTravelInput; }

export type CrashAction = 'hold' | 'sell' | 'rebalance' | 'pause-sip';
export interface CrashDecision { month: number; action: CrashAction; }
export interface CrashResult {
  score: number; endingValuePaise: Paise; baselineValuePaise: Paise;
  decisions: CrashDecision[]; lessonKey: string;
}

export interface SimResult {
  challengeId: ChallengeId; score: number; outcome: 'safe' | 'caution' | 'loss';
  dayKey: string; durationMs: number; completedAt: string;
}

export interface LocalAppState {
  schemaVersion: 1; profile: LocalProfile;
  settings: { language: Language; voiceOutput: boolean; nudgesEnabled: boolean; reduceMotion: boolean; };
  sims: Partial<Record<ChallengeId, SimResult>>;
  snapshots: TimeTravelSnapshot[]; activeSnapshotId?: string; baselineSnapshotId?: string;
  nudgesDone: Record<string, boolean>;
}

export interface WealthScoreResult {
  version: 'wealth-v1'; score: number; band: 'Starting' | 'Building' | 'Steady' | 'Resilient';
  pillars: Record<PillarId, { score: number; weight: number }>;
}

export type PiiKind = 'phone' | 'email' | 'pan' | 'aadhaar' | 'upi' | 'bankAccount' | 'ifsc' | 'otp';
export interface ScrubReport { droppedFields: string[]; generalizedFields: string[]; redactions: Partial<Record<PiiKind, number>>; }
export interface ScrubResult<T> { value: T; report: ScrubReport; }

export interface MentorRequest {
  language: Language; question: string; // scrubbed, max 500
  context: { ageBand?: AgeBand; incomeBand?: IncomeBand; surplusBand?: SurplusBand;
    emergencyMonthsBand?: 'under-3' | '3-6' | '6-plus'; wealthScore?: number; topGap?: PillarId; goalCategories?: GoalCategory[]; };
}
export interface MentorResponse {
  answer: string; keyPoints: string[]; followUp?: string;
  action?: { kind: 'open-mode'; mode: 'time-travel' | 'crash' | 'micro-sim' | 'schemes'; label: string; };
  meta: { provider: AiProviderId; language: Language };
}

export interface SchemesRequest {
  language: Language;
  profile: { ageBand?: AgeBand; occupation?: 'salaried' | 'self-employed' | 'student' | 'retired' | 'other';
    annualIncomeBand?: IncomeBand; taxRegime?: 'old' | 'new' | 'unsure'; goalCategories?: GoalCategory[]; };
  query?: string;
}
export interface SchemeItem {
  id: string; kind: 'scheme' | 'tax'; name: string; summary: string;
  benefitPoints: string[]; eligibilityPoints: string[];
  source: { title: string; url: string };
}
export interface SchemesResponse {
  items: SchemeItem[]; disclaimer: string;
  meta: { provider: AiProviderId; grounded: boolean; language: Language; fetchedAt: string; fallback?: boolean; dataVerifiedAt?: string; };
}

export interface LeaderboardEntry { anon_handle: string; challenge_id: ChallengeId; sim_score: number; }
export interface RankedLeaderboardEntry extends LeaderboardEntry { rank: number; }
export interface LeaderboardListResponse { challenge_id: ChallengeId; entries: RankedLeaderboardEntry[]; total: number; }
export interface LeaderboardSubmitResponse { entry: LeaderboardEntry; rank: number; }

export interface ApiErrorBody { error: { code: 'VALIDATION_ERROR' | 'PII_REJECTED' | 'RATE_LIMITED' | 'UPSTREAM_ERROR' | 'INTERNAL'; message: string; fields?: string[]; }; }

export interface AIProvider {
  mentor(req: MentorRequest): Promise<MentorResponse>;
  schemes(req: SchemesRequest): Promise<SchemesResponse>;
}
```

Engine signatures (pure):
- `emi(principalPaise, annualRateBps, months): { emiPaise; totalInterestPaise; totalPaymentPaise; schedule? }`
- `projectTimeTravel(input: TimeTravelInput): TimeTravelResult`
- `runCrash(scenario, decisions, initialCorpusPaise, equityPct): CrashResult`
- `computeWealthScore(profile, sims): WealthScoreResult`

## API contracts

| Endpoint | Request | Success | Failure / fallback |
|---|---|---:|---|
| `POST /api/mentor` | `MentorRequest` (scrubbed) | `200 MentorResponse` | `400/413/429/500`; Gemini failure -> `200` localized offline notice, `meta.provider='offline'` |
| `POST /api/schemes` | `SchemesRequest` (scrubbed) | `200 SchemesResponse` | `400/413/429/500`; grounding/validation failure -> `200` offline fallback, `grounded:false`, `fallback:true`, `dataVerifiedAt` |
| `GET /api/leaderboard?challenge_id=<id>&limit=20` | query | `200 LeaderboardListResponse` | `400` invalid challenge/limit |
| `POST /api/leaderboard` | `LeaderboardEntry` only | `201 LeaderboardSubmitResponse` | `400` validation, `422 PII_REJECTED` (extra keys / PII-like handle), `429` |
| `GET /api/health` | none | `200 { ok:true, provider }` | `500` |

**Server rules**
- Zod `.strict()` schemas; JSON body limit 16 KB; `Cache-Control: no-store`.
- Errors return `ApiErrorBody`; never echo submitted values. Log no bodies/IPs/PII.
- Mentor: Gemini `generateContent` with `responseMimeType: "application/json"` + `responseSchema`; no tools.
- Schemes: Gemini with `tools: [{ googleSearch: {} }]`; read `groundingMetadata.groundingChunks`; require each source URL to be grounded and on official allowlist; drop ungrounded items; fallback if none remain.
- Leaderboard: handle regex `^[A-Za-z][A-Za-z0-9_]{2,19}$` + PII pattern rejection; score integer 0..100; rank by score desc then earlier submission; list cap 50; SQLite transaction (bounded to 2000 most recent entries).
- Rate limits (in-memory): AI routes and leaderboard submit per IP.

## Phased build plan

| Phase | Owner | Work | Exit criteria |
|---|---|---|---|
| 0. Scaffold | OpenCode | Vite React TS Tailwind app, Express server, proxy/scripts, env example, shared types/schemas, fixtures, test runner, `/api/health` | `npm run dev` runs client+server; typecheck passes |
| 1. Engine | OpenCode | `money/emi/sip/projection/crash/microSims/wealthScore` + golden/invariant tests | engine tests pass; no LLM/network/random/clock deps |
| 2. Backend + privacy | OpenCode | scrubber, AIProvider factory, Gemini/offline providers, mentor/schemes/leaderboard routes, store, validation/rate limits, fake-provider tests | contract tests pass offline; raw PII never reaches provider mock; extra leaderboard keys rejected |
| 3. Design system + screens | Stitch (parallel after Phase 0) | Stitch project + tokens, mobile-first screens/variants for all modes, presentational React components from fixtures | components compile with typed props/callbacks; no fetch/storage/engine/router imports |
| 4A. Shell/HUD/Time Travel | OpenCode + Stitch | app shell/nav, versioned localStorage store, WealthScore HUD, Time-Travel sliders + Recharts + Rewind compare | deterministic updates; snapshot compare survives reload; 360px usable |
| 4B. Sims/Crash/Leaderboard | OpenCode + Stitch | UPI Scam, Fine-Print X-Ray, 60s Crash Panic-Test, leaderboard list/submit | 60s flows score deterministically; submit sends exactly 3 fields; fallbacks work |
| 4C. Mentor/Schemes/Nudges/Privacy | OpenCode + Stitch | voice mentor (Web Speech + text fallback), Scheme/Tax Hunter, Calendar Demo Nudges drawer, Privacy Inspector, i18n | 4 languages for mentor/speech/core chrome; mic failure keeps text usable; inspector matches payload |
| 5. Hardening | OpenCode (+ Stitch fixes) | a11y/responsive pass, privacy/security audit, perf, README, smoke tests | typecheck/tests/build pass; no raw PII in logs/provider mock |

## OpenCode vs Stitch split

**OpenCode owns:** scaffold/config/scripts; shared contracts/Zod; engine + tests; Express/AI providers/scrubber/store/rate limits; state/localStorage migrations; API client/i18n/Web Speech wrapper; feature containers; Recharts wiring; drawer focus/escape; integration, security/privacy review, README.

**Stitch owns:** visual design system and tokens (colour/type/spacing/radius/motion, Indic-script-safe typography); mobile-first screens for Home/HUD, Time Travel+Rewind, UPI Scam, Fine-Print X-Ray, Crash Panic-Test, Voice Mentor states, Scheme/Tax Hunter states, Leaderboard, Privacy Inspector, Calendar Nudges, Settings/language; loading/empty/error/offline variants; presentational React components via Stitch workflow using fixture data only.

**Handoff rule:** OpenCode reviews Stitch output, maps tokens into Tailwind, keeps generated components presentational. Stitch never owns engine logic, API calls, storage, or real chart math.

## Guardrails / decisions

- **Leaderboard is pseudonymous, not cheat-proof.** Client-submitted, rate-limited; no accounts/IP storage. Replay verification is a future upgrade.
- **Schemes/tax are informational.** Show official links, retrieval date, "verify before acting" disclaimer. Offline fallback carries `dataVerifiedAt`.
- **Voice is browser-dependent.** Web Speech recognition may use OS/browser vendor service; app server never receives audio. Text fallback always visible.
- **No real PII requested.** Nickname/city optional local-only; mentor chat not persisted; provide clear-local-data action. `localStorage` is device-local, unencrypted.
- **Language scope:** all four languages for mentor, speech, and core chrome; longer static educational copy may fall back to English with a visible notice.
- **Error safety:** no request payloads in logs/errors; no Gemini key in browser.

## Build status

- [x] Phase 0: scaffold and Express/Vite app
- [x] Phase 1: deterministic engines and engine tests
- [x] Phase 2: backend, privacy, SQLite leaderboard and scenario bank/API
- [x] Phase 3: Stitch design system assets and screen references present
- [x] Phase 4A: Time-Travel levers, chart overlay and snapshot rewind
- [x] Phase 4B: Micro-Sim clue/X-Ray interactions, live crash ticker and leaderboard reroll
- [x] Phase 4C: vernacular Mentor, persona Schemes, nudges toast and Privacy Inspector controls
- [ ] Phase 5: full browser/a11y verification, test suite and production build
