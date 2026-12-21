import type { Language } from '@shared/types';
import type { AppMode } from '@/lib/modes';
import { formatINR } from '@/lib/formatINR';

interface TimeTravelInputs {
  monthlyIncomePaise: number;
  monthlyExpensesPaise: number;
  currentSavingsPaise: number;
  monthlySipPaise: number;
  expectedReturnBps: number;
  inflationBps: number;
  horizonYears: number;
}

interface TimeTravelResults {
  surplusPaise: number;
  finalNominalPaise: number;
  finalRealPaise: number;
  totalInvestedPaise: number;
}

interface TimeTravelSnapshot {
  id: string;
  label: string;
  createdAt: string;
  monthlyIncomePaise: number;
  monthlyExpensesPaise: number;
  currentSavingsPaise: number;
  monthlySipPaise: number;
  expectedReturnBps: number;
  inflationBps: number;
  horizonYears: number;
}

interface ChartPoint { x: number; y: number; }

interface StitchTimeTravelScreenProps {
  language: Language;
  inputs: TimeTravelInputs;
  results: TimeTravelResults;
  warnings: string[];
  snapshots: TimeTravelSnapshot[];
  activeSnapshotId?: string;
  snapshotName: string;
  nominalSeries: number[]; // engine-computed values (paise), index = year
  realSeries: number[];
  maxVal: number; // paise, for chart scaling
  onChange: (field: keyof TimeTravelInputs, value: number) => void;
  onSetSnapshotName: (name: string) => void;
  onSaveSnapshot: () => void;
  onRewindSnapshot: (id: string) => void;
  onNavigate: (mode: AppMode) => void;
}

const SLIDER_SPECS: Array<{
  field: keyof TimeTravelInputs;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}> = [
  {
    field: 'monthlyIncomePaise',
    label: 'Monthly Income',
    unit: '',
    min: 15000,
    max: 300000,
    step: 5000,
    format: (v) => formatINR(v),
  },
  {
    field: 'monthlyExpensesPaise',
    label: 'Monthly Expenses',
    unit: '',
    min: 5000,
    max: 250000,
    step: 2000,
    format: (v) => formatINR(v),
  },
  {
    field: 'currentSavingsPaise',
    label: 'Current Savings',
    unit: '',
    min: 0,
    max: 2500000,
    step: 10000,
    format: (v) => formatINR(v),
  },
  {
    field: 'monthlySipPaise',
    label: 'Monthly SIP',
    unit: '',
    min: 500,
    max: 150000,
    step: 500,
    format: (v) => formatINR(v),
  },
  {
    field: 'expectedReturnBps',
    label: 'Expected Return %',
    unit: '',
    min: 400,
    max: 2200,
    step: 50,
    format: (v) => `${v / 100}%`,
  },
  {
    field: 'inflationBps',
    label: 'Inflation %',
    unit: '',
    min: 200,
    max: 1200,
    step: 50,
    format: (v) => `${v / 100}%`,
  },
  {
    field: 'horizonYears',
    label: 'Horizon Years',
    unit: ' yrs',
    min: 1,
    max: 35,
    step: 1,
    format: (v) => `${v} yrs`,
  },
];

function compactINR(paise: number): string {
  const rupee = paise / 100;
  if (rupee >= 10000000) return `₹${(rupee / 10000000).toFixed(2)}Cr`;
  if (rupee >= 100000) return `₹${(rupee / 100000).toFixed(1)}L`;
  return formatINR(paise);
}

function chartPoints(series: number[], years: number, maxVal: number): ChartPoint[] {
  const startX = 40;
  const endX = 585;
  const topY = 20;
  const bottomY = 185;
  const width = endX - startX;
  const height = bottomY - topY;
  const pts: ChartPoint[] = [];
  for (let i = 0; i <= years; i++) {
    const x = startX + (i / years) * width;
    const y = bottomY - (series[i]! / maxVal) * height;
    pts.push({ x, y });
  }
  return pts;
}

export function StitchTimeTravelScreen({
  language,
  inputs,
  results,
  warnings,
  snapshots,
  activeSnapshotId,
  snapshotName,
  nominalSeries,
  realSeries,
  maxVal,
  onChange,
  onSetSnapshotName,
  onSaveSnapshot,
  onRewindSnapshot,
  onNavigate,
}: StitchTimeTravelScreenProps) {
  const { monthlyIncomePaise, monthlyExpensesPaise, currentSavingsPaise, monthlySipPaise,
    expectedReturnBps, inflationBps, horizonYears } = inputs;
  const { surplusPaise, finalNominalPaise, finalRealPaise, totalInvestedPaise } = results;
  const nominalPts = chartPoints(nominalSeries, horizonYears, maxVal);
  const realPts = chartPoints(realSeries, horizonYears, maxVal);
  const lastNominal = nominalPts[nominalPts.length - 1]!;
  const lastReal = realPts[realPts.length - 1]!;

  const nominalPath = nominalPts.map((p, i) => (i === 0 ? `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}` : `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)).join(' ');
  const realPath = realPts.map((p, i) => (i === 0 ? `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}` : `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)).join(' ');
  const areaPath = `${nominalPath} L ${(585).toFixed(1)} ${(185).toFixed(1)} L ${(40).toFixed(1)} ${(185).toFixed(1)} Z`;

  return (
    <div className="min-h-[max(884px,100dvh)] bg-sand text-ink antialiased pb-24 sm:pb-12">
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 bg-sand/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 pt-3 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Go back"
              onClick={() => onNavigate('home')}
              className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-ink hover:bg-ink/10 active:scale-95 transition-all duration-200"
            >
              <span aria-hidden="true">←</span>
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-ink">Time Travel</h1>
            </div>
          </div>
          <div className="flex items-center gap-2.5 bg-white px-3 py-1.5 rounded-full">
            <div className="relative w-9 h-9 flex items-center justify-center">
              <svg className="w-9 h-9 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" fill="none" r="15" stroke="#e4e2e0" strokeWidth="3.5" />
                <circle
                  cx="18" cy="18" fill="none" r="15" stroke="#006c51"
                  strokeDasharray="94.2" strokeDashoffset="30.14" strokeLinecap="round" strokeWidth="3.5"
                />
              </svg>
              <span className="absolute text-[10px] font-bold text-ink tracking-normal">68</span>
            </div>
            <div className="hidden sm:block pr-1">
              <p className="text-[10px] font-bold text-ink/45 uppercase">WealthScore</p>
            </div>
          </div>
        </div>
        {/* Mode navigation */}
        <nav aria-label="Sandbox modes" className="max-w-5xl mx-auto px-4 pb-3 pt-1">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="shrink-0 px-4 py-2 rounded-full bg-white text-ink font-bold text-sm hover:bg-sand active:scale-95 transition-all duration-200"
            >
              Home
            </button>
            <button
              type="button"
              aria-current="page"
              onClick={() => onNavigate('time-travel')}
              className="shrink-0 px-4 py-2 rounded-full bg-ink text-white font-bold text-sm active:scale-95 transition-all duration-200"
            >
              Time Travel
            </button>
            <button
              type="button"
              onClick={() => onNavigate('micro-sims')}
              className="shrink-0 px-4 py-2 rounded-full bg-white text-ink font-bold text-sm hover:bg-sand active:scale-95 transition-all duration-200"
            >
              Micro-Sims
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="shrink-0 px-4 py-2 rounded-full bg-white text-ink font-bold text-sm hover:bg-sand active:scale-95 transition-all duration-200"
            >
              Mentor
            </button>
            <button
              type="button"
              onClick={() => onNavigate('schemes')}
              className="shrink-0 px-4 py-2 rounded-full bg-white text-ink font-bold text-sm hover:bg-sand active:scale-95 transition-all duration-200"
            >
              Schemes
            </button>
          </div>
        </nav>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-2 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Input Sliders Card */}
          <section className="lg:col-span-5 bg-white rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Parameters</p>
                <h2 className="text-xl font-bold text-ink">Your Numbers</h2>
              </div>
              <div className="bg-mint/5 px-3 py-1.5 rounded-lg text-right">
                <p className="text-[10px] font-bold text-mint/70 uppercase">Surplus</p>
                <p className="font-bold text-sm text-mint">{formatINR(surplusPaise)}/mo</p>
              </div>
            </div>
            <div className="space-y-4 pt-1">
              {SLIDER_SPECS.map((spec) => {
                const value = inputs[spec.field];
                const isSip = spec.field === 'monthlySipPaise';
                return (
                  <div key={spec.field} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor={`slider-${spec.field}`} className="font-bold text-sm text-ink">
                        {spec.label}
                      </label>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold text-sm ${
                          isSip ? 'bg-mint/10 text-mint' : 'bg-ink/5 text-ink'
                        }`}
                      >
                        {spec.format(value)}
                      </span>
                    </div>
                    <input
                      id={`slider-${spec.field}`}
                      type="range"
                      min={spec.min}
                      max={spec.max}
                      step={spec.step}
                      value={value}
                      className="w-full h-1.5 bg-ink/10 rounded-full appearance-none cursor-pointer focus:outline-none"
                      onChange={(e) => onChange(spec.field, Number(e.currentTarget.value))}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Column: Chart + Snapshots */}
          <div className="lg:col-span-7 space-y-4">
            {/* Projection Chart Card */}
            <section className="bg-white rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Wealth Trajectory</p>
                  <h2 className="text-xl font-bold text-ink">Future Projection</h2>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-mint inline-block" />
                    <span className="text-sm text-ink/55">Nominal</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-ink inline-block" />
                    <span className="text-sm text-ink/55">Real (Inflation-Adj.)</span>
                  </div>
                </div>
              </div>
              <div className="w-full bg-sand rounded-lg p-3">
                <svg
                  aria-label="Nominal vs Real Value Projection Chart"
                  className="w-full h-32 overflow-visible"
                  viewBox="0 0 600 220"
                >
                  <defs>
                    <linearGradient id="nominalGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#006c51" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#006c51" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line x1="40" y1="20" x2="585" y2="20" stroke="#e4e2e0" strokeDasharray="4 4" strokeWidth="1" />
                  <line x1="40" y1="75" x2="585" y2="75" stroke="#e4e2e0" strokeDasharray="4 4" strokeWidth="1" />
                  <line x1="40" y1="130" x2="585" y2="130" stroke="#e4e2e0" strokeDasharray="4 4" strokeWidth="1" />
                  <line x1="40" y1="185" x2="585" y2="185" stroke="#c2c8c3" strokeWidth="1" />
                  <text x="34" y="24" textAnchor="end" fill="#424844" fontSize="10" fontWeight="600">
                    {compactINR(maxVal)}
                  </text>
                  <text x="34" y="79" textAnchor="end" fill="#424844" fontSize="10" fontWeight="600">
                    {compactINR(maxVal / 2)}
                  </text>
                  <text x="34" y="188" textAnchor="end" fill="#424844" fontSize="10" fontWeight="600">
                    ₹0
                  </text>
                  <text x="40" y="205" textAnchor="start" fill="#424844" fontSize="10" fontWeight="600">
                    Today
                  </text>
                  <text x="312" y="205" textAnchor="middle" fill="#424844" fontSize="10" fontWeight="600">
                    Yr {Math.round(horizonYears / 2)}
                  </text>
                  <text x="585" y="205" textAnchor="end" fill="#424844" fontSize="10" fontWeight="600">
                    Yr {horizonYears}
                  </text>
                  <path d={areaPath} fill="url(#nominalGrad)" />
                  <path d={nominalPath} fill="none" stroke="#006c51" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
                  <path d={realPath} fill="none" stroke="#10231b" strokeDasharray="6 4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                  <circle cx={lastNominal.x} cy={lastNominal.y} r="5" fill="#006c51" stroke="#ffffff" strokeWidth="2" />
                  <circle cx={lastReal.x} cy={lastReal.y} r="4.5" fill="#10231b" stroke="#ffffff" strokeWidth="2" />
                </svg>
              </div>
              {/* 4-Metric Summary Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-sand rounded-lg p-3">
                  <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Final Nominal</p>
                  <p className="font-bold text-sm text-mint">{compactINR(finalNominalPaise)}</p>
                </div>
                <div className="bg-sand rounded-lg p-3">
                  <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Final Real</p>
                  <p className="font-bold text-sm text-ink">{compactINR(finalRealPaise)}</p>
                </div>
                <div className="bg-sand rounded-lg p-3">
                  <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Total Invested</p>
                  <p className="font-bold text-sm text-ink">{compactINR(totalInvestedPaise)}</p>
                </div>
                <div className="bg-sand rounded-lg p-3">
                  <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Surplus</p>
                  <p className="font-bold text-sm text-ink">{formatINR(surplusPaise)}/mo</p>
                </div>
              </div>
              {/* Warning Banner */}
              {warnings.length > 0 && (
                <div className="rounded-lg bg-signal/10 border border-signal px-3.5 py-2.5 flex items-start gap-2.5">
                  <span className="text-signal shrink-0 mt-0.5" aria-hidden="true">⚠️</span>
                  <p className="font-bold text-sm text-signal">{warnings.join(' ')}</p>
                </div>
              )}
            </section>

            {/* Snapshot Controls Card */}
            <section className="bg-white rounded-xl p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Scenario Memory</p>
                  <h2 className="text-xl font-bold text-ink">Snapshots</h2>
                </div>
                <span className={`px-3 py-1 rounded-full font-bold text-[10px] uppercase ${
                  activeSnapshotId ? 'bg-mint/10 text-mint' : 'bg-ink/5 text-ink'
                }`}>
                  Active: {activeSnapshotId ?? '—'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="snapshot-name-input"
                  type="text"
                  placeholder="Name this scenario (e.g., Aggressive SIP)"
                  value={snapshotName}
                  onChange={(e) => onSetSnapshotName(e.currentTarget.value)}
                  className="flex-1 rounded-lg bg-sand border border-ink/10 px-3.5 py-2.5 text-sm text-ink focus:border-mint focus:ring-2 focus:ring-mint/25 focus:outline-none"
                />
                <button
                  id="save-snapshot-btn"
                  type="button"
                  onClick={onSaveSnapshot}
                  className="px-5 py-2.5 rounded-lg bg-mint text-white font-bold text-sm hover:bg-mint/90 active:scale-95 transition-all duration-200 shrink-0"
                >
                  Save
                </button>
              </div>
              <p className="text-sm text-ink/60 bg-sand rounded-lg px-3.5 py-2">
                Comparing current sliders against{' '}
                <span className="font-bold text-ink">{activeSnapshotId ?? 'Baseline Plan'}</span>.
              </p>
              <div className="space-y-2.5" id="snapshots-list">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-sand"
                  >
                    <div>
                      <p className="font-bold text-sm text-ink">{snap.label}</p>
                      <p className="text-[10px] font-bold text-ink/45">
                        {snap.createdAt} • {formatINR(snap.monthlySipPaise)} SIP • {snap.horizonYears} YRS
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRewindSnapshot(snap.id)}
                      className={`px-3.5 py-1.5 rounded-full border border-ink font-bold text-sm hover:bg-sand active:scale-95 transition-all duration-200 shrink-0 ${
                        snap.id === activeSnapshotId ? 'bg-ink text-white' : 'text-ink'
                      }`}
                    >
                      Rewind / Compare
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="pt-4 pb-6 text-center">
        <p className="text-sm text-ink/55 max-w-2xl mx-auto leading-relaxed">
          Educational simulation only. All math runs locally on-device — AI explains concepts but never calculates
          money.
        </p>
      </footer>

      {/* Mobile Bottom Nav */}
      <nav aria-label="Primary navigation" className="md:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-2 overflow-x-auto bg-white border-t border-ink/10">
        {[
          { id: 'home', label: 'Home', icon: '🏠' },
          { id: 'time-travel', label: 'Time Travel', icon: '⏳' },
          { id: 'micro-sims', label: 'Micro-Sims', icon: '⚡' },
          { id: 'mentor', label: 'Mentor', icon: '🎙️' },
          { id: 'schemes', label: 'Schemes', icon: '🏛️' },
        ].map((item) => {
          const active = item.id === 'time-travel';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id as AppMode)}
              className={`flex flex-col items-center justify-center rounded-full px-4 py-2 shrink-0 transition-all duration-200 active:scale-95 ${
                active ? 'bg-mint/10 text-mint' : 'text-ink/45 hover:bg-sand hover:text-ink'
              }`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="text-[10px] font-bold mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
