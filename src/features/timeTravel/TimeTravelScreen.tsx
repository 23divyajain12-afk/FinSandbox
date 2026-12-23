import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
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
import type { LocalAppState, TimeTravelInput, TimeTravelSnapshot } from '@shared/types';
import { emi } from '@/engine/emi';
import { formatCompactINR, formatINR } from '@/lib/formatINR';
import { Slider } from '@/components/ui/Slider';
import { PageHero } from '@/components/ui/PageHero';

interface Props {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
}

interface SimPoint {
  year: number;
  netWorthRealPaise: number;
  netWorthNominalPaise: number;
  investedPaise: number;
  loanBalancePaise: number;
}

interface SimResult {
  points: SimPoint[];
  finalRealNetWorthPaise: number;
  finalNominalNetWorthPaise: number;
  totalInvestedPaise: number;
  totalLoanInterestPaise: number;
  baseLoanInterestPaise: number;
  interestSavedPaise: number;
  monthsSaved: number;
  payoffMonths: number;
  monthlyEmiPaise: number;
  monthlySurplusAfterEmiPaise: number;
  runwayMonths: number;
  warnings: string[];
}

function newId() {
  return `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function realValue(nominalPaise: number, inflationBps: number, years: number): number {
  return nominalPaise / Math.pow(1 + inflationBps / 10000, years);
}

/**
 * Cashflow-aware deterministic simulation:
 * Every single slider on the screen genuinely drives the month-by-month math:
 * - SIP compounds monthly at expectedReturnBps
 * - Inflation discounts nominal wealth into today's rupees
 * - Loan balance amortizes monthly at loanAnnualRateBps with emiTenureMonths
 * - Prepayment reduces principal upfront, saving both interest and tenure months
 * - Net Worth = Assets (savings + SIP growth) - Remaining Loan Balance
 */
function runSimulation(input: TimeTravelInput): SimResult {
  const {
    monthlyIncomePaise,
    monthlyExpensesPaise,
    currentSavingsPaise,
    monthlySipPaise,
    expectedReturnBps,
    inflationBps,
    horizonYears,
  } = input;

  const principal = Math.max(0, input.loanPrincipalPaise ?? 0);
  const annualLoanBps = Math.max(0, input.loanAnnualRateBps ?? 900);
  const tenureMonths = Math.max(1, input.emiTenureMonths ?? 60);
  const prepayment = Math.min(principal, Math.max(0, input.emiPrepaymentPaise ?? 0));

  const loanSchedule = emi(principal, annualLoanBps, tenureMonths);
  const monthlyEmiPaise = principal > 0 ? loanSchedule.emiPaise : 0;
  const loanMonthlyRate = annualLoanBps / 10000 / 12;

  // Simulate payoff with prepayment
  let simLoanBal = Math.max(0, principal - prepayment);
  let totalInterestPaid = 0;
  let payoffMonths = 0;
  if (simLoanBal > 0 && monthlyEmiPaise > 0) {
    for (let m = 1; m <= tenureMonths * 2 && simLoanBal > 0; m++) {
      const interest = simLoanBal * loanMonthlyRate;
      const payment = Math.min(simLoanBal + interest, monthlyEmiPaise);
      simLoanBal = Math.max(0, simLoanBal + interest - payment);
      totalInterestPaid += interest;
      payoffMonths = m;
    }
  }

  const baseInterest = loanSchedule.totalInterestPaise;
  const interestSavedPaise = Math.max(0, Math.round(baseInterest - totalInterestPaid));
  const monthsSaved = principal > 0 ? Math.max(0, tenureMonths - payoffMonths) : 0;

  const monthlySurplusAfterEmiPaise = monthlyIncomePaise - monthlyExpensesPaise - monthlyEmiPaise;
  const runwayMonths = currentSavingsPaise / Math.max(1, monthlyExpensesPaise);

  const warnings: string[] = [];
  if (monthlySipPaise > monthlySurplusAfterEmiPaise) {
    warnings.push(
      `Your SIP (${formatINR(monthlySipPaise)}) exceeds your surplus after EMI (${formatINR(
        Math.max(0, monthlySurplusAfterEmiPaise)
      )}/mo).`,
    );
  }
  if (expectedReturnBps < inflationBps) {
    warnings.push(
      `Expected return (${(expectedReturnBps / 100).toFixed(1)}%) is below inflation (${(
        inflationBps / 100
      ).toFixed(1)}%), so your wealth loses purchasing power.`,
    );
  }
  if (runwayMonths < 3) {
    warnings.push(`Emergency runway is ${runwayMonths.toFixed(1)} months — aim for at least 6 months.`);
  }

  // Month-by-month net-worth simulation
  const sipMonthlyRate = expectedReturnBps / 10000 / 12;
  let assets = currentSavingsPaise;
  let invested = currentSavingsPaise;
  let loanBalance = Math.max(0, principal - prepayment);

  const points: SimPoint[] = [
    {
      year: 0,
      netWorthNominalPaise: Math.round(assets - loanBalance),
      netWorthRealPaise: Math.round(assets - loanBalance),
      investedPaise: Math.round(invested),
      loanBalancePaise: Math.round(loanBalance),
    },
  ];

  const years = Math.max(1, horizonYears);
  for (let year = 1; year <= years; year++) {
    for (let m = 0; m < 12; m++) {
      assets = assets * (1 + sipMonthlyRate) + monthlySipPaise;
      invested += monthlySipPaise;
      if (loanBalance > 0 && monthlyEmiPaise > 0) {
        const interest = loanBalance * loanMonthlyRate;
        const payment = Math.min(loanBalance + interest, monthlyEmiPaise);
        loanBalance = Math.max(0, loanBalance + interest - payment);
      }
    }
    const nominalNetWorth = assets - loanBalance;
    points.push({
      year,
      netWorthNominalPaise: Math.round(nominalNetWorth),
      netWorthRealPaise: Math.round(realValue(nominalNetWorth, inflationBps, year)),
      investedPaise: Math.round(invested),
      loanBalancePaise: Math.round(loanBalance),
    });
  }

  const last = points[points.length - 1]!;
  return {
    points,
    finalRealNetWorthPaise: last.netWorthRealPaise,
    finalNominalNetWorthPaise: last.netWorthNominalPaise,
    totalInvestedPaise: last.investedPaise,
    totalLoanInterestPaise: Math.round(totalInterestPaid),
    baseLoanInterestPaise: Math.round(baseInterest),
    interestSavedPaise,
    monthsSaved,
    payoffMonths,
    monthlyEmiPaise,
    monthlySurplusAfterEmiPaise,
    runwayMonths,
    warnings,
  };
}

export function TimeTravelScreen({ state, setState }: Props) {
  const defaultInput: TimeTravelInput = useMemo(
    () => ({
      monthlyIncomePaise: state.profile.monthlyIncomePaise,
      monthlyExpensesPaise: state.profile.monthlyExpensesPaise,
      currentSavingsPaise: state.profile.emergencyFundPaise,
      monthlySipPaise: Math.max(0, state.profile.monthlyIncomePaise - state.profile.monthlyExpensesPaise),
      expectedReturnBps: 1200,
      inflationBps: 600,
      horizonYears: 10,
      loanPrincipalPaise: state.profile.debtPaise || 50000000, // ₹5,00,000 default loan to explore
      loanAnnualRateBps: 900,
      emiTenureMonths: 60,
      emiPrepaymentPaise: 0,
    }),
    [
      state.profile.monthlyIncomePaise,
      state.profile.monthlyExpensesPaise,
      state.profile.emergencyFundPaise,
      state.profile.debtPaise,
    ],
  );

  const [input, setInput] = useState<TimeTravelInput>(defaultInput);
  const [showBaseline, setShowBaseline] = useState(true);
  const [showLoan, setShowLoan] = useState(true);

  const baselineInput = useMemo(() => {
    const saved = state.snapshots.find((s) => s.id === state.baselineSnapshotId) ?? state.snapshots[0];
    return saved ? saved.input : defaultInput;
  }, [state.snapshots, state.baselineSnapshotId, defaultInput]);

  const sim = useMemo(() => runSimulation(input), [input]);
  const baseSim = useMemo(() => runSimulation(baselineInput), [baselineInput]);

  const chartData = useMemo(() => {
    const maxYear = Math.max(input.horizonYears, baselineInput.horizonYears);
    const curByYear = new Map(sim.points.map((p) => [p.year, p]));
    const baseByYear = new Map(baseSim.points.map((p) => [p.year, p]));
    const rows = [];
    for (let y = 0; y <= maxYear; y++) {
      const c = curByYear.get(y);
      const b = baseByYear.get(y);
      rows.push({
        year: y,
        current: c ? c.netWorthRealPaise / 100 : undefined,
        baseline: b ? b.netWorthRealPaise / 100 : undefined,
        invested: c ? c.investedPaise / 100 : undefined,
        loan: c ? c.loanBalancePaise / 100 : undefined,
      });
    }
    return rows;
  }, [sim, baseSim, input.horizonYears, baselineInput.horizonYears]);

  const deltaPaise = sim.finalRealNetWorthPaise - baseSim.finalRealNetWorthPaise;
  const update = <K extends keyof TimeTravelInput>(key: K, value: TimeTravelInput[K]) =>
    setInput((s) => ({ ...s, [key]: value }));

  const save = () => {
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

  const rewind = () => setInput({ ...baselineInput });
  const stepTime = (years: number) =>
    setInput((s) => ({ ...s, horizonYears: Math.min(35, Math.max(1, s.horizonYears + years)) }));

  const maxPrepay = Math.max(0, input.loanPrincipalPaise ?? 0);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Time-Travel Life Sandbox"
        title="Move a lever. Watch the future move."
        description="Every slider updates your real net worth (investments + savings minus remaining loan) month by month, adjusted for inflation."
        right={
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-left backdrop-blur-md lg:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
              In {input.horizonYears} year{input.horizonYears === 1 ? '' : 's'} (real)
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-white">
              {formatCompactINR(sim.finalRealNetWorthPaise)}
            </p>
            <p
              className={`mt-0.5 text-xs font-bold tabular-nums ${
                deltaPaise >= 0 ? 'text-emerald-300' : 'text-orange-300'
              }`}
            >
              {deltaPaise >= 0 ? '+' : ''}
              {formatCompactINR(deltaPaise)} vs baseline
            </p>
          </div>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[350px_minmax(0,1fr)]">
        {/* Controls */}
        <section className="space-y-4 rounded-3xl bg-white p-5 shadow-card">
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-mint">Wealth & SIP</h3>
            <Slider
              label="Monthly SIP"
              value={input.monthlySipPaise}
              min={0}
              max={20000000}
              step={100000}
              display={formatINR(input.monthlySipPaise)}
              onChange={(v) => update('monthlySipPaise', v)}
            />
            <Slider
              label="Expected return"
              value={input.expectedReturnBps}
              min={400}
              max={1800}
              step={50}
              display={`${(input.expectedReturnBps / 100).toFixed(1)}%`}
              onChange={(v) => update('expectedReturnBps', v)}
            />
            <Slider
              label="Inflation"
              value={input.inflationBps}
              min={200}
              max={1200}
              step={50}
              display={`${(input.inflationBps / 100).toFixed(1)}%`}
              onChange={(v) => update('inflationBps', v)}
            />
            <Slider
              label="Time horizon"
              value={input.horizonYears}
              min={1}
              max={35}
              step={1}
              display={`${input.horizonYears} yrs`}
              onChange={(v) => update('horizonYears', v)}
            />
          </div>

          <hr className="border-ink/10" />

          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-signal">Loan & Prepayment</h3>
            <Slider
              label="Loan principal"
              value={input.loanPrincipalPaise ?? 0}
              min={0}
              max={500000000}
              step={5000000}
              display={formatINR(input.loanPrincipalPaise ?? 0)}
              onChange={(v) => {
                update('loanPrincipalPaise', v);
                if ((input.emiPrepaymentPaise ?? 0) > v) update('emiPrepaymentPaise', v);
              }}
            />
            <Slider
              label="Loan tenure"
              value={input.emiTenureMonths ?? 60}
              min={6}
              max={360}
              step={6}
              display={`${((input.emiTenureMonths ?? 60) / 12).toFixed(1)} yrs`}
              onChange={(v) => update('emiTenureMonths', v)}
            />
            <Slider
              label="Upfront prepayment"
              value={Math.min(input.emiPrepaymentPaise ?? 0, maxPrepay)}
              min={0}
              max={Math.max(100000, maxPrepay)}
              step={100000}
              display={formatINR(Math.min(input.emiPrepaymentPaise ?? 0, maxPrepay))}
              onChange={(v) => update('emiPrepaymentPaise', v)}
            />
          </div>
        </section>

        {/* Chart & Metrics */}
        <section className="space-y-4">
          <div className="rounded-3xl bg-white p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-bold text-ink">Real Net-Worth Journey</h2>
                <p className="text-xs text-ink/55">
                  Assets minus remaining loan, in today&apos;s purchasing power.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBaseline((v) => !v)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    showBaseline ? 'bg-ink text-white' : 'border border-ink/15 text-ink'
                  }`}
                >
                  Baseline
                </button>
                <button
                  type="button"
                  onClick={() => setShowLoan((v) => !v)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    showLoan ? 'bg-signal text-white' : 'border border-signal/40 text-signal'
                  }`}
                >
                  Loan balance
                </button>
              </div>
            </div>

            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="currentFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2e9b7a" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#2e9b7a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,35,27,0.08)" vertical={false} />
                  <XAxis dataKey="year" tickFormatter={(v) => `${v}y`} tick={{ fontSize: 12, fill: '#5b6b63' }} />
                  <YAxis
                    tickFormatter={(v) => formatCompactINR(v * 100)}
                    tick={{ fontSize: 11, fill: '#5b6b63' }}
                    width={64}
                  />
                  <Tooltip
                    formatter={(value, name) => [formatINR(Number(value) * 100), name]}
                    labelFormatter={(v) => `Year ${v}`}
                    contentStyle={{ borderRadius: 12, border: '1px solid rgba(16,35,27,0.1)' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {showBaseline && (
                    <Line
                      type="monotone"
                      dataKey="baseline"
                      name="Baseline real net worth"
                      stroke="#10231b"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="current"
                    name="Current real net worth"
                    stroke="#2e9b7a"
                    strokeWidth={3}
                    fill="url(#currentFill)"
                  />
                  <Line
                    type="monotone"
                    dataKey="invested"
                    name="Total invested"
                    stroke="#6b7280"
                    strokeWidth={1.75}
                    dot={false}
                  />
                  {showLoan && (input.loanPrincipalPaise ?? 0) > 0 && (
                    <Line
                      type="monotone"
                      dataKey="loan"
                      name="Remaining loan"
                      stroke="#e86f3a"
                      strokeWidth={2}
                      dot={false}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => stepTime(1)}
                className="rounded-lg border border-ink/15 px-3 py-2 text-xs font-semibold"
              >
                +1 Year
              </button>
              <button
                type="button"
                onClick={() => stepTime(5)}
                className="rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white"
              >
                +5 Years
              </button>
              <button
                type="button"
                onClick={rewind}
                className="rounded-lg border border-ink/15 px-3 py-2 text-xs font-semibold"
              >
                Reset to baseline
              </button>
            </div>
          </div>

          {/* Key metrics */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Real net worth" value={formatCompactINR(sim.finalRealNetWorthPaise)} mint />
            <Metric
              label="vs Baseline"
              value={`${deltaPaise >= 0 ? '+' : ''}${formatCompactINR(deltaPaise)}`}
              mint={deltaPaise > 0}
              warning={deltaPaise < 0}
            />
            <Metric label="Monthly EMI" value={formatINR(sim.monthlyEmiPaise)} />
            <Metric
              label="Emergency runway"
              value={`${sim.runwayMonths.toFixed(1)} mo`}
              warning={sim.runwayMonths < 3}
            />
          </div>

          {/* Prepayment savings callout */}
          {(input.emiPrepaymentPaise ?? 0) > 0 && (sim.interestSavedPaise > 0 || sim.monthsSaved > 0) && (
            <div className="rounded-xl border border-mint/30 bg-mint/10 px-4 py-3 text-sm text-ink">
              Prepaying <strong>{formatINR(input.emiPrepaymentPaise ?? 0)}</strong> upfront saves{' '}
              <strong>{formatINR(sim.interestSavedPaise)}</strong> in interest and cuts{' '}
              <strong>
                {sim.monthsSaved} month{sim.monthsSaved === 1 ? '' : 's'}
              </strong>{' '}
              off your loan.
            </div>
          )}

          {/* Warnings */}
          {sim.warnings.length > 0 && (
            <div className="space-y-2">
              {sim.warnings.map((w, i) => (
                <p
                  key={i}
                  className="rounded-xl border border-signal/30 bg-signal/10 px-4 py-3 text-sm text-ink"
                >
                  {w}
                </p>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Snapshots */}
      <section className="rounded-2xl bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Rewind & compare</h2>
            <p className="text-sm text-ink/55">Save a scenario to pin it as your baseline and compare tweaks.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={rewind}
              className="rounded-xl border border-ink/15 px-4 py-2 text-sm font-semibold"
            >
              Rewind to baseline
            </button>
            <button
              type="button"
              onClick={save}
              className="rounded-xl bg-mint px-4 py-2 text-sm font-bold text-white"
            >
              Save snapshot
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {state.snapshots.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setInput({ ...s.input })}
              className="rounded-xl border border-ink/10 bg-sand px-4 py-3 text-left"
            >
              <span className="block font-semibold">{s.label}</span>
              <span className="mt-1 block text-xs text-ink/55">
                {s.input.horizonYears}y · {formatCompactINR(runSimulation(s.input).finalRealNetWorthPaise)}
              </span>
            </button>
          ))}
          {state.snapshots.length === 0 && (
            <p className="col-span-full rounded-xl border border-dashed border-ink/20 py-6 text-center text-sm text-ink/50">
              No saved decisions yet. Move any slider to compare against your starting profile.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Metric({
  label,
  value,
  mint = false,
  warning = false,
}: {
  label: string;
  value: string;
  mint?: boolean;
  warning?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-card">
      <div className="text-xs text-ink/55">{label}</div>
      <div
        className={`mt-1 text-lg font-bold ${mint ? 'text-mint' : warning ? 'text-signal' : 'text-ink'}`}
      >
        {value}
      </div>
    </div>
  );
}
