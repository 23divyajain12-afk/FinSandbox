import type { Dispatch, SetStateAction } from 'react';
import type { LocalAppState } from '@shared/types';
import { Drawer } from '@/components/ui/Drawer';
import nudgesRaw from '@/data/nudges.json';

export type AppMode = 'home' | 'time-travel' | 'micro-sims' | 'crash' | 'mentor' | 'schemes' | 'leaderboard';

interface Nudge {
  id: string;
  date: string;
  title: string;
  body: string;
  mode: AppMode | 'privacy';
  cta: string;
}

const NUDGES = nudgesRaw as Nudge[];

interface CalendarNudgesDrawerProps {
  open: boolean;
  onClose: () => void;
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
  onOpen: (target: AppMode | 'privacy') => void;
  onToast: (toast: { title: string; target: AppMode | 'privacy'; cta: string }) => void;
}

export function CalendarNudgesDrawer({ open, onClose, state, setState, onOpen, onToast }: CalendarNudgesDrawerProps) {
  const doneCount = NUDGES.filter((n) => state.nudgesDone[n.id]).length;

  const toggle = (id: string) => {
    setState((s) => ({ ...s, nudgesDone: { ...s.nudgesDone, [id]: !s.nudgesDone[id] } }));
  };

  return (
    <Drawer open={open} onClose={onClose} title="Calendar Demo Nudges" subtitle="A practice month of gentle money reminders">
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={() => onToast({ title: 'Salary credited — test your monthly SIP', target: 'time-travel', cta: 'Plan SIP' })} className="rounded-xl border border-mint/30 bg-mint/10 px-2 py-3 text-xs font-bold text-ink">Salary Day</button>
          <button type="button" onClick={() => onToast({ title: 'Diwali EMI Sale — inspect the true 1-year cost', target: 'micro-sims', cta: 'Inspect offer' })} className="rounded-xl border border-signal/30 bg-signal/10 px-2 py-3 text-xs font-bold text-ink">Diwali EMI Sale</button>
          <button type="button" onClick={() => onToast({ title: 'Tax season — compare schemes and tax benefits', target: 'schemes', cta: 'Find benefits' })} className="rounded-xl border border-ink/15 bg-white px-2 py-3 text-xs font-bold text-ink">Tax Season</button>
        </div>
        <div className="rounded-xl border border-ink/10 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-ink">Demo month progress</span>
            <span className="font-bold text-mint">{doneCount}/{NUDGES.length} done</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink/10">
            <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${(doneCount / NUDGES.length) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink/55">
            These are sample nudges for a pretend month. We do not access your real calendar, contacts or notifications, and
            nothing is scheduled in the background.
          </p>
        </div>

        <ol className="space-y-3">
          {NUDGES.map((n) => {
            const done = !!state.nudgesDone[n.id];
            return (
              <li key={n.id} className={`rounded-2xl border p-4 shadow-card transition ${done ? 'border-mint/30 bg-mint/5' : 'border-ink/10 bg-white'}`}>
                <div className="flex items-start gap-3">
                  <div className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-sand px-2 py-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-ink/45">Demo</span>
                    <span className="text-xs font-bold text-ink">{n.date}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className={`font-semibold text-ink ${done ? 'line-through decoration-mint/60' : ''}`}>{n.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink/70">{n.body}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpen(n.mode)}
                        className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ink/85"
                      >
                        {n.cta}
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink/75 hover:bg-sand">
                        <input type="checkbox" checked={done} onChange={() => toggle(n.id)} className="h-3.5 w-3.5 accent-mint" />
                        {done ? 'Done' : 'Mark done'}
                      </label>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </Drawer>
  );
}
