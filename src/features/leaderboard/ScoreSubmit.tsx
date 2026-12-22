import { useState, type Dispatch, type SetStateAction } from 'react';
import type { ChallengeId, LocalAppState } from '@shared/types';
import { ApiError, submitLeaderboardScore } from '@/ai/apiClient';
import type { OutboundPreview } from '@/ai/buildRequests';

interface ScoreSubmitProps {
  challengeId: ChallengeId;
  score: number;
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
  onOutbound: (preview: OutboundPreview) => void;
}

export function ScoreSubmit({ challengeId, score, state, setState, onOutbound }: ScoreSubmitProps) {
  const [handle, setHandle] = useState(state.anonHandle ?? '');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [rank, setRank] = useState<number | null>(null);

  const handleChange = (value: string) => {
    setHandle(value);
    setState((s) => ({ ...s, anonHandle: value }));
  };

  const submit = async () => {
    const clean = handle.trim();
    if (!/^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(clean)) {
      setStatus('error');
      setMessage('Pick a nickname: 3–20 characters, letters/numbers/underscore, starts with a letter. Do not use your real name or phone number.');
      return;
    }
    const entry = { anon_handle: clean, challenge_id: challengeId, sim_score: Math.round(score) };
    onOutbound({
      label: 'POST /api/leaderboard',
      payload: entry,
      at: new Date().toISOString(),
      mode: 'sent',
    });
    setStatus('sending');
    setMessage('');
    try {
      const res = await submitLeaderboardScore(entry);
      setRank(res.rank);
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiError ? err.message : 'Could not reach the leaderboard. Your score is saved on this device.');
    }
  };

  return (
    <div className="rounded-2xl border border-ink/10 bg-sand/70 p-4">
      <p className="text-sm font-semibold text-ink">Submit to the anonymous leaderboard</p>
      <p className="mt-1 text-xs leading-relaxed text-ink/60">
        Only a nickname, this challenge ID and your score leave your device. Never use your real name.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={handle}
          onChange={(e) => handleChange(e.target.value)}
          maxLength={20}
          placeholder="e.g. MintFox_42"
          aria-label="Anonymous handle"
          className="min-w-0 flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-mint focus:ring-2 focus:ring-mint/30"
        />
        <button
          type="button"
          onClick={() => { const names=['CalmTiger','MintFox','SteadyPanda','QuietLotus','BrightOwl']; const clean=`${names[Math.floor(Math.random()*names.length)]}_${Math.floor(100+Math.random()*900)}`; handleChange(clean); }}
          className="rounded-xl border border-mint/40 bg-mint/10 px-4 py-2 text-sm font-bold text-mint"
        >Reroll</button>
        <button
          type="button"
          onClick={submit}
          disabled={status === 'sending' || status === 'done'}
          className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status === 'sending' ? 'Submitting…' : status === 'done' ? 'Submitted' : 'Submit score'}
        </button>
      </div>
      {status === 'done' && (
        <p className="mt-2 text-sm font-medium text-mint">
          You are rank #{rank} on {challengeId}. Nice.
        </p>
      )}
      {status === 'error' && <p className="mt-2 text-sm text-signal">{message}</p>}
    </div>
  );
}
