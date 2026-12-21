import type { Language, LocalAppState, PillarId, WealthScoreResult } from '@shared/types';
import type { AppMode } from '@/lib/modes';
import { MODES } from '@/lib/modes';
import { formatINR } from '@/lib/formatINR';

interface StitchHomeScreenProps {
  score: WealthScoreResult;
  state: LocalAppState;
  language: Language;
  onNavigate: (mode: AppMode) => void;
  onOpenNudges: () => void;
  onOpenPrivacy: () => void;
  onOpenScore: () => void;
}

const MODE_CARDS: Array<{
  id: AppMode;
  label: string;
  blurb: string;
  icon: string;
  accent: 'mint' | 'signal';
}> = [
  {
    id: 'time-travel',
    label: 'Time Travel',
    blurb: 'Project SIP, inflation and real value over 5–20 years.',
    icon: '⏳',
    accent: 'mint',
  },
  {
    id: 'micro-sims',
    label: 'Daily 60s Micro-Sims',
    blurb: 'UPI Scam and Fine-Print X-Ray: one 60-second decision a day.',
    icon: '⚡',
    accent: 'mint',
  },
  {
    id: 'crash',
    label: '60s Market Crash Panic-Test',
    blurb: 'Face a market fall and see if you panic-sell.',
    icon: '📉',
    accent: 'signal',
  },
  {
    id: 'mentor',
    label: 'Vernacular Voice Mentor',
    blurb: 'Plain-language answers in English, Hindi, Marathi or Tamil.',
    icon: '🎙️',
    accent: 'mint',
  },
  {
    id: 'schemes',
    label: 'Gov Scheme & Tax Hunter',
    blurb: 'Search government schemes and tax topics with sources.',
    icon: '🏛️',
    accent: 'mint',
  },
  {
    id: 'leaderboard',
    label: 'Anonymous Leaderboard',
    blurb: 'Compare anonymous sim scores. No accounts, no PII.',
    icon: '🏆',
    accent: 'signal',
  },
];

const NAV_IDS: AppMode[] = ['home', 'time-travel', 'micro-sims', 'mentor', 'schemes'];

export function StitchHomeScreen({
  score,
  state,
  language,
  onNavigate,
  onOpenNudges,
  onOpenPrivacy,
  onOpenScore,
}: StitchHomeScreenProps) {
  const pendingNudges = Object.values(state.nudgesDone).filter(Boolean).length;
  const totalNudges = Object.keys(state.nudgesDone).length;
  const sortedPillars = [...Object.keys(score.pillars)].sort(
    (a, b) =>
      score.pillars[a as PillarId].score - score.pillars[b as PillarId].score,
  );
  const weakest = sortedPillars[0]!;
  const surplus = state.profile.monthlyIncomePaise - state.profile.monthlyExpensesPaise;

  return (
    <div className="min-h-[max(884px,100dvh)] bg-sand text-ink antialiased">
      {/* TopAppBar */}
      <header className="sticky top-0 z-50 flex justify-between items-center w-full px-4 py-2 bg-sand border-b border-ink/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-mint text-white shrink-0">
            <span aria-hidden="true" className="text-lg">
              ₹
            </span>
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-2xl tracking-tight text-ink truncate">
              Finance Sandbox
            </h1>
            <p className="text-[12px] font-bold tracking-wider text-ink/45 truncate uppercase">
              Calm ₹ money practice
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Calendar Nudges"
            onClick={onOpenNudges}
            className={`relative flex items-center justify-center w-10 h-10 rounded-full hover:bg-sand text-ink transition-all duration-200 active:scale-95 ${
              pendingNudges > 0 ? '' : ''
            }`}
          >
            <span aria-hidden="true">🔔</span>
            {pendingNudges > 0 && (
              <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-signal text-white text-[10px] font-bold leading-none">
                {pendingNudges}
              </span>
            )}
          </button>
          <button
            type="button"
            aria-label="Privacy Inspector"
            onClick={onOpenPrivacy}
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-sand text-ink transition-all duration-200 active:scale-95"
          >
            <span aria-hidden="true">🛡️</span>
          </button>
          <div
            className="relative flex items-center justify-center w-10 h-10 rounded-full p-[3px] border-2 border-ink/20"
            title={`WealthScore ${score.score}/100`}
          >
            <div
              className="wealth-ring flex items-center justify-center w-full h-full rounded-full bg-white"
              style={{
                background: `conic-gradient(#2e9b7a 0% ${score.score}%, #e4e2e0 ${score.score}% 100%)`,
              }}
            >
              <span className="text-[10px] font-bold text-ink tracking-normal">
                {score.score}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-4 pb-32 space-y-6">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-xl bg-ink text-white p-6 border border-ink/20">
          <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-mint/25 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 w-40 h-40 rounded-full bg-signal/20 blur-2xl" />
          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-mint/10 text-mint text-[10px] font-bold tracking-wider uppercase">
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-mint"></span>
              Local-first sandbox
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-white">
              Try the money decision before it happens for real
            </h2>
            <p className="text-sm text-white/80 leading-relaxed">
              Interactive ₹ simulations, 60-second drills, and a plain-language mentor — with zero quizzes or
              jargon.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('time-travel')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-mint text-white font-bold text-sm hover:bg-mint/90 transition-all duration-200 active:scale-95"
              >
                <span aria-hidden="true">⏳</span>
                <span>Open Time Travel</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('micro-sims')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/30 text-white font-bold text-sm hover:bg-white/20 transition-all duration-200 active:scale-95"
              >
                <span aria-hidden="true">⚡</span>
                <span>Play today's 60s sim</span>
              </button>
            </div>
          </div>
        </section>

        {/* WealthScore Summary Card */}
        <section className="rounded-xl bg-white border border-ink/10 p-5 space-y-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">WealthScore</p>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-ink">{score.band}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-mint/10 text-mint text-[10px] font-bold">
                  {score.score} / 100
                </span>
              </div>
            </div>
            <div
              className="wealth-ring relative flex items-center justify-center w-20 h-20 rounded-full p-1.5 shrink-0"
              style={{
                background: `conic-gradient(#2e9b7a 0% ${score.score}%, rgba(16,35,27,0.10) ${score.score}% 100%)`,
              }}
            >
              <div className="flex flex-col items-center justify-center w-full h-full rounded-full bg-white">
                <span className="text-2xl font-bold leading-none text-ink tabular-nums">{score.score}</span>
                <span className="text-[10px] font-bold text-ink/45 leading-none mt-0.5">/100</span>
              </div>
            </div>
          </div>
          {/* Weakest-pillar callout */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-signal/10 text-signal">
            <span aria-hidden="true">⚠️</span>
            <span className="font-bold text-sm">Weakest pillar: {weakest}</span>
          </div>
          {/* 4 Mini Horizontal Pillar Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(['liquidity', 'protection', 'diversification', 'debt'] as PillarId[]).map((id) => {
              const p = score.pillars[id];
              const label =
                id === 'liquidity' ? 'Emergency Fund' : id === 'protection' ? 'Protection' : id === 'diversification' ? 'Diversification' : 'Debt Health';
              const barColor = p.score >= 70 ? 'bg-mint' : p.score >= 40 ? 'bg-amber-500' : 'bg-signal';
              return (
                <div key={id} className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-ink">{label}</span>
                    <span className="font-bold text-sm text-ink tabular-nums">{Math.round(p.score)}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-ink/10 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${p.score}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Today's Nudge Card */}
        <section className="rounded-xl bg-white border border-ink/10 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-full bg-ink text-white text-[10px] font-bold tracking-wider uppercase">
              TODAY
            </span>
            <span className="text-[10px] font-bold text-ink/45">
              {pendingNudges} of {totalNudges} completed
            </span>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold text-ink">Review your monthly SIP or emergency buffer</h3>
            <p className="text-sm text-ink/70 leading-relaxed">
              Your ₹{surplus / 100} monthly surplus can top up your emergency fund to 4 months before increasing
              equity SIPs.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNudges}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-ink text-ink font-bold text-sm hover:bg-sand transition-all duration-200 active:scale-95"
          >
            <span aria-hidden="true">🔔</span>
            <span>Open calendar nudges</span>
          </button>
        </section>

        {/* Privacy Summary Card */}
        <section className="rounded-xl bg-mint/5 border border-mint/30 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-mint/20 text-mint shrink-0">
              <span aria-hidden="true">🔒</span>
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-sm text-ink">100% local on your device</h3>
              <p className="text-sm text-ink/70 leading-relaxed">
                All financial math and personal numbers stay on your phone. Nothing is uploaded or sold.
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="inline-flex items-center gap-1.5 text-mint font-bold text-sm hover:underline"
            >
              <span>Open Privacy Inspector</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        {/* Explore the Sandbox Section */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-bold text-ink">Explore the Sandbox</h3>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-mint/10 text-mint text-[10px] font-bold tracking-wider uppercase">
                <span aria-hidden="true" className="text-[16px]">✅</span>
                SIP vs FD • 85
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-mint/10 text-mint text-[10px] font-bold tracking-wider uppercase">
                <span aria-hidden="true" className="text-[16px]">✅</span>
                Term Cover • 90
              </span>
            </div>
          </div>
          {/* 6 Mode Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MODE_CARDS.map((card) => (
              <a
                key={card.id}
                href={`#${card.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(card.id);
                }}
                className="group flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-ink/10 hover:bg-sand transition-all duration-200 active:scale-95"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex items-center justify-center w-10 h-10 rounded-xl ${
                      card.accent === 'mint' ? 'bg-mint/10 text-mint' : 'bg-signal/10 text-signal'
                    } shrink-0`}
                  >
                    <span aria-hidden="true" className="text-xl">
                      {card.icon}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-ink">{card.label}</h4>
                    <p className="text-sm text-ink/65 leading-relaxed">{card.blurb}</p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`text-ink/25 group-hover:text-mint shrink-0 transition-colors ${
                    card.accent === 'mint' ? 'group-hover:text-mint' : 'group-hover:text-signal'
                  }`}
                >
                  →
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Your Starting Numbers Card */}
        <section className="rounded-xl bg-white border border-ink/10 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-ink">Your Starting Numbers</h3>
            <span className="text-[10px] font-bold tracking-wider text-ink/45 uppercase">Local profile</span>
          </div>
          <div className="divide-y divide-ink/10">
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-ink/55">Monthly Income</span>
              <span className="font-bold text-sm text-ink tabular-nums">{formatINR(state.profile.monthlyIncomePaise)}</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-ink/55">Monthly Expenses</span>
              <span className="font-bold text-sm text-ink tabular-nums">{formatINR(state.profile.monthlyExpensesPaise)}</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-ink/55">Emergency Fund</span>
              <span className="font-bold text-sm text-ink tabular-nums">{formatINR(state.profile.emergencyFundPaise)}</span>
            </div>
            <div className="flex items-center justify-between pt-3">
              <span className="font-bold text-sm text-ink">Monthly Surplus</span>
              <span className="font-bold text-sm text-mint tabular-nums">{formatINR(surplus)}</span>
            </div>
          </div>
        </section>

        {/* Footer Disclaimer */}
        <footer className="pt-2 pb-4 text-center">
          <p className="text-sm text-ink/55">
            Educational sandbox only. All math runs locally on-device; AI explains concepts but never calculates your
            money.
          </p>
        </footer>
      </main>

      {/* BottomNavBar */}
      <nav aria-label="Primary" className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 py-2 overflow-x-auto no-scrollbar bg-white border-t border-ink/10">
        {NAV_IDS.map((id) => {
          const active = id === 'home';
          const meta = MODES.find((m) => m.id === id);
          return (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(id as AppMode);
              }}
              className={`flex flex-col items-center justify-center rounded-full px-4 py-2 shrink-0 transition-all duration-200 active:scale-95 ${
                active
                  ? 'bg-mint/10 text-mint'
                  : 'text-ink/45 hover:bg-sand hover:text-ink'
              }`}
            >
              <span aria-hidden="true" className={active ? 'text-lg' : 'text-lg'}>
                {meta?.icon}
              </span>
              <span className="text-[10px] font-bold mt-0.5">{meta?.labelKey ?? id}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
