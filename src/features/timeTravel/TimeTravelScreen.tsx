import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { LocalAppState, TimeTravelInput, TimeTravelSnapshot } from '@shared/types';
import { projectTimeTravel } from '@/engine/projection';
import { emi } from '@/engine/emi';
import { formatCompactINR, formatINR } from '@/lib/formatINR';
import { Slider } from '@/components/ui/Slider';

interface Props { state: LocalAppState; setState: Dispatch<SetStateAction<LocalAppState>> }

function newId() { return `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}` }

export function TimeTravelScreen({ state, setState }: Props) {
  const [input, setInput] = useState<TimeTravelInput>(() => ({
    monthlyIncomePaise: state.profile.monthlyIncomePaise,
    monthlyExpensesPaise: state.profile.monthlyExpensesPaise,
    currentSavingsPaise: state.profile.emergencyFundPaise,
    monthlySipPaise: Math.max(0, state.profile.monthlyIncomePaise - state.profile.monthlyExpensesPaise),
    expectedReturnBps: 1200,
    inflationBps: 600,
    horizonYears: 10,
    loanPrincipalPaise: state.profile.debtPaise || 5000000,
    loanAnnualRateBps: 900,
    emiTenureMonths: 60,
    emiPrepaymentPaise: 0,
    emergencyFundPct: 20,
    creditUtilizationBps: 2500,
  }));
  const [showOriginal, setShowOriginal] = useState(true);
  const [showAlternate, setShowAlternate] = useState(true);

  const projection = useMemo(() => projectTimeTravel(input), [input]);
  const baseline = state.snapshots.find((s) => s.id === state.baselineSnapshotId) ?? state.snapshots[0] ?? null;
  const originalProjection = useMemo(() => baseline ? projectTimeTravel(baseline.input) : projection, [baseline, projection]);

  const chartData = useMemo(() => {
    const alternateByYear = new Map(projection.points.map((p) => [p.year, p.realPaise / 100]));
    return originalProjection.points.map((p) => ({
      year: p.year,
      alternate: alternateByYear.get(p.year) ?? 0,
      original: p.realPaise / 100,
      invested: p.investedPaise / 100,
      nominal: (projection.points.find((q) => q.year === p.year)?.nominalPaise ?? 0) / 100,
    })).slice(0, input.horizonYears + 1);
  }, [originalProjection, projection, input.horizonYears]);

  const loan = useMemo(() => emi(input.loanPrincipalPaise ?? 0, input.loanAnnualRateBps ?? 0, input.emiTenureMonths ?? 1), [input]);
  const effectiveSavings = input.currentSavingsPaise * (1 + (input.emergencyFundPct ?? 20) / 100);
  const creditRisk = (input.creditUtilizationBps ?? 0) / 100;
  const update = <K extends keyof TimeTravelInput>(key: K, value: TimeTravelInput[K]) => setInput((s) => ({ ...s, [key]: value }));

  const save = () => {
    const snap: TimeTravelSnapshot = { id: newId(), label: `Scenario ${state.snapshots.length + 1}`, createdAt: new Date().toISOString(), input: { ...input } };
    setState((s) => ({ ...s, snapshots: [...s.snapshots, snap].slice(-6), baselineSnapshotId: s.baselineSnapshotId ?? snap.id }));
  };

  const rewind = () => { if (baseline) setInput({ ...baseline.input }); };
  const stepTime = (years: number) => setInput((s) => ({ ...s, horizonYears: Math.min(35, s.horizonYears + years) }));

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-mint">Time-Travel Life Sandbox</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">Move a lever. Watch the future move.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/65">Change one financial decision and compare it live against your saved original path.</p>
      </header>

      <div className="grid gap-5 xl:grid-cols-[350px_minmax(0,1fr)]">
        <section className="grid gap-3 rounded-2xl bg-white p-4 shadow-card sm:grid-cols-2 xl:grid-cols-1">
          <Slider label="Monthly SIP" value={input.monthlySipPaise} min={0} max={20000000} step={100000} display={formatINR(input.monthlySipPaise)} onChange={(v) => update('monthlySipPaise', v)} />
          <Slider label="Emergency fund target" value={input.emergencyFundPct ?? 20} min={0} max={100} step={5} display={`${input.emergencyFundPct ?? 20}%`} onChange={(v) => update('emergencyFundPct', v)} />
          <Slider label="Credit utilization" value={(input.creditUtilizationBps ?? 0) / 100} min={0} max={100} step={1} display={`${((input.creditUtilizationBps ?? 0) / 100).toFixed(0)}%`} onChange={(v) => update('creditUtilizationBps', Math.round(v * 100))} />
          <Slider label="Loan EMI tenure" value={input.emiTenureMonths ?? 60} min={6} max={360} step={6} display={`${Math.round((input.emiTenureMonths ?? 60) / 12)} years`} onChange={(v) => update('emiTenureMonths', v)} />
          <Slider label="Loan prepayment" value={input.emiPrepaymentPaise ?? 0} min={0} max={50000000} step={500000} display={formatINR(input.emiPrepaymentPaise ?? 0)} onChange={(v) => update('emiPrepaymentPaise', v)} />
          <Slider label="Assumed return" value={input.expectedReturnBps} min={400} max={1800} step={50} display={`${(input.expectedReturnBps / 100).toFixed(1)}%`} onChange={(v) => update('expectedReturnBps', v)} />
          <Slider label="Time horizon" value={input.horizonYears} min={1} max={35} step={1} display={`${input.horizonYears} years`} onChange={(v) => update('horizonYears', v)} />
        </section>

        <section className="space-y-4">
          <div className="rounded-2xl bg-white p-4 shadow-card sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-bold text-ink">Net-worth journey</h2>
                <p className="text-xs text-ink/55">Hover for the yearly rupee breakdown.</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowOriginal((v) => !v)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${showOriginal ? 'bg-ink text-white' : 'border border-ink/15 text-ink'}`}>Original path</button>
                <button type="button" onClick={() => setShowAlternate((v) => !v)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${showAlternate ? 'bg-mint text-white' : 'border border-mint/40 text-mint'}`}>Alternate path</button>
              </div>
            </div>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="alternateFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2e9b7a" stopOpacity={0.28}/><stop offset="100%" stopColor="#2e9b7a" stopOpacity={0.02}/></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,35,27,0.08)" vertical={false}/>
                  <XAxis dataKey="year" tickFormatter={(v) => `${v}y`} tick={{ fontSize: 12, fill:'#5b6b63' }}/>
                  <YAxis tickFormatter={(v) => formatCompactINR(v * 100)} tick={{ fontSize:11, fill:'#5b6b63' }} width={62}/>
                  <Tooltip formatter={(value, name) => [formatINR(Number(value)*100), name]} labelFormatter={(v) => `Year ${v}`} contentStyle={{ borderRadius:12, border:'1px solid rgba(16,35,27,0.1)' }}/>
                  <Legend wrapperStyle={{ fontSize:12 }}/>
                  {showOriginal && <Line type="monotone" dataKey="original" name="Original real value" stroke="#10231b" strokeWidth={2.5} strokeDasharray="5 5" dot={false}/>} 
                  {showAlternate && <Area type="monotone" dataKey="alternate" name="Alternate real value" stroke="#2e9b7a" strokeWidth={3} fill="url(#alternateFill)"/>}
                  <Line type="monotone" dataKey="invested" name="Amount invested" stroke="#e86f3a" strokeWidth={2} dot={false}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => stepTime(0)} className="rounded-lg border border-ink/15 px-3 py-2 text-xs font-semibold">Next Month</button>
              <button type="button" onClick={() => stepTime(1)} className="rounded-lg border border-ink/15 px-3 py-2 text-xs font-semibold">+1 Year</button>
              <button type="button" onClick={() => stepTime(5)} className="rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white">+5 Years</button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Final real wealth" value={formatINR(projection.finalRealPaise)} mint />
            <Metric label="Monthly EMI" value={formatINR(loan.emiPaise)} />
            <Metric label="Emergency runway" value={`${((effectiveSavings / Math.max(1, input.monthlyExpensesPaise)) / 100).toFixed(1)} months`} warning={creditRisk >= 30} />
          </div>

          {creditRisk >= 30 && <p className="rounded-xl border border-signal/30 bg-signal/10 px-4 py-3 text-sm">Credit utilization at {creditRisk.toFixed(0)}% may increase debt-cost pressure.</p>}
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-bold">Rewind & compare</h2><p className="text-sm text-ink/55">Save this decision, rewind to a saved path, or keep comparing.</p></div>
          <div className="flex gap-2"><button type="button" onClick={rewind} disabled={!baseline} className="rounded-xl border border-ink/15 px-4 py-2 text-sm font-semibold disabled:opacity-40">Rewind to decision</button><button type="button" onClick={save} className="rounded-xl bg-mint px-4 py-2 text-sm font-bold text-white">Save snapshot</button></div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {state.snapshots.map((s) => <button key={s.id} type="button" onClick={() => setInput({ ...s.input })} className="rounded-xl border border-ink/10 bg-sand px-4 py-3 text-left"><span className="block font-semibold">{s.label}</span><span className="mt-1 block text-xs text-ink/55">{s.input.horizonYears}y · {formatCompactINR(projectTimeTravel(s.input).finalRealPaise)}</span></button>)}
          {state.snapshots.length === 0 && <p className="col-span-full rounded-xl border border-dashed border-ink/20 py-6 text-center text-sm text-ink/50">No saved decisions yet.</p>}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value, mint = false, warning = false }: { label: string; value: string; mint?: boolean; warning?: boolean }) {
  return <div className="rounded-2xl bg-white p-4 shadow-card"><div className="text-xs text-ink/55">{label}</div><div className={`mt-1 text-lg font-bold ${mint ? 'text-mint' : warning ? 'text-signal' : 'text-ink'}`}>{value}</div></div>
}
