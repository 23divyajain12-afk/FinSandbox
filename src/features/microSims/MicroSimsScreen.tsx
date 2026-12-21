import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { ChallengeId, LocalAppState, SimResult } from '@shared/types';
import { pickDaily, scoreMicroSim } from '@/engine/microSims';
import { localDayKey } from '@/lib/dates';
import { formatINR } from '@/lib/formatINR';
import { ScoreSubmit } from '@/features/leaderboard/ScoreSubmit';
import type { OutboundPreview } from '@/ai/buildRequests';
import upiRaw from '@/data/upiScenarios.json';
import finePrintRaw from '@/data/finePrintCases.json';

type MicroTab = 'upi-scam' | 'fine-print';

interface UpiOption { id: string; label: string; safe: boolean; explanation: string }
interface UpiScenario { id: string; prompt: string; amountPaise: number; options: UpiOption[] }
interface FinePrintOption { id: string; label: string; correct: boolean; explanation: string }
interface FinePrintCase { id: string; title: string; lines: string[]; question: string; options: FinePrintOption[]; trap: string }

const UPI_SCENARIOS = upiRaw as UpiScenario[];
const FINE_CASES = finePrintRaw as FinePrintCase[];

interface MicroSimsScreenProps {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
  onOutbound: (preview: OutboundPreview) => void;
}

export function MicroSimsScreen({ state, setState, onOutbound }: MicroSimsScreenProps) {
  const [tab, setTab] = useState<MicroTab>('upi-scam');
  const [phase, setPhase] = useState<'intro' | 'playing' | 'done'>('intro');
  const [remaining, setRemaining] = useState(60);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [result, setResult] = useState<SimResult | null>(null);
  const startedAtRef = useRef(0);
  const finishRef = useRef<(correct: boolean, seconds: number) => void>(() => {});

  const dayKey = useMemo(() => localDayKey(), []);
  const upi = useMemo(() => pickDaily(UPI_SCENARIOS, `${dayKey}:upi`), [dayKey]);
  const fine = useMemo(() => pickDaily(FINE_CASES, `${dayKey}:fine`), [dayKey]);
  const challengeId: ChallengeId = tab === 'upi-scam' ? 'upi-scam-v1' : 'fine-print-v1';
  const best = state.sims[challengeId];

  const finish = (correct: boolean, seconds: number) => {
    const now = new Date();
    const res = scoreMicroSim(tab, correct, seconds, localDayKey(now), now.toISOString());
    setResult(res);
    setPhase('done');
    setState((s) => {
      const prev = s.sims[res.challengeId];
      if (prev && prev.score >= res.score) return s;
      return { ...s, sims: { ...s.sims, [res.challengeId]: res } };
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
        finishRef.current(false, 60);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [phase]);

  const switchTab = (next: MicroTab) => {
    if (next === tab) return;
    setTab(next);
    setPhase('intro');
    setRemaining(60);
    setSelectedId(null);
    setResult(null);
  };

  const start = () => {
    startedAtRef.current = Date.now();
    setSelectedId(null);
    setResult(null);
    setRemaining(60);
    setPhase('playing');
  };

  const choose = (correct: boolean, optionId: string) => {
    if (phase !== 'playing') return;
    const seconds = (Date.now() - startedAtRef.current) / 1000;
    setSelectedId(optionId);
    finish(correct, Math.min(60, seconds));
  };

  const timedOut = phase === 'done' && selectedId === null;
  const chosenUpi = upi.options.find((o) => o.id === selectedId);
  const chosenFine = fine.options.find((o) => o.id === selectedId);
  const explanation = timedOut
    ? tab === 'upi-scam'
      ? upi.options.find((o) => o.safe)?.explanation
      : fine.options.find((o) => o.correct)?.explanation
    : tab === 'upi-scam'
      ? chosenUpi?.explanation
      : chosenFine?.explanation;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mint">Daily 60-second micro-sims</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Spot the trap in 60 seconds</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">
          One real-life money situation a day. No quizzes — just make the call and see what happens. Today is {dayKey}.
        </p>
      </header>

      <div className="flex gap-2" role="tablist" aria-label="Micro-sim type">
        {(
          [
            ['upi-scam', 'UPI Scam', '📲'],
            ['fine-print', 'Fine-Print X-Ray', '🔎'],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => switchTab(id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === id ? 'bg-ink text-white' : 'bg-white text-ink shadow-card hover:bg-white/80'
            }`}
          >
            <span className="mr-1.5" aria-hidden="true">{icon}</span>
            {label}
          </button>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/10 bg-ink px-5 py-4 text-white">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.16em] text-white/60">
              {tab === 'upi-scam' ? 'UPI scam simulation' : 'Fine-print X-Ray'}
            </div>
            <div className="mt-0.5 text-sm text-white/85">
              {tab === 'upi-scam' ? `A payment request for ${formatINR(upi.amountPaise)}` : fine.title}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right" aria-live="off">
              <div className="text-[11px] uppercase tracking-wide text-white/55">Time left</div>
              <div className={`text-2xl font-bold tabular-nums ${remaining <= 10 && phase === 'playing' ? 'text-signal' : ''}`}>
                {remaining}s
              </div>
            </div>
          </div>
        </div>
        <div className="h-1.5 w-full bg-white/10" aria-hidden="true">
          <div
            className={`h-full transition-[width] duration-200 ease-linear ${remaining <= 10 ? 'bg-signal' : 'bg-mint'}`}
            style={{ width: `${(remaining / 60) * 100}%` }}
          />
        </div>

        <div className="p-5">
          {phase === 'intro' && (
            <div>
              <h2 className="text-lg font-bold text-ink">Today’s challenge</h2>
              {tab === 'upi-scam' ? (
                <p className="mt-2 text-[15px] leading-relaxed text-ink/80">{upi.prompt}</p>
              ) : (
                <div className="mt-2 rounded-xl border border-ink/10 bg-sand p-4">
                  <div className="text-xs font-semibold uppercase tracking-wide text-ink/50">Offer details</div>
                  <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink/80">
                    {fine.lines.map((line) => (
                      <li key={line} className="flex gap-2">
                        <span aria-hidden="true" className="text-ink/35">•</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="mt-4 text-sm text-ink/60">
                You get 60 seconds. Read carefully, make one choice, and see the consequence.
              </p>
              <button
                type="button"
                onClick={start}
                className="mt-4 w-full rounded-xl bg-mint px-4 py-3 text-sm font-bold text-white transition hover:bg-mint/90 sm:w-auto sm:px-6"
              >
                Start 60s challenge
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
              {tab === 'upi-scam' ? (
                <p className="text-[15px] leading-relaxed text-ink/85">{upi.prompt}</p>
              ) : (
                <div>
                  <div className="rounded-xl border border-ink/10 bg-sand p-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-ink/50">{fine.title}</div>
                    <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink/85">
                      {fine.lines.map((line) => (
                        <li key={line} className="flex gap-2">
                          <span aria-hidden="true" className="text-ink/35">•</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-4 font-semibold text-ink">{fine.question}</p>
                </div>
              )}

              <div className="mt-4 space-y-2.5">
                {(tab === 'upi-scam' ? upi.options : fine.options).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => choose('safe' in opt ? opt.safe : opt.correct, opt.id)}
                    className="flex w-full items-start gap-3 rounded-xl border border-ink/15 bg-white px-4 py-3 text-left text-sm font-medium text-ink transition hover:border-mint hover:bg-mint/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
                  >
                    <span className="mt-0.5 inline-block h-4 w-4 shrink-0 rounded-full border-2 border-ink/25" aria-hidden="true" />
                    <span>{opt.label}</span>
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
                    result.outcome === 'safe' ? 'bg-mint' : result.outcome === 'caution' ? 'bg-amber-500' : 'bg-signal'
                  }`}
                >
                  <span className="text-2xl font-bold leading-none">{result.score}</span>
                  <span className="mt-0.5 text-[10px] uppercase tracking-wide">/ 100</span>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    {timedOut
                      ? 'Time’s up — the moment passed.'
                      : result.outcome === 'safe'
                        ? 'Safe move.'
                        : result.outcome === 'caution'
                          ? 'Good call — and quick.'
                          : 'That could cost you.'}
                  </h2>
                  <p className="mt-1 text-sm text-ink/65">
                    {timedOut
                      ? 'In a real situation, pausing too long can also mean missing the safe option. Here is what to do next time:'
                      : 'Here is why:'}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-ink/10 bg-sand p-4 text-sm leading-relaxed text-ink/85">
                {explanation}
              </div>

              {tab === 'fine-print' && (
                <p className="mt-3 text-xs text-ink/55">
                  Trap: <span className="font-semibold text-ink">{fine.trap}</span>
                </p>
              )}

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {(tab === 'upi-scam' ? upi.options : fine.options).map((opt) => {
                  const isCorrect = 'safe' in opt ? opt.safe : opt.correct;
                  const isChosen = opt.id === selectedId;
                  return (
                    <div
                      key={opt.id}
                      className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                        isCorrect
                          ? 'border-mint/50 bg-mint/10 text-ink'
                          : isChosen
                            ? 'border-signal/50 bg-signal/10 text-ink'
                            : 'border-ink/10 bg-white text-ink/55'
                      }`}
                    >
                      <span className="mr-1.5 font-semibold" aria-hidden="true">
                        {isCorrect ? '✓' : isChosen ? '✕' : '·'}
                      </span>
                      {opt.label}
                      {isChosen && <span className="ml-1.5 text-xs font-semibold text-ink/60">(your pick)</span>}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={start}
                  className="rounded-xl bg-mint px-4 py-2 text-sm font-semibold text-white transition hover:bg-mint/90"
                >
                  Play again
                </button>
                <button
                  type="button"
                  onClick={() => switchTab(tab === 'upi-scam' ? 'fine-print' : 'upi-scam')}
                  className="rounded-xl border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-sand"
                >
                  Try the other 60s sim
                </button>
              </div>

              <div className="mt-5">
                <ScoreSubmit
                  challengeId={challengeId}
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

      <p className="text-xs leading-relaxed text-ink/50">
        Educational simulation only. Scenarios are illustrative; always verify offers and payment requests in the official app.
      </p>
    </div>
  );
}
