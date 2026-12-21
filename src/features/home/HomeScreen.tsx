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

export function HomeScreen({ state, score, onNavigate, onOpenNudges, onOpenPrivacy, onOpenScore }: HomeScreenProps) {
  const sortedPillars = [...PILLAR_ORDER].sort((a, b) => score.pillars[a].score - score.pillars[b].score);
  const weakest = sortedPillars[0]!;
  const bestSims = Object.values(state.sims).filter(Boolean);
  const nextNudge = NUDGES.find((n) => !state.nudgesDone[n.id]) ?? NUDGES[0]!;
  const featureModes = MODES.filter((m) => m.id !== 'home');

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-ink px-6 py-7 text-white sm:px-8 sm:py-9">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-mint/30 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-signal/20 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">₹ Personal finance, by practice</p>
          <h1 className="mt-2 max-w-xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Try the money decision before it happens for real.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
            Interactive ₹ simulations, 60-second money drills and a plain-language mentor. No quizzes, no jargon, no
            real personal data needed.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('time-travel')}
              className="rounded-xl bg-mint px-5 py-2.5 text-sm font-bold text-white transition hover:bg-mint/90"
            >
              Open Time Travel
            </button>
            <button
              type="button"
              onClick={() => onNavigate('micro-sims')}
              className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              Play today’s 60s sim
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl bg-white p-5 shadow-card" aria-label="WealthScore summary">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">WealthScore</h2>
            <button type="button" onClick={onOpenScore} className="text-xs font-semibold text-mint underline-offset-2 hover:underline">
              See breakdown
            </button>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full p-1.5" style={scoreRingStyle(score.score)}>
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                <span className="text-2xl font-bold leading-none text-ink">{score.score}</span>
                <span className="text-[10px] uppercase tracking-wide text-ink/45">/ 100</span>
              </div>
            </div>
            <div>
              <div className="text-sm font-semibold text-ink">{score.band}</div>
              <p className="mt-1 text-sm leading-relaxed text-ink/65">
                Your weakest pillar is <span className="font-semibold text-ink">{PILLAR_META[weakest].label}</span> at{' '}
                {score.pillars[weakest].score}/100. {PILLAR_META[weakest].helper}.
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {sortedPillars.slice(0, 4).map((id) => (
              <div key={id} className="rounded-xl bg-sand px-3 py-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink/60">{PILLAR_META[id].label}</span>
                  <span className="font-semibold text-ink">{score.pillars[id].score}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
                  <div className={`h-full rounded-full ${score.pillars[id].score >= 70 ? 'bg-mint' : score.pillars[id].score >= 40 ? 'bg-amber-500' : 'bg-signal'}`} style={{ width: `${score.pillars[id].score}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink/50">
            A deterministic teaching score from your local profile and completed sims — not a credit score or advice.
          </p>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl bg-white p-5 shadow-card" aria-label="Today’s nudge">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Today’s nudge</h2>
              <span className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink/55">Demo · {nextNudge.date}</span>
            </div>
            <h3 className="mt-3 font-semibold text-ink">{nextNudge.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">{nextNudge.body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenNudges}
                className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/85"
              >
                Open calendar nudges
              </button>
              <span className="self-center text-xs text-ink/50">
                {Object.values(state.nudgesDone).filter(Boolean).length}/{NUDGES.length} done this demo month
              </span>
            </div>
          </section>

          <section className="rounded-2xl border border-mint/25 bg-mint/10 p-5" aria-label="Privacy summary">
            <h2 className="text-lg font-bold text-ink">Your data stays close</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/70">
              Your profile lives in this browser. Before any AI request, a scrubber drops your nickname and city, turns
              exact amounts into bands and redacts identifiers. See the exact JSON in the Privacy Inspector.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="rounded-xl bg-mint px-4 py-2 text-sm font-semibold text-white transition hover:bg-mint/90"
              >
                Open Privacy Inspector
              </button>
              <span className="text-xs text-ink/55">No request is sent by opening it.</span>
            </div>
          </section>
        </div>
      </div>

      <section aria-label="Explore modes">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Explore the sandbox</h2>
          {bestSims.length > 0 && (
            <div className="hidden flex-wrap gap-1.5 sm:flex">
              {bestSims.map((sim) => (
                <span key={sim.challengeId} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-ink/65 shadow-card">
                  {CHALLENGE_LABELS[sim.challengeId] ?? sim.challengeId}: <span className="font-bold text-mint">{sim.score}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {featureModes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onNavigate(m.id)}
              className="group flex items-start gap-3 rounded-2xl bg-white p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-xl" aria-hidden="true">{m.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{m.id === 'time-travel' ? 'Time-Travel Sandbox' : m.id === 'micro-sims' ? 'Daily 60s Micro-Sims' : m.id === 'crash' ? '60s Market Crash Panic-Test' : m.id === 'mentor' ? 'Vernacular Voice Mentor' : m.id === 'schemes' ? 'Gov Scheme & Tax Hunter' : 'Anonymous Leaderboard'}</span>
                  <span aria-hidden="true" className="text-ink/25 transition group-hover:translate-x-0.5 group-hover:text-mint">→</span>
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-ink/65">{m.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-card" aria-label="Profile snapshot">
        <h2 className="text-lg font-bold text-ink">Your starting numbers</h2>
        <p className="mt-1 text-sm text-ink/60">Used by Time Travel and WealthScore. You can edit these assumptions in Time Travel.</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Monthly income', formatINR(state.profile.monthlyIncomePaise)],
            ['Monthly expenses', formatINR(state.profile.monthlyExpensesPaise)],
            ['Emergency fund', formatINR(state.profile.emergencyFundPaise)],
            ['Monthly surplus', formatINR(state.profile.monthlyIncomePaise - state.profile.monthlyExpensesPaise)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-sand px-3.5 py-3">
              <dt className="text-xs text-ink/55">{label}</dt>
              <dd className="mt-0.5 text-base font-bold tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
