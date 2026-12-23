import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CrashAction, CrashDecision, LocalAppState } from '@shared/types';
import type { OutboundPreview } from '@/ai/buildRequests';
import { runCrash, type CrashScenario } from '@/engine/crash';
import { formatCompactINR, formatINR } from '@/lib/formatINR';
import { ScoreSubmit } from '@/features/leaderboard/ScoreSubmit';
import { PageHero } from '@/components/ui/PageHero';

interface Props {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
  onOutbound: (preview: OutboundPreview) => void;
}

const INITIAL_CORPUS_PAISE = 10000000; // ₹1,00,000
const EQUITY_PCT = 0.7; // 70% equity / 30% debt

const SCENARIO: CrashScenario = {
  id: 'nifty-2020-style',
  title: 'Sudden 30% Market Crash',
  equityDrawdownBps: 3000, // -30% equity shock at Month 0
  recoveryMonths: 10,
  months: 12,
};

const HEADLINES: string[] = [
  'Month 1: NIFTY plunges sharply on global sell-off',
  'Month 2: FIIs pull out — panic across retail groups',
  'Month 3: Analysts divided on bottom; volatility high',
  'Month 4: Earnings dip, but blue-chips hold support',
  'Month 5: Early signs of stability as fear cools',
  'Month 6: Domestic SIP inflows hit a record high',
  'Month 7: Recovery gathers pace across broad market',
  'Month 8: Index climbs back above 200-day average',
  'Month 9: Sentiment flips cautiously optimistic',
  'Month 10: Pre-crash levels nearly reclaimed',
  'Month 11: Long-term holders back in the green',
  'Month 12: One year later — calm after the storm',
];

const LESSON_TEXT: Record<string, { title: string; body: string }> = {
  panic_sell_locks_loss: {
    title: 'Panic selling locked in the loss',
    body: 'Moving to cash after a drop means you took the full drawdown and missed the recovery. Historically, staying invested or rebalancing beats exiting at the bottom.',
  },
  stayed_the_course: {
    title: 'You stayed the course',
    body: 'Holding or rebalancing during a drawdown lets your equity sleeve recover its full value — turning a scary drop into a temporary blip.',
  },
  mixed_recovery: {
    title: 'Partial recovery',
    body: 'Your decisions cushioned some swings, but steady discipline usually outperforms trying to time a crash.',
  },
};

/** Build month-by-month path using the exact same rules as runCrash(). */
function buildSeries(decisions: CrashDecision[]) {
  const shockFactor = 1 - SCENARIO.equityDrawdownBps / 10000;
  const recoveryPerMonthBps = SCENARIO.equityDrawdownBps / SCENARIO.recoveryMonths;
  const debtRate = 600 / 12 / 10000;

  let equity = INITIAL_CORPUS_PAISE * EQUITY_PCT * shockFactor;
  let debt = INITIAL_CORPUS_PAISE * (1 - EQUITY_PCT);
  let baseEq = equity;
  let baseDebt = debt;
  let soldAtLoss = false;

  const byMonth = new Map<number, CrashAction>();
  for (const d of decisions) byMonth.set(d.month, d.action);

  const rows = [
    {
      month: 0,
      label: 'Crash',
      yours: Math.round((equity + debt) / 100),
      hold: Math.round((baseEq + baseDebt) / 100),
    },
  ];

  for (let m = 1; m <= SCENARIO.months; m++) {
    const action = byMonth.get(m) ?? 'hold';
    if (action === 'sell' && equity > 0) {
      debt += equity;
      equity = 0;
      soldAtLoss = true;
    } else if (action === 'rebalance' && !soldAtLoss && equity + debt > 0) {
      const total = equity + debt;
      equity = total * EQUITY_PCT;
      debt = total * (1 - EQUITY_PCT);
    }

    const recBps = m <= SCENARIO.recoveryMonths ? recoveryPerMonthBps : 0;
    equity = equity * (1 + recBps / 10000);
    debt = debt * (1 + debtRate);

    baseEq = baseEq * (1 + recBps / 10000);
    baseDebt = baseDebt * (1 + debtRate);

    rows.push({
      month: m,
      label: `M${m}`,
      yours: Math.round((equity + debt) / 100),
      hold: Math.round((baseEq + baseDebt) / 100),
    });
  }

  return { rows, soldAtLoss };
}

export function CrashScreen({ state, setState, onOutbound }: Props) {
  const [running, setRunning] = useState(false);
  const [month, setMonth] = useState(0);
  const [decisions, setDecisions] = useState<CrashDecision[]>([]);
  const timer = useRef<number | null>(null);

  const done = month >= SCENARIO.months;

  useEffect(() => {
    if (!running || done) return;
    timer.current = window.setInterval(() => {
      setMonth((m) => {
        const next = m + 1;
        if (next >= SCENARIO.months) setRunning(false);
        return Math.min(SCENARIO.months, next);
      });
    }, 2000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [running, done]);

  const activeDecisions = useMemo(
    () => decisions.filter((d) => d.month <= month),
    [decisions, month],
  );

  const { rows, soldAtLoss } = useMemo(() => buildSeries(activeDecisions), [activeDecisions]);
  const visibleRows = rows.slice(0, month + 1);
  const currentRow = visibleRows[visibleRows.length - 1]!;

  const result = useMemo(
    () => runCrash(SCENARIO, activeDecisions, INITIAL_CORPUS_PAISE, EQUITY_PCT),
    [activeDecisions],
  );

  const start = () => {
    setDecisions([]);
    setMonth(1);
    setRunning(true);
  };

  const act = (action: CrashAction) => {
    if (month === 0 || done) return;
    setDecisions((prev) => {
      const rest = prev.filter((d) => d.month !== month);
      return [...rest, { month, action }];
    });
    if (month < SCENARIO.months) {
      setMonth((m) => {
        const next = m + 1;
        if (next >= SCENARIO.months) setRunning(false);
        return next;
      });
    } else {
      setRunning(false);
    }
  };

  const currentValPaise = currentRow.yours * 100;
  const currentHoldPaise = currentRow.hold * 100;
  const returnPct = ((currentValPaise - INITIAL_CORPUS_PAISE) / INITIAL_CORPUS_PAISE) * 100;
  const holdPct = ((currentHoldPaise - INITIAL_CORPUS_PAISE) / INITIAL_CORPUS_PAISE) * 100;
  const finalReturnPct = ((result.endingValuePaise - INITIAL_CORPUS_PAISE) / INITIAL_CORPUS_PAISE) * 100;
  const finalHoldPct = ((result.baselineValuePaise - INITIAL_CORPUS_PAISE) / INITIAL_CORPUS_PAISE) * 100;
  const lesson = LESSON_TEXT[result.lessonKey] ?? LESSON_TEXT.mixed_recovery!;

  return (
    <div className="space-y-5">
      <PageHero
        eyebrow="Market Crash Panic-Test"
        title="The market just dropped 30%. What do you do?"
        description="Practice portfolio of ₹1,00,000 (70% equity / 30% debt). Make one choice per month over a 12-month recovery and compare against simply holding."
        right={
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-left backdrop-blur-md lg:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              Discipline score
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
              {done ? result.score : '—'}
              <span className="text-sm font-semibold text-white/55"> / 100</span>
            </p>
            <p className="mt-0.5 text-xs font-medium text-white/65">
              Month {month} of {SCENARIO.months}
            </p>
          </div>
        }
      />

      <section className="overflow-hidden rounded-3xl bg-ink text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div>
            <span className="text-xs uppercase tracking-[0.16em] text-white/50">
              {SCENARIO.title}
            </span>
            <div className="mt-1 text-sm font-semibold">
              Month {month} of {SCENARIO.months}
              {soldAtLoss && <span className="ml-2 text-signal">· Exited to cash</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={start}
              className="rounded-full bg-mint px-4 py-2 text-xs font-bold text-white"
            >
              {month === 0 || done ? 'Start simulation' : 'Restart'}
            </button>
            {month > 0 && !done && (
              <button
                type="button"
                onClick={() => setRunning((v) => !v)}
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold"
              >
                {running ? 'Pause' : 'Resume'}
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_280px]">
          <div className="border-b border-white/10 p-4 md:border-b-0 md:border-r">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={visibleRows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="crashFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#e86f3a" stopOpacity="0.32" />
                      <stop offset="1" stopColor="#e86f3a" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,.08)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#b7c5be', fontSize: 11 }} />
                  <YAxis
                    tickFormatter={(v) => formatCompactINR(v * 100)}
                    tick={{ fill: '#b7c5be', fontSize: 11 }}
                    width={54}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    formatter={(val, name) => [formatINR(Number(val) * 100), name]}
                    contentStyle={{
                      background: '#10231b',
                      border: '1px solid rgba(255,255,255,.15)',
                      borderRadius: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="yours"
                    name="Your portfolio"
                    stroke="#e86f3a"
                    strokeWidth={3}
                    fill="url(#crashFill)"
                  />
                  <Line
                    type="monotone"
                    dataKey="hold"
                    name="Disciplined hold"
                    stroke="#8ff6d0"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {month > 0 && !done && (
              <div
                role="status"
                className="mx-2 mb-2 rounded-xl border border-signal/30 bg-signal/15 px-4 py-3 text-sm"
              >
                <span className="font-bold text-signal">NEWS: </span>
                {HEADLINES[Math.min(month - 1, HEADLINES.length - 1)]}
              </div>
            )}
          </div>

          <aside className="p-5">
            <div className="text-xs uppercase tracking-[0.16em] text-white/50">Your portfolio</div>
            <div className="mt-1 text-3xl font-bold tabular-nums">{formatINR(currentValPaise)}</div>
            <div className={`mt-1 text-sm font-semibold ${returnPct >= 0 ? 'text-mint' : 'text-signal'}`}>
              {returnPct >= 0 ? '+' : ''}
              {returnPct.toFixed(1)}% vs start
            </div>
            <div className="mt-1 text-xs text-white/50">
              Hold baseline: {holdPct >= 0 ? '+' : ''}
              {holdPct.toFixed(1)}%
            </div>

            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={() => act('rebalance')}
                disabled={month === 0 || done || soldAtLoss}
                className="rounded-xl bg-mint px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                Rebalance (buy dip to 70/30)
              </button>
              <button
                type="button"
                onClick={() => act('hold')}
                disabled={month === 0 || done}
                className="rounded-xl border border-white/20 px-4 py-3 text-sm font-semibold disabled:opacity-40"
              >
                Hold steady
              </button>
              <button
                type="button"
                onClick={() => act('sell')}
                disabled={month === 0 || done || soldAtLoss}
                className="rounded-xl bg-signal px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                Panic sell to cash
              </button>
            </div>

            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-mint transition-all"
                style={{ width: `${(month / SCENARIO.months) * 100}%` }}
              />
            </div>
            <div className="mt-1 text-right text-xs text-white/50">
              {SCENARIO.months - month} month{SCENARIO.months - month === 1 ? '' : 's'} left
            </div>
          </aside>
        </div>
      </section>

      {done && (
        <section className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Outcome label="Your final value" value={formatINR(result.endingValuePaise)} pct={finalReturnPct} />
            <Outcome
              label="Disciplined hold"
              value={formatINR(result.baselineValuePaise)}
              pct={finalHoldPct}
              mint
            />
            <div className="rounded-2xl bg-white p-5 shadow-card">
              <div className="text-xs text-ink/55">Discipline score</div>
              <div className="mt-1 text-2xl font-bold text-ink">{result.score} / 100</div>
              <div className="mt-1 text-xs text-ink/55">Higher = stayed closer to recovery</div>
            </div>
          </div>

          <div className="rounded-2xl border border-mint/30 bg-mint/10 p-5 text-ink">
            <h3 className="font-bold">{lesson.title}</h3>
            <p className="mt-1 text-sm text-ink/75">{lesson.body}</p>
          </div>

          <ScoreSubmit
            challengeId="crash-panic-v1"
            score={result.score}
            state={state}
            setState={setState}
            onOutbound={onOutbound}
          />
        </section>
      )}
    </div>
  );
}

function Outcome({
  label,
  value,
  pct,
  mint = false,
}: {
  label: string;
  value: string;
  pct: number;
  mint?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-card">
      <div className="text-xs text-ink/55">{label}</div>
      <div className="mt-1 text-2xl font-bold text-ink">{value}</div>
      <div className={`mt-1 text-sm font-semibold ${mint || pct >= 0 ? 'text-mint' : 'text-signal'}`}>
        {pct >= 0 ? '+' : ''}
        {pct.toFixed(1)}%
      </div>
    </div>
  );
}
