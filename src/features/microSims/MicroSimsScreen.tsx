import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { ChallengeId, FinePrintCaseData, LocalAppState, SimResult, UpiScenarioData } from '@shared/types';
import { pickDaily, scoreMicroSim } from '@/engine/microSims';
import { localDayKey } from '@/lib/dates';
import { formatINR } from '@/lib/formatINR';
import { requestScenario } from '@/ai/apiClient';
import { ScoreSubmit } from '@/features/leaderboard/ScoreSubmit';
import { PageHero } from '@/components/ui/PageHero';
import type { OutboundPreview } from '@/ai/buildRequests';
import upiRaw from '@/data/upiScenarios.json';
import fineRaw from '@/data/finePrintCases.json';

interface Props { state: LocalAppState; setState: Dispatch<SetStateAction<LocalAppState>>; onOutbound: (preview: OutboundPreview) => void }
type Tab = 'upi-scam' | 'fine-print';

const UPIS = upiRaw as unknown as UpiScenarioData[];
const FINES = fineRaw as unknown as FinePrintCaseData[];

export function MicroSimsScreen({ state, setState, onOutbound }: Props) {
  const [tab, setTab] = useState<Tab>('upi-scam');
  const [phase, setPhase] = useState<'intro'|'playing'|'done'>('intro');
  const [remaining, setRemaining] = useState(60);
  const [result, setResult] = useState<SimResult|null>(null);
  const [selected, setSelected] = useState<string|null>(null);
  const [inspected, setInspected] = useState<string[]>([]);
  const [clickedClauses, setClickedClauses] = useState<string[]>([]);
  const [generatedUpi, setGeneratedUpi] = useState<UpiScenarioData|null>(null);
  const [generatedFine, setGeneratedFine] = useState<FinePrintCaseData|null>(null);
  const [generating, setGenerating] = useState(false);
  const started = useRef(0);
  const day = useMemo(() => localDayKey(), []);
  const upi = generatedUpi ?? pickDaily(UPIS, `${day}:upi`);
  const fine = generatedFine ?? pickDaily(FINES, `${day}:fine`);
  const challengeId: ChallengeId = tab === 'upi-scam' ? 'upi-scam-v1' : 'fine-print-v1';

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      const elapsed = (Date.now()-started.current)/1000;
      setRemaining(Math.max(0, Math.ceil(60-elapsed)));
      if (elapsed >= 60) finish(false, 60);
    }, 200);
    return () => window.clearInterval(id);
  }, [phase]);

  const finish = (correct:boolean, seconds:number) => {
    const now = new Date();
    const res = scoreMicroSim(tab, correct, seconds, localDayKey(now), now.toISOString());
    setResult(res); setPhase('done');
    setState((s) => {
      const prev = s.sims[res.challengeId];
      const log = [...(s.simLog ?? []), { dayKey:res.dayKey, challengeId:res.challengeId, score:res.score, completedAt:res.completedAt }].slice(-90);
      return { ...s, simLog:log, sims: (!prev || prev.score < res.score) ? { ...s.sims,[res.challengeId]:res } : s.sims };
    });
  };

  const start = () => { started.current=Date.now(); setRemaining(60); setSelected(null); setInspected([]); setClickedClauses([]); setResult(null); setPhase('playing'); };
  const choose = (correct:boolean, id:string) => { if (phase!=='playing') return; setSelected(id); finish(correct, Math.min(60,(Date.now()-started.current)/1000)); };
  const trueFineCost = fine.headlineCostPaise + fine.clauses.filter((c)=>clickedClauses.includes(c.id)).reduce((sum,c)=>sum+(c.trap?.costPaise??0),0);

  const generate = async () => {
    setGenerating(true);
    try {
      const out = await requestScenario({ kind:tab, language:state.settings.language, avoidIds:[tab==='upi-scam'?upi.id:fine.id] });
      if (tab==='upi-scam' && out.scenario.kind==='upi-scam') setGeneratedUpi(out.scenario);
      if (tab==='fine-print' && out.scenario.kind==='fine-print') setGeneratedFine(out.scenario);
      setPhase('intro'); setSelected(null); setClickedClauses([]); setInspected([]); setRemaining(60);
    } catch { /* bundled scenario remains available */ }
    finally { setGenerating(false); }
  };

  return <div className="space-y-5">
    <PageHero
      eyebrow="Daily 60-Second Micro-Sims"
      title="Spot the trap before the money moves."
      description="Quick, hands-on drills covering fake UPI collect requests and hidden loan/insurance fine print."
      right={
        <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-left backdrop-blur-md lg:text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">Timer</p>
          <p className={`mt-1 font-display text-3xl font-extrabold tabular-nums ${remaining <= 10 ? 'text-orange-300' : 'text-white'}`}>{remaining}s</p>
          <p className="mt-0.5 text-xs font-medium text-white/65">{tab === 'upi-scam' ? 'UPI Scam' : 'Fine-Print X-Ray'}</p>
        </div>
      }
    />
    <div className="flex gap-2">{([['upi-scam','UPI Scam','📲'],['fine-print','Fine-Print X-Ray','🔎']] as const).map(([id,label,icon]) => <button key={id} type="button" onClick={()=>{setTab(id);setPhase('intro');setRemaining(60)}} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab===id?'bg-gradient-to-r from-ink to-[#173f31] text-white shadow-md':'border border-ink/10 bg-white text-ink shadow-card hover:bg-white/90'}`}><span className="mr-1.5">{icon}</span>{label}</button>)}</div>

    <section className="overflow-hidden rounded-3xl bg-white shadow-card">
      <div className="flex items-center justify-between bg-ink px-5 py-4 text-white"><div><span className="block text-xs uppercase tracking-[0.16em] text-white/50">{tab==='upi-scam'?'Simulated payment screen':'Contract X-Ray'}</span><span className="mt-1 block text-sm">{tab==='upi-scam'?`Collect request · ${formatINR(upi.amountPaise)}`:`True 1-year cost · ${formatINR(trueFineCost)}`}</span></div><div className={`text-2xl font-bold tabular-nums ${remaining<=10?'text-signal':''}`}>{remaining}s</div></div>
      <div className="h-1.5 bg-white/10"><div className="h-full bg-mint transition-all" style={{width:`${remaining/60*100}%`}}/></div>

      {phase==='intro' && <div className="p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Today’s challenge</h2><button type="button" onClick={generate} disabled={generating} className="rounded-full border border-mint/40 px-3 py-1.5 text-xs font-bold text-mint">{generating?'Generating…':'Generate New Scenario'}</button></div>
        {tab==='upi-scam'?<PhoneMock upi={upi} phase="intro" inspected={inspected} setInspected={setInspected}/>:<DocumentMock fine={fine} clicked={clickedClauses} setClicked={setClickedClauses}/>} 
        <button type="button" onClick={start} className="mt-5 w-full rounded-xl bg-mint px-5 py-3 font-bold text-white sm:w-auto">Start 60s challenge</button>
      </div>}

      {phase==='playing' && <div className="p-5">{tab==='upi-scam'?<PhoneMock upi={upi} phase="playing" inspected={inspected} setInspected={setInspected}/>:<DocumentMock fine={fine} clicked={clickedClauses} setClicked={setClickedClauses}/>}<div className="mt-4 grid gap-2">{(tab==='upi-scam'?upi.options:fine.options).map((o)=><button key={o.id} type="button" onClick={()=>choose('safe' in o?o.safe:o.correct,o.id)} className="rounded-xl border border-ink/15 px-4 py-3 text-left text-sm font-semibold transition hover:border-mint hover:bg-mint/5">{o.label}</button>)}</div></div>}

      {phase==='done' && result && <div className="p-5"><div className="flex items-center gap-4"><div className={`flex h-20 w-20 items-center justify-center rounded-full text-white ${result.outcome==='safe'?'bg-mint':result.outcome==='caution'?'bg-amber-500':'bg-signal'}`}><span className="text-2xl font-bold">{result.score}</span></div><div><h2 className="text-lg font-bold">{result.outcome==='safe'?'Safe move.':result.outcome==='loss'?'That could cost you.':'Caution — quick, but verify.'}</h2><p className="text-sm text-ink/60">Your 60-second decision is scored locally.</p></div></div>{tab==='upi-scam'?(upi.options.find((o)=>o.id===selected)?.explanation ?? upi.options.find((o)=>o.safe)?.explanation):(fine.options.find((o)=>o.id===selected)?.explanation ?? fine.options.find((o)=>o.correct)?.explanation)}<div className="mt-5 flex gap-2"><button type="button" onClick={start} className="rounded-xl bg-mint px-4 py-2 text-sm font-bold text-white">Try again</button><button type="button" onClick={()=>generate()} className="rounded-xl border border-ink/15 px-4 py-2 text-sm font-semibold">Generate New Scenario</button></div><div className="mt-5"><ScoreSubmit challengeId={challengeId} score={result.score} state={state} setState={setState} onOutbound={onOutbound}/></div></div>}
    </section>
  </div>
}

function PhoneMock({ upi, phase, inspected, setInspected }:{upi:UpiScenarioData;phase:'intro'|'playing';inspected:string[];setInspected:(v:string[])=>void}) {
  const renderLine=(line:string)=>{const found=upi.clues.find((c)=>line.includes(c.label)); if(!found)return line; const open=inspected.includes(found.id); return <button type="button" onClick={()=>setInspected(open?inspected.filter((id)=>id!==found.id):[...inspected,found.id])} className={`rounded px-1 ${open?'bg-signal/20 ring-1 ring-signal/50':'bg-amber-100 ring-1 ring-amber-300'}`}><span>{line}</span>{open&&<span className="block mt-1 text-xs font-normal text-ink/70">Inspect clue: {found.hint}</span>}</button>};
  return <div className="grid gap-4 md:grid-cols-[240px_1fr]"><div className="rounded-[2rem] border-4 border-ink bg-ink p-2 shadow-card"><div className="rounded-[1.4rem] bg-white p-3"><div className="flex items-center justify-between border-b border-ink/10 pb-2"><div><div className="text-[10px] text-ink/45">SMS · {upi.channel}</div><div className="text-xs font-bold">Payment alert</div></div><span className="text-xl">📲</span></div><div className="mt-3 space-y-2 text-xs leading-relaxed">{upi.messageLines.map((line)=><div key={line}>{renderLine(line)}</div>)}</div></div></div><div className="flex flex-col justify-center"><p className="text-sm leading-relaxed text-ink/80">{upi.prompt}</p>{phase==='playing'&&<div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={()=>setInspected(upi.clues.map((c)=>c.id))} className="rounded-full border border-mint/40 px-3 py-1.5 text-xs font-bold text-mint">Inspect all clues</button><span className="self-center text-xs text-ink/50">{inspected.length}/{upi.clues.length} clues inspected</span></div>}<div className="mt-4 grid grid-cols-3 gap-2"><button className="rounded-xl border border-ink/15 py-2 text-xs font-bold">Block</button><button className="rounded-xl border border-mint/40 py-2 text-xs font-bold text-mint">Verify</button><button className="rounded-xl bg-signal py-2 text-xs font-bold text-white">Approve</button></div></div></div>
}

function DocumentMock({ fine, clicked, setClicked }:{fine:FinePrintCaseData;clicked:string[];setClicked:(v:string[])=>void}) { return <div className="grid gap-4 md:grid-cols-[1fr_220px]"><div className="rounded-xl border border-ink/10 bg-sand p-4"><p className="text-xs font-bold uppercase tracking-wide text-ink/45">{fine.title}</p><div className="mt-3 space-y-2">{fine.clauses.map((c)=>{const open=clicked.includes(c.id); return <button key={c.id} type="button" onClick={()=>setClicked(open?clicked.filter((id)=>id!==c.id):[...clicked,c.id])} className={`block w-full rounded-lg border px-3 py-2.5 text-left text-xs leading-relaxed ${c.trap?(open?'border-signal/50 bg-signal/10':'border-amber-300/60 bg-white'):'border-ink/10 bg-white'}`}><span>{c.text}</span>{open&&c.trap&&<span className="mt-1 block font-semibold text-signal">X-Ray: {c.trap.note}{c.trap.costPaise?` · +${formatINR(c.trap.costPaise)}`:''}</span>}</button>})}</div></div><div className="rounded-xl bg-ink p-4 text-white"><div className="text-xs uppercase tracking-wide text-white/50">True 1-Year Cost</div><div className="mt-1 text-2xl font-bold tabular-nums">{formatINR(fine.headlineCostPaise+fine.clauses.filter((c)=>clicked.includes(c.id)).reduce((sum,c)=>sum+(c.trap?.costPaise??0),0))}</div><p className="mt-3 text-xs leading-relaxed text-white/65">Tap each clause to reveal fees and sub-limits.</p></div></div> }
