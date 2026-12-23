import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import type { ChallengeId, LeaderboardListResponse, LocalAppState } from '@shared/types';
import { ApiError, getLeaderboard } from '@/ai/apiClient';
import { PageHero } from '@/components/ui/PageHero';

const CHALLENGES: { id: ChallengeId; label: string; icon: string }[] = [
  { id: 'crash-panic-v1', label: 'Crash Panic-Test', icon: '📉' },
  { id: 'upi-scam-v1', label: 'UPI Scam', icon: '📲' },
  { id: 'fine-print-v1', label: 'Fine-Print X-Ray', icon: '🔎' },
];

interface LeaderboardScreenProps {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
}

export function LeaderboardScreen({ state, setState }: LeaderboardScreenProps) {
  const [challenge, setChallenge] = useState<ChallengeId>('crash-panic-v1');
  const [data, setData] = useState<LeaderboardListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (id: ChallengeId) => {
    setLoading(true);
    setError('');
    try {
      const res = await getLeaderboard(id, 20);
      setData(res);
    } catch (err) {
      setData(null);
      setError(err instanceof ApiError ? err.message : 'Could not load the leaderboard. Is the API server running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(challenge);
  }, [challenge, load]);

  return (
    <div className="space-y-5">
      <PageHero
        eyebrow="Anonymous Leaderboard"
        title="Compare your sim scores"
        description="Only a nickname, the challenge ID, and the score are stored. No accounts, no email, no phone. Treat this as a friendly demo board."
        right={
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-left backdrop-blur-md lg:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">Your Handle</p>
            <p className="mt-1 font-display text-xl font-extrabold text-white">
              {state.anonHandle || 'Not set'}
            </p>
            <p className="mt-0.5 text-xs font-medium text-white/65">
              {data ? `${data.total} score${data.total === 1 ? '' : 's'} on board` : 'Top 20 shown'}
            </p>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Challenge">
        {CHALLENGES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={challenge === c.id}
            onClick={() => setChallenge(c.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              challenge === c.id ? 'bg-ink text-white' : 'bg-white text-ink shadow-card hover:bg-white/80'
            }`}
          >
            <span className="mr-1.5" aria-hidden="true">{c.icon}</span>
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <section className="overflow-hidden rounded-2xl bg-white shadow-card" aria-live="polite">
          <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-4">
            <div>
              <h2 className="font-bold text-ink">{CHALLENGES.find((c) => c.id === challenge)?.label}</h2>
              <p className="text-xs text-ink/55">{data ? `${data.total} score${data.total === 1 ? '' : 's'} submitted` : 'Top 20'}</p>
            </div>
            <button
              type="button"
              onClick={() => void load(challenge)}
              disabled={loading}
              className="rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-sand disabled:opacity-50"
            >
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          {loading && (
            <div className="space-y-3 p-5" aria-label="Loading leaderboard">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="h-8 w-8 animate-pulse rounded-full bg-ink/10" />
                  <div className="h-4 flex-1 animate-pulse rounded bg-ink/10" />
                  <div className="h-4 w-12 animate-pulse rounded bg-ink/10" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="p-5">
              <p className="rounded-xl border border-signal/30 bg-signal/10 px-4 py-3 text-sm text-ink" role="alert">{error}</p>
            </div>
          )}

          {!loading && !error && data && data.entries.length === 0 && (
            <div className="px-5 py-10 text-center">
              <div className="text-3xl" aria-hidden="true">🏁</div>
              <h3 className="mt-2 font-bold text-ink">No scores yet</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink/60">
                Finish a 60-second sim and submit your score to be the first on this board.
              </p>
            </div>
          )}

          {!loading && !error && data && data.entries.length > 0 && (
            <ol className="divide-y divide-ink/10">
              {data.entries.map((entry) => {
                const isYou = !!state.anonHandle && entry.anon_handle === state.anonHandle;
                return (
                  <li key={`${entry.anon_handle}-${entry.rank}-${entry.sim_score}`} className={`flex items-center gap-4 px-5 py-3.5 ${isYou ? 'bg-mint/10' : ''}`}>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      entry.rank === 1 ? 'bg-amber-400 text-ink' : entry.rank === 2 ? 'bg-ink/15 text-ink' : entry.rank === 3 ? 'bg-signal/20 text-ink' : 'bg-sand text-ink/60'
                    }`}>
                      {entry.rank}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium text-ink">
                      {entry.anon_handle}
                      {isYou && <span className="ml-2 rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">You</span>}
                    </span>
                    <span className="text-base font-bold tabular-nums text-mint">{entry.sim_score}<span className="text-xs font-normal text-ink/45">/100</span></span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-card">
            <label className="block text-sm">
              <span className="font-medium text-ink">Your anonymous handle</span>
              <input
                value={state.anonHandle ?? ''}
                onChange={(e) => setState((s) => ({ ...s, anonHandle: e.target.value.slice(0, 20) }))}
                maxLength={20}
                placeholder="e.g. MintFox_42"
                className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/25"
              />
            </label>
            <button type="button" onClick={() => { const names=['CalmTiger','MintFox','SteadyPanda','QuietLotus','BrightOwl']; const name=names[Math.floor(Math.random()*names.length)]; setState((s)=>({...s, anonHandle:`${name}_${Math.floor(100+Math.random()*900)}`})); }} className="mt-2 w-full rounded-lg border border-mint/40 bg-mint/10 px-3 py-2 text-xs font-bold text-mint">Reroll Handle</button>
            <p className="mt-2 text-xs leading-relaxed text-ink/55">
              3–20 characters, starts with a letter. Saved on this device and reused when you submit a sim score. Do not use
              your real name, phone number or email.
            </p>
          </div>

          <div className="rounded-2xl border border-ink/10 bg-white/70 p-4 text-xs leading-relaxed text-ink/60">
            <p className="font-semibold text-ink">How ranking works</p>
            <ul className="mt-1.5 space-y-1">
              <li>• Higher score ranks first.</li>
              <li>• Ties go to the earlier submission.</li>
              <li>• Only the latest 20 scores are shown.</li>
              <li>• Nothing here is financial advice or a real competition.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
