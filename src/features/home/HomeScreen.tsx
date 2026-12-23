import type { LocalAppState, WealthScoreResult } from '@shared/types';
import { formatINR } from '@/lib/formatINR';
import { MODES, type AppMode } from '@/lib/modes';
import { PILLAR_META, PILLAR_ORDER, scoreRingStyle } from '@/components/WealthPillars';
import nudgesRaw from '@/data/nudges.json';

interface Nudge { id: string; date: string; title: string; body: string; cta: string }
const NUDGES = nudgesRaw as Nudge[];

interface HomeScreenProps {
  state: LocalAppState;
  score: WealthScoreResult;
  onNavigate: (mode: AppMode) => void;
  onOpenNudges: () => void;
  onOpenPrivacy: () => void;
  onOpenScore: () => void;
}

const CHALLENGE_LABELS: Record<string, string> = {
  'crash-panic-v1': 'Crash Panic-Test',
  'upi-scam-v1': 'UPI Scam',
  'fine-print-v1': 'Fine-Print X-Ray',
};

const MODE_ACCENTS: Record<string, { bg: string; ring: string; title: string }> = {
  'time-travel': { bg: 'bg-emerald-50 text-emerald-700', ring: 'group-hover:ring-emerald-200', title: 'Time-Travel Sandbox' },
  'micro-sims': { bg: 'bg-amber-50 text-amber-700', ring: 'group-hover:ring-amber-200', title: 'Daily 60s Micro-Sims' },
  crash: { bg: 'bg-rose-50 text-rose-700', ring: 'group-hover:ring-rose-200', title: 'Market Crash Panic-Test' },
  mentor: { bg: 'bg-indigo-50 text-indigo-700', ring: 'group-hover:ring-indigo-200', title: 'Vernacular Voice Mentor' },
  schemes: { bg: 'bg-teal-50 text-teal-700', ring: 'group-hover:ring-teal-200', title: 'Gov Scheme & Tax Hunter' },
  leaderboard: { bg: 'bg-sky-50 text-sky-700', ring: 'group-hover:ring-sky-200', title: 'Anonymous Leaderboard' },
};

export function HomeScreen({ state, score, onNavigate, onOpenNudges, onOpenPrivacy, onOpenScore }: HomeScreenProps) {
  const sortedPillars = [...PILLAR_ORDER].sort((a, b) => score.pillars[a].score - score.pillars[b].score);
  const weakest = sortedPillars[0]!;
  const bestSims = Object.values(state.sims).filter(Boolean);
  const nextNudge = NUDGES.find((n) => !state.nudgesDone[n.id]) ?? NUDGES[0]!;
  const featureModes = MODES.filter((m) => m.id !== 'home');
  const monthlySurplus = state.profile.monthlyIncomePaise - state.profile.monthlyExpensesPaise;
  const runwayMonths = state.profile.monthlyExpensesPaise > 0
    ? state.profile.emergencyFundPaise / state.profile.monthlyExpensesPaise
    : 0;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b231b] via-[#0f3025] to-[#124232] px-6 py-8 text-white shadow-card sm:px-9 sm:py-10">
        <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full bg-emerald-400/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-signal/25 blur-3xl" />

        <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_270px] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              Personal finance, by practice
            </span>
            <h1 className="mt-4 max-w-xl font-display text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-[2.6rem]">
              Try the money decision before it happens for real.
            </h1>
            <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-white/75 sm:text-[15px]">
              Interactive ₹ simulations, 60-second money drills, and a plain-language mentor. Zero jargon, zero real
              bank credentials needed.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('time-travel')}
                className="inline-flex items-center gap-2 rounded-xl bg-mint px-5 py-3 text-sm font-bold text-white shadow-glow hover:bg-[#12916e]"
              >
                Open Time Travel
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('micro-sims')}
                className="rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20"
              >
                Play today’s 60s sim
              </button>
            </div>
          </div>

          {/* Floating Glass Summary Card */}
          <div className="hidden rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md lg:block">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-200">
              <span>Live Snapshot</span>
              <span>Local Only</span>
            </div>
            <div className="mt-4 space-y-3.5">
              <div>
                <div className="text-xs text-white/60">Monthly surplus</div>
                <div className="mt-0.5 font-display text-2xl font-extrabold tabular-nums text-white">
                  {formatINR(monthlySurplus)}
                </div>
              </div>
              <div className="h-px bg-white/15" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[11px] text-white/60">WealthScore</div>
                  <div className="mt-0.5 text-lg font-bold tabular-nums text-emerald-300">{score.score}/100</div>
                </div>
                <div>
                  <div className="text-[11px] text-white/60">Runway</div>
                  <div className="mt-0.5 text-lg font-bold tabular-nums text-white">{runwayMonths.toFixed(1)} mo</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Score & Action Row */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-3xl bg-white p-6 shadow-card" aria-label="WealthScore summary">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mint">Financial Health</p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-ink">WealthScore</h2>
            </div>
            <button
              type="button"
              onClick={onOpenScore}
              className="rounded-full border border-mint/25 bg-mint/5 px-3.5 py-1.5 text-xs font-semibold text-mint hover:bg-mint/15"
            >
              See breakdown →
            </button>
          </div>
          <div className="mt-5 flex items-center gap-5">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full p-2 shadow-sm" style={scoreRingStyle(score.score)}>
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                <span className="font-display text-3xl font-extrabold leading-none tabular-nums text-ink">{score.score}</span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink/45">/ 100</span>
              </div>
            </div>
            <div>
              <span className="inline-block rounded-full bg-mint/10 px-2.5 py-0.5 text-xs font-bold text-mint">
                {score.band}
              </span>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                Weakest pillar: <span className="font-semibold text-ink">{PILLAR_META[weakest].label}</span> (
                {score.pillars[weakest].score}/100). {PILLAR_META[weakest].helper}.
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {sortedPillars.slice(0, 4).map((id) => {
              const val = score.pillars[id].score;
              return (
                <div key={id} className="rounded-xl border border-ink/5 bg-sand/70 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ink/65">{PILLAR_META[id].label}</span>
                    <span className="font-bold tabular-nums text-ink">{val}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
                    <div
                      className={`h-full rounded-full transition-all ${
                        val >= 70 ? 'bg-mint' : val >= 40 ? 'bg-amber-500' : 'bg-signal'
                      }`}
                      style={{ width: `${val}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-5">
          <section className="rounded-3xl bg-white p-6 shadow-card" aria-label="Today’s nudge">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-signal">Action Prompt</p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-ink">Today’s nudge</h2>
              </div>
              <span className="rounded-full bg-signal/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-signal">
                Demo · {nextNudge.date}
              </span>
            </div>
            <h3 className="mt-4 font-semibold text-ink">{nextNudge.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/65">{nextNudge.body}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenNudges}
                className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
              >
                Open calendar nudges
              </button>
              <span className="text-xs font-medium text-ink/50">
                {Object.values(state.nudgesDone).filter(Boolean).length}/{NUDGES.length} completed
              </span>
            </div>
          </section>

          <section
            className="rounded-3xl border border-mint/25 bg-gradient-to-br from-emerald-50/90 to-white p-6 shadow-card"
            aria-label="Privacy summary"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mint">Privacy First</p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-ink">Your data stays close</h2>
              </div>
              <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-xl bg-mint/15 text-lg">
                🛡️
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-ink/70">
              Everything stays in this browser. Before any AI call, a scrubber strips names and cities, converts exact
              amounts into bands, and redacts IDs.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="rounded-xl bg-mint px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#12916e]"
              >
                Open Privacy Inspector
              </button>
              <span className="text-xs font-medium text-ink/55">100% local preview</span>
            </div>
          </section>
        </div>
      </div>

      {/* Explore Grid */}
      <section aria-label="Explore modes">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-mint">Interactive Modules</p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-ink">Explore the sandbox</h2>
          </div>
          {bestSims.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {bestSims.map((sim) => (
                <span key={sim.challengeId} className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-ink/70 shadow-card">
                  {CHALLENGE_LABELS[sim.challengeId] ?? sim.challengeId}: <span className="font-bold text-mint">{sim.score}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {featureModes.map((m) => {
            const accent = MODE_ACCENTS[m.id] ?? { bg: 'bg-sand text-ink', ring: 'group-hover:ring-mint/30', title: m.id };
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate(m.id)}
                className="group flex items-start gap-4 rounded-2xl bg-white p-5 text-left shadow-card transition hover:-translate-y-1 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl ring-1 ring-inset ring-black/5 transition ${accent.bg} ${accent.ring}`}
                  aria-hidden="true"
                >
                  {m.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display text-[15px] font-bold text-ink">{accent.title}</span>
                    <span aria-hidden="true" className="text-ink/25 transition group-hover:translate-x-1 group-hover:text-mint">→</span>
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-ink/60">{m.blurb}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Starting Numbers */}
      <section className="rounded-3xl bg-white p-6 shadow-card" aria-label="Profile snapshot">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink/45">Profile Baseline</p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-ink">Your starting numbers</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('time-travel')}
            className="text-xs font-semibold text-mint hover:underline"
          >
            Simulate changes →
          </button>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Monthly income', value: formatINR(state.profile.monthlyIncomePaise), dot: 'bg-emerald-500' },
            { label: 'Monthly expenses', value: formatINR(state.profile.monthlyExpensesPaise), dot: 'bg-signal' },
            { label: 'Emergency fund', value: formatINR(state.profile.emergencyFundPaise), dot: 'bg-sky-500' },
            { label: 'Monthly surplus', value: formatINR(monthlySurplus), dot: 'bg-mint' },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-ink/5 bg-sand/70 px-4 py-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-ink/55">
                <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                {item.label}
              </dt>
              <dd className="mt-1 font-display text-lg font-extrabold tabular-nums text-ink">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
