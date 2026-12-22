import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { LocalAppState } from '@shared/types';
import type { OutboundPreview } from '@/ai/buildRequests';
import { formatINR } from '@/lib/formatINR';
import { ScoreSubmit } from '@/features/leaderboard/ScoreSubmit';

interface Props { state: LocalAppState; setState: Dispatch<SetStateAction<LocalAppState>>; onOutbound: (preview: OutboundPreview) => void }

const NEWS = ['Sensex opens 8% lower', 'Volatility spikes across sectors', 'Investors rush for exit', 'Bond yields climb', 'Closing bell: liquidity sell-off'];

export function CrashScreen({ state, setState, onOutbound }: Props) {
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [step, setStep] = useState(0);
  const [portfolio, setPortfolio] = useState(10000000);
  const [hold, setHold] = useState(10000000);
  const [actions, setActions] = useState<string[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<number | null>(null);

  const newsIndex = step % NEWS.length;
  const feed = useMemo(() => {
    const points = Array.from({ length: 31 }, (_, i) => {
      const drift = i < 8 ? -1.3 : i < 16 ? -0.15 : i < 23 ? 0.42 : 0.65;
      const market = 100 - i * (i < 8 ? 1.25 : i < 16 ? 0.55 : -0.28);
      const actionOffset = actions.reduce((sum, a) => sum + (a === 'dip' ? 0.35 : a === 'sell' ? -0.8 : 0.05), 0);
      return { minute: i, market: Math.round((market + actionOffset) * 100) / 100, hold: Math.round((100 - i * (i < 8 ? 1.15 : i < 16 ? 0.45 : -0.31)) * 100) / 100 };
    });
    return points;
  }, [actions]);

  useEffect(() => {
    if (!running) return;
    timer.current = window.setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        setStep(next);
        if (next >= 30) { setRunning(false); setDone(true); }
        return next;
      });
    }, 650);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [running]);

  const act = (action: 'dip' | 'hold' | 'sell') => {
    setActions((s) => [...s, action]);
    setPortfolio((p) => action === 'dip' ? p * 1.008 : action === 'sell' ? p * 0.965 : p * 0.997);
    setHold((p) => p * (action === 'hold' ? 0.996 : 0.998));
  };

  const start = () => { setRunning(true); setDone(false); setElapsed(0); setStep(0); setPortfolio(10000000); setHold(10000000); setActions([]); };
  const returnPct = ((portfolio - 10000000) / 10000000) * 100;
  const holdPct = ((hold - 10000000) / 10000000) * 100;
  const score = Math.max(0, Math.min(100, Math.round(55 + holdPct - returnPct)));

  return (
    <div className="space-y-5">
      <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-mint">60-Second Market Crash Panic-Test</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">The ticker is falling. What do you do?</h1><p className="mt-2 max-w-2xl text-sm text-ink/65">A ₹1,00,000 practice portfolio. Live buy, hold and panic decisions update the result in real time.</p></header>

      <section className="overflow-hidden rounded-3xl bg-ink text-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div><span className="text-xs uppercase tracking-[0.16em] text-white/50">Live ticker</span><div className="mt-1 text-sm font-semibold">NIFTY SIM <span className="ml-2 text-signal">↓ {Math.max(0, 8 - step * 0.16).toFixed(1)}%</span></div></div>
          <div className="flex gap-2"><button type="button" onClick={start} className="rounded-full bg-mint px-4 py-2 text-xs font-bold">Start</button><button type="button" onClick={() => setRunning((v) => !v)} className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold">{running ? 'Pause' : 'Resume'}</button></div>
        </div>
        <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_280px]">
          <div className="border-b border-white/10 p-4 md:border-b-0 md:border-r">
            <div className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={feed.slice(0, Math.max(2, step + 2))}><defs><linearGradient id="crashFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e86f3a" stopOpacity="0.32"/><stop offset="1" stopColor="#e86f3a" stopOpacity="0.02"/></linearGradient></defs><CartesianGrid stroke="rgba(255,255,255,.08)" vertical={false}/><XAxis dataKey="minute" tick={{ fill:'#b7c5be', fontSize:11 }} /><YAxis tick={{ fill:'#b7c5be', fontSize:11 }} width={38}/><Tooltip contentStyle={{ background:'#10231b', border:'1px solid rgba(255,255,255,.15)', borderRadius:12 }}/><Area type="monotone" dataKey="market" name="Your path" stroke="#e86f3a" strokeWidth={3} fill="url(#crashFill)" isAnimationActive/><Line type="monotone" dataKey="hold" name="Disciplined hold" stroke="#8ff6d0" strokeWidth={2} strokeDasharray="5 5" dot={false}/></AreaChart></ResponsiveContainer></div>
            {running && <div role="status" className="mx-2 mb-2 animate-pulse rounded-xl border border-signal/30 bg-signal/15 px-4 py-3 text-sm"><span className="font-bold text-signal">BREAKING: </span>{NEWS[newsIndex]}</div>}
          </div>
          <aside className="p-5">
            <div className="text-xs uppercase tracking-[0.16em] text-white/50">Virtual portfolio</div>
            <div className="mt-1 text-3xl font-bold tabular-nums">{formatINR(portfolio)}</div>
            <div className={`mt-1 text-sm font-semibold ${returnPct >= 0 ? 'text-mint' : 'text-signal'}`}>{returnPct >= 0 ? '+' : ''}{returnPct.toFixed(2)}%</div>
            <div className="mt-5 grid gap-2">
              <button type="button" onClick={() => act('dip')} disabled={!running && elapsed === 0} className="rounded-xl bg-mint px-4 py-3 text-sm font-bold">Buy Dip</button>
              <button type="button" onClick={() => act('hold')} disabled={!running && elapsed === 0} className="rounded-xl border border-white/20 px-4 py-3 text-sm font-semibold">Hold</button>
              <button type="button" onClick={() => act('sell')} disabled={!running && elapsed === 0} className="rounded-xl bg-signal px-4 py-3 text-sm font-bold">Panic Sell</button>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-mint transition-all" style={{ width: `${(elapsed / 30)*100}%` }}/></div>
            <div className="mt-1 text-right text-xs text-white/50">{30-elapsed}s</div>
          </aside>
        </div>
      </section>

      {(done || elapsed >= 30) && <section className="grid gap-3 sm:grid-cols-2"><Outcome label="Your return" value={formatINR(portfolio)} pct={returnPct} /><Outcome label="Disciplined hold" value={formatINR(hold)} pct={holdPct} mint /><div className="sm:col-span-2"><ScoreSubmit challengeId="crash-panic-v1" score={score} state={state} setState={setState} onOutbound={onOutbound}/></div></section>}
    </div>
  );
}

function Outcome({ label, value, pct, mint=false }: { label:string; value:string; pct:number; mint?:boolean }) { return <div className="rounded-2xl bg-white p-5 shadow-card"><div className="text-xs text-ink/55">{label}</div><div className="mt-1 text-2xl font-bold text-ink">{value}</div><div className={`mt-1 text-sm font-semibold ${pct>=0?'text-mint':'text-signal'} ${mint?'':'opacity-90'}`}>{pct>=0?'＋':''}{pct.toFixed(2)}%</div></div> }
