import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { LocalAppState, TimeTravelInput, TimeTravelSnapshot } from '@shared/types';
import { projectTimeTravel } from '@/engine/projection';
import { formatCompactINR, formatINR } from '@/lib/formatINR';
import { Slider } from '@/components/ui/Slider';

interface TimeTravelScreenProps {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
}

const WARNING_TEXT: Record<string, string> = {
  SIP_EXCEEDS_SURPLUS: 'Your monthly SIP is larger than your monthly surplus. Try lowering the SIP or expenses.',
  RETURN_BELOW_INFLATION: 'Your assumed return is below inflation, so the real (today’s-money) value falls over time.',
};

function snapshotValue(snapshot: TimeTravelSnapshot): number {
  return projectTimeTravel(snapshot.input).finalRealPaise;
}

function newId(): string {
  return `snap-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function TimeTravelScreen({ state, setState }: TimeTravelScreenProps) {
  const [input, setInput] = useState<TimeTravelInput>(() => ({
    monthlyIncomePaise: state.profile.monthlyIncomePaise,
    monthlyExpensesPaise: state.profile.monthlyExpensesPaise,
    currentSavingsPaise: state.profile.emergencyFundPaise,
    monthlySipPaise: Math.max(0, state.profile.monthlyIncomePaise - state.profile.monthlyExpensesPaise),
    expectedReturnBps: 1200,
    inflationBps: 600,
    horizonYears: 10,
  }));

  const projection = useMemo(() => projectTimeTravel(input), [input]);
  const chartData = useMemo(
    () =>
      projection.points.map((p) => ({
        year: p.year,
        nominal: p.nominalPaise / 100,
        real: p.realPaise / 100,
        invested: p.investedPaise / 100,
      })),
    [projection],
  );

  const baseline = state.snapshots.find((s) => s.id === state.baselineSnapshotId) ?? null;
  const baselineResult = useMemo(() => (baseline ? projectTimeTravel(baseline.input) : null), [baseline]);

  const update = <K extends keyof TimeTravelInput>(key: K, value: TimeTravelInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  const saveSnapshot = () => {
    const snap: TimeTravelSnapshot = {
      id: newId(),
      label: `Scenario ${state.snapshots.length + 1}`,
      createdAt: new Date().toISOString(),
      input: { ...input },
    };
    setState((s) => ({
      ...s,
      snapshots: [...s.snapshots, snap].slice(-6),
      baselineSnapshotId: s.baselineSnapshotId ?? snap.id,
    }));
  };

  const removeSnapshot = (id: string) => {
    setState((s) => ({
      ...s,
      snapshots: s.snapshots.filter((snap) => snap.id !== id),
      baselineSnapshotId: s.baselineSnapshotId === id ? undefined : s.baselineSnapshotId,
    }));
  };

  const rows = baselineResult
    ? [
        { label: 'Final value (nominal)', base: baselineResult.finalNominalPaise, cur: projection.finalNominalPaise },
        { label: 'In today’s money (real)', base: baselineResult.finalRealPaise, cur: projection.finalRealPaise },
        { label: 'Total invested', base: baselineResult.totalInvestedPaise, cur: projection.totalInvestedPaise },
        { label: 'Monthly surplus', base: baselineResult.monthlySurplusPaise, cur: projection.monthlySurplusPaise },
      ]
    : [];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-mint">Time-Travel Sandbox</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">What could your money become?</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">
          Move the sliders to test assumptions. Nominal value is what you might see; real value is what it could buy in
          today’s rupees after inflation. Returns are assumptions, not guarantees.
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <section aria-label="Assumptions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Slider label="Monthly income (take-home)" value={input.monthlyIncomePaise} min={1000000} max={50000000} step={500000}
            display={formatINR(input.monthlyIncomePaise)} onChange={(v) => update('monthlyIncomePaise', v)} />
          <Slider label="Monthly expenses" value={input.monthlyExpensesPaise} min={500000} max={40000000} step={500000}
            display={formatINR(input.monthlyExpensesPaise)} onChange={(v) => update('monthlyExpensesPaise', v)} />
          <Slider label="Savings you already have" value={input.currentSavingsPaise} min={0} max={500000000} step={2500000}
            display={formatINR(input.currentSavingsPaise)} onChange={(v) => update('currentSavingsPaise', v)} />
          <Slider label="Monthly SIP" value={input.monthlySipPaise} min={0} max={20000000} step={100000}
            display={formatINR(input.monthlySipPaise)} hint="Invested at the start of every month."
            onChange={(v) => update('monthlySipPaise', v)} />
          <Slider label="Assumed return (per year)" value={input.expectedReturnBps} min={400} max={1800} step={50}
            display={`${(input.expectedReturnBps / 100).toFixed(1)}%`} onChange={(v) => update('expectedReturnBps', v)} />
          <Slider label="Inflation (per year)" value={input.inflationBps} min={100} max={1200} step={50}
            display={`${(input.inflationBps / 100).toFixed(1)}%`} onChange={(v) => update('inflationBps', v)} />
          <Slider label="Time horizon" value={input.horizonYears} min={1} max={35} step={1}
            display={`${input.horizonYears} years`} onChange={(v) => update('horizonYears', v)} />
        </section>

        <section className="space-y-4" aria-label="Projection">
          <div className="rounded-2xl bg-white p-4 shadow-card sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-semibold text-ink">Projected value over {input.horizonYears} years</h2>
                <p className="text-xs text-ink/55">Values in ₹. Real value uses {((1 + input.inflationBps / 10000)).toFixed(2)}× inflation compounding per year.</p>
              </div>
              <div className="flex gap-4 text-right">
                <div>
                  <div className="text-xs text-ink/55">Nominal</div>
                  <div className="text-lg font-bold text-mint">{formatCompactINR(projection.finalNominalPaise)}</div>
                </div>
                <div>
                  <div className="text-xs text-ink/55">In today’s money</div>
                  <div className="text-lg font-bold text-ink">{formatCompactINR(projection.finalRealPaise)}</div>
                </div>
              </div>
            </div>
            <div className="mt-4 h-64 w-full sm:h-72" aria-label="Projection chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gNominal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2e9b7a" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#2e9b7a" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="gReal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10231b" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#10231b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,35,27,0.08)" vertical={false} />
                  <XAxis dataKey="year" tickFormatter={(y) => `${y}y`} tick={{ fontSize: 12, fill: '#5b6b63' }} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => formatCompactINR(Number(v) * 100)} tick={{ fontSize: 11, fill: '#5b6b63' }} tickLine={false} axisLine={false} width={64} />
                  <Tooltip
                    formatter={(value) => formatINR(Number(value) * 100)}
                    labelFormatter={(label) => `Year ${label}`}
                    contentStyle={{ borderRadius: 12, border: '1px solid rgba(16,35,27,0.1)', fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="nominal" name="Nominal value" stroke="#2e9b7a" strokeWidth={2.5} fill="url(#gNominal)" />
                  <Area type="monotone" dataKey="real" name="Real value (today’s ₹)" stroke="#10231b" strokeWidth={2} fill="url(#gReal)" />
                  <Area type="monotone" dataKey="invested" name="Amount invested" stroke="#e86f3a" strokeWidth={2} strokeDasharray="5 4" fill="none" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <SummaryCard label="Total invested" value={formatINR(projection.totalInvestedPaise)} />
            <SummaryCard label="Growth (nominal − invested)" value={formatINR(projection.finalNominalPaise - projection.totalInvestedPaise)} tone="mint" />
            <SummaryCard
              label="Monthly surplus after SIP"
              value={formatINR(projection.monthlySurplusPaise)}
              tone={projection.monthlySurplusPaise < 0 ? 'signal' : 'ink'}
            />
          </div>

          {projection.warnings.length > 0 && (
            <div className="space-y-2" role="status">
              {projection.warnings.map((w) => (
                <p key={w} className="rounded-xl border border-signal/30 bg-signal/10 px-4 py-3 text-sm text-ink">
                  {WARNING_TEXT[w] ?? w}
                </p>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-card" aria-label="Rewind and compare">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Rewind &amp; compare</h2>
            <p className="mt-1 text-sm text-ink/60">
              Save a snapshot, change assumptions, then compare. Rewind restores a saved scenario.
            </p>
          </div>
          <button
            type="button"
            onClick={saveSnapshot}
            disabled={state.snapshots.length >= 6}
            className="rounded-xl bg-mint px-4 py-2 text-sm font-semibold text-white transition hover:bg-mint/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save current snapshot
          </button>
        </div>

        {state.snapshots.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-ink/20 px-4 py-6 text-center text-sm text-ink/55">
            No snapshots yet. Save one to start your rewind history (up to 6).
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-ink/10">
            {state.snapshots.map((snap) => {
              const isBaseline = snap.id === state.baselineSnapshotId;
              return (
                <li key={snap.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">{snap.label}</span>
                      {isBaseline && (
                        <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                          Comparing to this
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink/55">
                      {new Date(snap.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ·{' '}
                      {snap.input.horizonYears}y at {(snap.input.expectedReturnBps / 100).toFixed(1)}% return,{' '}
                      {(snap.input.inflationBps / 100).toFixed(1)}% inflation · real {formatCompactINR(snapshotValue(snap))}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setState((s) => ({ ...s, baselineSnapshotId: isBaseline ? undefined : snap.id }))
                      }
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        isBaseline ? 'bg-ink text-white' : 'border border-ink/15 bg-white text-ink hover:bg-sand'
                      }`}
                    >
                      {isBaseline ? 'Stop comparing' : 'Compare'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInput({ ...snap.input })}
                      className="rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand"
                    >
                      Rewind
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSnapshot(snap.id)}
                      aria-label={`Remove ${snap.label}`}
                      className="rounded-lg border border-ink/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/60 hover:bg-sand hover:text-signal"
                    >
                      ✕
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {baseline && baselineResult && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-ink/10">
            <div className="bg-sand px-4 py-2 text-sm font-semibold text-ink">
              Current assumptions vs {baseline.label}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-ink/50">
                    <th className="px-4 py-2 font-medium">Measure</th>
                    <th className="px-4 py-2 text-right font-medium">{baseline.label}</th>
                    <th className="px-4 py-2 text-right font-medium">Current</th>
                    <th className="px-4 py-2 text-right font-medium">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {rows.map((row) => {
                    const delta = row.cur - row.base;
                    return (
                      <tr key={row.label}>
                        <td className="px-4 py-2.5 text-ink/75">{row.label}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ink/70">{formatINR(row.base)}</td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-ink">{formatINR(row.cur)}</td>
                        <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${delta >= 0 ? 'text-mint' : 'text-signal'}`}>
                          {delta >= 0 ? '+' : '−'}
                          {formatINR(Math.abs(delta))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ label, value, tone = 'ink' }: { label: string; value: string; tone?: 'ink' | 'mint' | 'signal' }) {
  const toneClass = tone === 'mint' ? 'text-mint' : tone === 'signal' ? 'text-signal' : 'text-ink';
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card">
      <div className="text-xs text-ink/55">{label}</div>
      <div className={`mt-1 text-lg font-bold tabular-nums ${toneClass}`}>{value}</div>
    </div>
  );
}
