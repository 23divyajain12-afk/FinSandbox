import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { CrashAction, CrashDecision, CrashResult, LocalAppState } from '@shared/types';
import { runCrash, type CrashScenario } from '@/engine/crash';
import { formatINR } from '@/lib/formatINR';
import { localDayKey } from '@/lib/dates';
import { ScoreSubmit } from '@/features/leaderboard/ScoreSubmit';
import type { OutboundPreview } from '@/ai/buildRequests';
import scenariosRaw from '@/data/crashScenarios.json';

const SCENARIO = (scenariosRaw as CrashScenario[])[0]!;
const CORPUS_PAISE = 50000000; // ₹5,00,000 practice corpus
const DECISION_MONTHS = [1, 3, 6];

const PROMPTS = [
  {
    headline: '“MARKET CRASH”',
    body: 'Headlines scream that markets have crashed. Your equity investments are down sharply on paper. What do you do?',
  },
  {
    headline: '“It could get worse”',
    body: 'Another rough month. Experts on TV disagree, and your portfolio still looks red. What now?',
  },
  {
    headline: '“Book your losses?”',
    body: 'Recovery is slow. A friend says you should sell now and wait for clarity. What do you do?',
  },
] as const;

const CHOICES: { action: CrashAction; label: string; helper: string }[] = [
  { action: 'hold', label: 'Stay invested — do nothing', helper: 'Keep your current mix and ride it out.' },
  { action: 'rebalance', label: 'Rebalance to my target mix', helper: 'Bring equity/debt back to your chosen split.' },
  { action: 'sell', label: 'Sell equity now', helper: 'Move your equity into debt at the fallen value.' },
];

const LESSON: Record<string, string> = {
  panic_sell_locks_loss:
    'Selling during the fall locked in the loss and moved you out of the recovery. The “hold on” baseline ended higher.',
  stayed_the_course:
    'You stayed with your plan through the fall and recovery, so your ending value is close to the “hold on” baseline.',
  mixed_recovery:
    'Your choices changed your ending value compared with simply holding on. Rebalancing and selling have real trade-offs.',
};

interface CrashScreenProps {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
  onOutbound: (preview: OutboundPreview) => void;
}

export function CrashScreen({ state, setState, onOutbound }: CrashScreenProps) {
  const [phase, setPhase] = useState<'intro' | 'playing' | 'done'>('intro');
  const [remaining, setRemaining] = useState(60);
  const [equityPct, setEquityPct] = useState(60);
  const [step, setStep] = useState(0);
  const [decisions, setDecisions] = useState<CrashDecision[]>([]);
  const [result, setResult] = useState<CrashResult | null>(null);
  const startedAtRef = useRef(0);
  const finishRef = useRef<(all: CrashDecision[], seconds: number) => void>(() => {});
  const best = state.sims['crash-panic-v1'];

  const finish = (all: CrashDecision[], seconds: number) => {
    const res = runCrash(SCENARIO, all, CORPUS_PAISE, equityPct / 100);
    setResult(res);
    setPhase('done');
    const now = new Date();
    const sim = {
      challengeId: 'crash-panic-v1' as const,
      score: res.score,
      outcome: res.score >= 85 ? ('safe' as const) : res.score >= 50 ? ('caution' as const) : ('loss' as const),
      dayKey: localDayKey(now),
      durationMs: Math.round(Math.min(60, seconds) * 1000),
      completedAt: now.toISOString(),
    };
    setState((s) => {
      const prev = s.sims[sim.challengeId];
      if (prev && prev.score >= sim.score) return s;
      return { ...s, sims: { ...s.sims, [sim.challengeId]: sim } };
    });
  };
  finishRef.current = finish;

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - startedAtRef.current) / 1000;
      setRemaining(Math.max(0, Math.ceil(60 - elapsed)));
      if (elapsed >= 60) {
        window.clearInterval(id);
        // Timeout: missing decisions default to "hold" in the engine.
        finishRef.current([], 60);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [phase]);

  const start = () => {
    startedAtRef.current = Date.now();
    setStep(0);
    setDecisions([]);
    setResult(null);
    setRemaining(60);
    setPhase('playing');
  };

  const decide = (action: CrashAction) => {
    if (phase !== 'playing') return;
    const month = DECISION_MONTHS[step] ?? step + 1;
    const next = [...decisions, { month, action }];
    setDecisions(next);
    if (step >= DECISION_MONTHS.length - 1) {
      const seconds = (Date.now() - startedAtRef.current) / 1000;
      finish(next, seconds);
    } else {
      setStep(step + 1);
    }
  };

  const prompt = PROMPTS[Math.min(step, PROMPTS.length - 1)]!;
  const timeoutUsed = phase === 'done' && decisions.length < DECISION_MONTHS.length;
  const finalEquityPct = useMemo(() => equityPct / 100, [equityPct]);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mint">60-second market crash panic-test</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Would you panic-sell?</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">
          A practice corpus of {formatINR(CORPUS_PAISE)} faces a sharp market fall. Make three calls in 60 seconds and see
          how your choices compare with simply holding on. This is a simulation, not a prediction or advice.
        </p>
      </header>

      <section className="overflow-hidden rounded-2xl bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-ink px-5 py-4 text-white">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.16em] text-white/60">Panic-test scenario</div>
            <div className="mt-0.5 text-sm text-white/85">
              {SCENARIO.title} · equity sleeve {equityPct}% · debt {100 - equityPct}%
            </div>
          </div>
          {phase === 'playing' && (
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wide text-white/55">Time left</div>
              <div className={`text-2xl font-bold tabular-nums ${remaining <= 10 ? 'text-signal' : ''}`}>{remaining}s</div>
            </div>
          )}
        </div>

        <div className="p-5">
          {phase === 'intro' && (
            <div>
              <h2 className="text-lg font-bold text-ink">Set your starting mix</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                A typical long-term portfolio holds both equity and debt. Choose how your practice corpus is split before
                the storm hits. The scenario models an equity fall of {(SCENARIO.equityDrawdownBps / 100).toFixed(0)}% followed by a
                gradual recovery over {SCENARIO.recoveryMonths} months.
              </p>
              <label className="mt-4 block rounded-2xl bg-sand p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-ink">Equity share</span>
                  <span className="text-base font-bold text-mint">{equityPct}% equity / {100 - equityPct}% debt</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={equityPct}
                  onChange={(e) => setEquityPct(Number(e.target.value))}
                  className="mt-3 h-2 w-full cursor-pointer accent-mint"
                  aria-label="Equity share"
                />
              </label>
              <button
                type="button"
                onClick={start}
                className="mt-4 w-full rounded-xl bg-mint px-4 py-3 text-sm font-bold text-white transition hover:bg-mint/90 sm:w-auto sm:px-6"
              >
                Start 60s panic-test
              </button>
              {best && (
                <p className="mt-3 text-xs text-ink/55">
                  Your best on this device: <span className="font-semibold text-ink">{best.score}/100</span>
                </p>
              )}
            </div>
          )}

          {phase === 'playing' && (
            <div>
              <div className="flex items-center gap-2" aria-label={`Decision ${step + 1} of ${DECISION_MONTHS.length}`}>
                {DECISION_MONTHS.map((m, i) => (
                  <div
                    key={m}
                    className={`h-1.5 flex-1 rounded-full ${i < step ? 'bg-mint' : i === step ? 'bg-ink' : 'bg-ink/10'}`}
                  />
                ))}
              </div>
              <div className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-signal">{prompt.headline}</div>
              <p className="mt-2 text-[15px] leading-relaxed text-ink/85">{prompt.body}</p>
              <p className="mt-1 text-xs text-ink/50">Decision {step + 1} of {DECISION_MONTHS.length} · month {DECISION_MONTHS[step]}</p>

              <div className="mt-4 grid gap-2.5">
                {CHOICES.map((choice) => (
                  <button
                    key={choice.action}
                    type="button"
                    onClick={() => decide(choice.action)}
                    className="flex w-full items-start justify-between gap-4 rounded-xl border border-ink/15 bg-white px-4 py-3 text-left transition hover:border-mint hover:bg-mint/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-ink">{choice.label}</span>
                      <span className="mt-0.5 block text-xs text-ink/55">{choice.helper}</span>
                    </span>
                    <span aria-hidden="true" className="mt-0.5 text-ink/30">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {phase === 'done' && result && (
            <div>
              <div className="flex flex-wrap items-center gap-4">
                <div
                  className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full text-white ${
                    result.score >= 85 ? 'bg-mint' : result.score >= 50 ? 'bg-amber-500' : 'bg-signal'
                  }`}
                >
                  <span className="text-2xl font-bold leading-none">{result.score}</span>
                  <span className="mt-0.5 text-[10px] uppercase tracking-wide">/ 100</span>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    {result.lessonKey === 'panic_sell_locks_loss'
                      ? 'Panic-selling locked in the fall.'
                      : result.lessonKey === 'stayed_the_course'
                        ? 'You stayed the course.'
                        : 'Mixed outcome — here is why.'}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink/65">{LESSON[result.lessonKey] ?? ''}</p>
                  {timeoutUsed && (
                    <p className="mt-1 text-xs text-ink/55">
                      Time ran out, so any decisions you did not make were treated as “stay invested”.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-ink/10 bg-sand p-4">
                  <div className="text-xs text-ink/55">Your ending value</div>
                  <div className="mt-1 text-xl font-bold tabular-nums text-ink">{formatINR(result.endingValuePaise)}</div>
                </div>
                <div className="rounded-xl border border-ink/10 bg-sand p-4">
                  <div className="text-xs text-ink/55">If you simply held on</div>
                  <div className="mt-1 text-xl font-bold tabular-nums text-mint">{formatINR(result.baselineValuePaise)}</div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-ink/10 bg-white p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-ink/50">Your decisions</div>
                {result.decisions.length === 0 ? (
                  <p className="mt-2 text-sm text-ink/65">No decisions recorded — treated as holding through.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-sm text-ink/80">
                    {result.decisions.map((d) => (
                      <li key={`${d.month}-${d.action}`}>
                        Month {d.month}: <span className="font-semibold text-ink">{CHOICES.find((c) => c.action === d.action)?.label ?? d.action}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-xs text-ink/50">
                  Starting corpus {formatINR(CORPUS_PAISE)} · {Math.round(finalEquityPct * 100)}% equity. Simplified model with fixed debt growth and linear recovery.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={start}
                  className="rounded-xl bg-mint px-4 py-2 text-sm font-semibold text-white transition hover:bg-mint/90"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('intro')}
                  className="rounded-xl border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-sand"
                >
                  Change starting mix
                </button>
              </div>

              <div className="mt-5">
                <ScoreSubmit
                  challengeId="crash-panic-v1"
                  score={result.score}
                  state={state}
                  setState={setState}
                  onOutbound={onOutbound}
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
