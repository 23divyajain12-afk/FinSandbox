import { useEffect, useMemo, useState } from 'react';
import type { Language, LocalAppState } from '@shared/types';
import { computeWealthScore } from '@/engine/wealthScore';
import { defaultState } from '@/state/defaults';
import { clearState, loadState, saveState } from '@/state/persistence';
import { LANGUAGE_OPTIONS, t } from '@/lib/i18n';
import { MODES, type AppMode } from '@/lib/modes';
import type { OutboundPreview } from '@/ai/buildRequests';
import { Drawer } from '@/components/ui/Drawer';
import { PILLAR_META, PILLAR_ORDER, WealthPillars, scoreRingStyle } from '@/components/WealthPillars';
import { HomeScreen } from '@/features/home/HomeScreen';
import { TimeTravelScreen } from '@/features/timeTravel/TimeTravelScreen';
import { MicroSimsScreen } from '@/features/microSims/MicroSimsScreen';
import { CrashScreen } from '@/features/crash/CrashScreen';
import { MentorScreen } from '@/features/mentor/MentorScreen';
import { SchemesScreen } from '@/features/schemes/SchemesScreen';
import { LeaderboardScreen } from '@/features/leaderboard/LeaderboardScreen';
import { PrivacyInspectorDrawer } from '@/features/privacy/PrivacyInspectorDrawer';
import { CalendarNudgesDrawer } from '@/features/nudges/CalendarNudgesDrawer';
import nudgesRaw from '@/data/nudges.json';

const NUDGE_IDS = (nudgesRaw as { id: string }[]).map((n) => n.id);

export function App() {
  const [state, setState] = useState<LocalAppState>(() => loadState() ?? structuredClone(defaultState));
  const [mode, setMode] = useState<AppMode>('home');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [nudgesOpen, setNudgesOpen] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [mentorDraft, setMentorDraft] = useState('');
  const [lastOutbound, setLastOutbound] = useState<OutboundPreview | null>(null);
  const [nudgeToast, setNudgeToast] = useState<{ title: string; target: AppMode | 'privacy'; cta: string } | null>(null);

  const language = state.settings.language;
  const score = useMemo(() => computeWealthScore(state.profile, state.sims), [state.profile, state.sims]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mode]);

  const pendingNudges = NUDGE_IDS.filter((id) => !state.nudgesDone[id]).length;
  const sortedPillars = [...PILLAR_ORDER].sort((a, b) => score.pillars[a].score - score.pillars[b].score);
  const weakest = sortedPillars[0]!;
  const emergencyMonths = state.profile.monthlyExpensesPaise > 0
    ? state.profile.emergencyFundPaise / state.profile.monthlyExpensesPaise
    : 0;
  const uniqueDays = [...new Set((state.simLog ?? []).map((entry) => entry.dayKey))].sort().reverse();
  let streak = 0;
  let cursor = new Date();
  const localKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  for (const dayKey of uniqueDays) {
    if (dayKey !== localKey(cursor)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const setLanguage = (next: Language) => {
    setState((s) => ({ ...s, settings: { ...s.settings, language: next } }));
  };

  const resetData = () => {
    if (!window.confirm('Clear all Finance Sandbox data stored in this browser? This cannot be undone.')) return;
    clearState();
    setState(structuredClone(defaultState));
    setMentorDraft('');
    setLastOutbound(null);
    setMode('home');
  };

  const openFromNudge = (target: AppMode | 'privacy') => {
    setNudgesOpen(false);
    if (target === 'privacy') setPrivacyOpen(true);
    else setMode(target);
  };

  const navButton = (m: (typeof MODES)[number], mobile = false) => {
    const active = mode === m.id;
    return (
      <button
        key={m.id}
        type="button"
        onClick={() => setMode(m.id)}
        aria-current={active ? 'page' : undefined}
        className={
          mobile
            ? `flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold ${
                active
                  ? 'bg-gradient-to-r from-ink to-[#153d2f] text-white shadow-md'
                  : 'border border-ink/10 bg-white/90 text-ink/75 hover:bg-white hover:text-ink'
              }`
            : `relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                active
                  ? 'bg-gradient-to-r from-ink to-[#173f31] font-semibold text-white shadow-md'
                  : 'text-ink/70 hover:bg-white/80 hover:text-ink'
              }`
        }
      >
        {!mobile && active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-emerald-400"
          />
        )}
        <span
          aria-hidden="true"
          className={`flex h-7 w-7 items-center justify-center rounded-lg text-sm ${
            active ? 'bg-white/15' : 'bg-white shadow-sm'
          }`}
        >
          {m.icon}
        </span>
        <span>{t(language, m.labelKey)}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <button type="button" onClick={() => setMode('home')} className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-mint rounded-xl">
            <img
              src="/logo-icon.png"
              alt="Finance Sandbox logo"
              className="h-10 w-10 shrink-0 rounded-xl bg-[#f7f6f2] object-contain p-0.5 ring-1 ring-ink/10 shadow-sm"
            />
            <span className="min-w-0">
              <span className="block truncate font-display text-sm font-extrabold leading-tight tracking-tight text-ink sm:text-base">{t(language, 'appName')}</span>
              <span className="hidden truncate text-xs font-medium text-ink/50 sm:block">{t(language, 'tagline')}</span>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setNudgesOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-2.5 py-2 text-sm font-semibold text-ink transition hover:bg-sand focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
              aria-label={`Calendar demo nudges, ${pendingNudges} pending`}
            >
              <span aria-hidden="true">🔔</span>
              <span className="hidden md:inline">Nudges</span>
              {pendingNudges > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-signal px-1 text-[10px] font-bold text-white" aria-hidden="true">
                  {pendingNudges}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-mint/40 bg-mint/10 px-2.5 py-2 text-sm font-semibold text-ink transition hover:bg-mint/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
              aria-label="Open Privacy Inspector"
            >
              <span aria-hidden="true">🛡️</span>
              <span className="hidden md:inline">Privacy</span>
            </button>
            <div className="hidden items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1.5 md:flex" aria-label={`${emergencyMonths.toFixed(1)} months emergency runway and ${streak} day streak`}>
              <div className="w-16">
                <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wide text-ink/45"><span>Runway</span><span>{emergencyMonths.toFixed(1)}m</span></div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-mint" style={{ width: `${Math.min(100, emergencyMonths / 6 * 100)}%` }} /></div>
              </div>
              <span className="rounded-full bg-signal/10 px-2 py-1 text-[10px] font-bold text-signal">🔥 {streak}d</span>
            </div>
            <button
              type="button"
              onClick={() => setScoreOpen(true)}
              aria-label={`WealthScore ${score.score} out of 100, ${score.band}. Open breakdown.`}
              className="flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 shadow-card transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-mint"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full p-1" style={scoreRingStyle(score.score)}>
                <span className="flex h-full w-full items-center justify-center rounded-full bg-white text-xs font-bold text-ink">{score.score}</span>
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink/45">{t(language, 'wealthScore')}</span>
                <span className="block text-xs font-bold text-ink">{score.band}</span>
              </span>
            </button>
          </div>
        </div>

        <nav aria-label="Modes" className="flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden">
          {MODES.map((m) => navButton(m, true))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 lg:block" aria-label="Sidebar">
          <div className="sticky top-24 space-y-5">
            <nav className="space-y-1" aria-label="Primary">
              {MODES.map((m) => navButton(m))}
            </nav>
            <div className="rounded-2xl bg-white p-4 shadow-card">
              <label className="block text-xs font-semibold uppercase tracking-wide text-ink/45">
                {t(language, 'language')}
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  className="mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-2.5 py-2 text-sm font-normal normal-case tracking-normal text-ink outline-none focus:border-mint focus:ring-2 focus:ring-mint/25"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>{opt.label}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={resetData}
                className="mt-3 w-full rounded-lg border border-ink/15 px-3 py-2 text-xs font-semibold text-ink/70 transition hover:border-signal/40 hover:bg-signal/5 hover:text-signal"
              >
                {t(language, 'clearData')}
              </button>
              <p className="mt-2 text-[11px] leading-relaxed text-ink/45">
                Saved only in this browser. No account, no cloud sync.
              </p>
            </div>
          </div>
        </aside>

        <main id="main" className="min-w-0 flex-1 pb-10">
          {mode === 'home' && (
            <HomeScreen
              state={state}
              score={score}
              onNavigate={setMode}
              onOpenNudges={() => setNudgesOpen(true)}
              onOpenPrivacy={() => setPrivacyOpen(true)}
              onOpenScore={() => setScoreOpen(true)}
            />
          )}
          {mode === 'time-travel' && <TimeTravelScreen state={state} setState={setState} />}
          {mode === 'micro-sims' && <MicroSimsScreen state={state} setState={setState} onOutbound={setLastOutbound} />}
          {mode === 'crash' && <CrashScreen state={state} setState={setState} onOutbound={setLastOutbound} />}
          {mode === 'mentor' && (
            <MentorScreen
              state={state}
              setState={setState}
              score={score}
              draft={mentorDraft}
              setDraft={setMentorDraft}
              onOutbound={setLastOutbound}
              onOpenPrivacy={() => setPrivacyOpen(true)}
              onNavigate={setMode}
            />
          )}
          {mode === 'schemes' && <SchemesScreen state={state} setState={setState} onOutbound={setLastOutbound} onOpenTimeTravel={() => setMode('time-travel')} />}
          {mode === 'leaderboard' && <LeaderboardScreen state={state} setState={setState} />}
        </main>
      </div>

      {nudgeToast && (
        <button
          type="button"
          onClick={() => { openFromNudge(nudgeToast.target); setNudgeToast(null); }}
          className="fixed bottom-5 left-1/2 z-[55] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-mint/30 bg-ink px-4 py-3 text-left text-white shadow-2xl"
        >
          <span><span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-mint">Calendar nudge</span><span className="mt-0.5 block text-sm font-semibold">{nudgeToast.title}</span></span>
          <span className="shrink-0 rounded-full bg-mint px-3 py-1.5 text-xs font-bold">{nudgeToast.cta} →</span>
        </button>
      )}

      <footer className="border-t border-ink/10 bg-white/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs leading-relaxed text-ink/50 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <img src="/logo-icon.png" alt="" className="h-5 w-5 rounded bg-[#f7f6f2] object-contain ring-1 ring-ink/10" />
            <span>Finance Sandbox · Educational prototype. Not investment, tax or legal advice.</span>
          </p>
          <p>Math runs locally in TypeScript. AI explains and cites; it never calculates your money.</p>
        </div>
      </footer>

      <Drawer open={scoreOpen} onClose={() => setScoreOpen(false)} title={t(language, 'wealthScore')} subtitle="Deterministic teaching score · version wealth-v1">
        <div className="space-y-5">
          <div className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-card">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full p-2" style={scoreRingStyle(score.score)}>
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-bold leading-none text-ink">{score.score}</span>
                <span className="text-[10px] uppercase tracking-wide text-ink/45">/ 100</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-ink/45">Current band</div>
              <div className="text-xl font-bold text-ink">{score.band}</div>
              <p className="mt-1 text-sm leading-relaxed text-ink/65">
                Weighted average of five pillars, computed from your local profile and completed sims.
              </p>
            </div>
          </div>

          <section className="rounded-2xl bg-white p-5 shadow-card">
            <h3 className="font-bold text-ink">The five pillars</h3>
            <div className="mt-4"><WealthPillars score={score} /></div>
          </section>

          <section className="rounded-xl border border-mint/30 bg-mint/10 p-4 text-sm leading-relaxed text-ink/80">
            <span className="font-semibold text-ink">Biggest opportunity: {PILLAR_META[weakest].label}.</span>{' '}
            {PILLAR_META[weakest].helper}. Try the Time Travel or Crash sim to see how changing one assumption moves things.
          </section>

          <section className="rounded-xl border border-ink/10 bg-white/70 p-4 text-xs leading-relaxed text-ink/60">
            <p className="font-semibold text-ink">How it is calculated</p>
            <p className="mt-1.5">
              Liquidity 25% · Protection 20% · Diversification 20% · Debt health 20% · Consistency 15%. Each pillar is scored
              0–100 with simple rules in <code className="rounded bg-sand px-1 py-0.5">src/engine/wealthScore.ts</code>. This is a
              learning tool, not a credit score, risk profile or recommendation.
            </p>
          </section>
        </div>
      </Drawer>

      <PrivacyInspectorDrawer
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        state={state}
        score={score}
        mentorDraft={mentorDraft}
        lastOutbound={lastOutbound}
        onClearLog={() => { setLastOutbound(null); setState((s) => ({ ...s, outboundLog: [] })); }}
      />

      <CalendarNudgesDrawer
        open={nudgesOpen}
        onClose={() => setNudgesOpen(false)}
        state={state}
        setState={setState}
        onOpen={openFromNudge}
        onToast={setNudgeToast}
      />
    </div>
  );
}
