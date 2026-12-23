import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { Language, LocalAppState, MentorResponse, WealthScoreResult } from '@shared/types';
import { ApiError, requestMentor } from '@/ai/apiClient';
import { buildMentorScrub, type OutboundPreview } from '@/ai/buildRequests';
import { LANGUAGE_OPTIONS } from '@/lib/i18n';
import { canUseSpeechRecognition, canUseSpeechSynthesis, speak, startListening, stopSpeaking, type VoiceSession } from '@/lib/speech';
import { PageHero } from '@/components/ui/PageHero';

type AppMode = 'home' | 'time-travel' | 'micro-sims' | 'crash' | 'mentor' | 'schemes' | 'leaderboard';

const SUGGESTIONS = [
  'Why does inflation matter for my savings?',
  'I panic when markets fall. What can I do?',
  'How do I start an emergency fund?',
  'What should I check before taking an EMI?',
];

const MODE_MAP: Record<string, AppMode> = {
  'time-travel': 'time-travel',
  crash: 'crash',
  'micro-sim': 'micro-sims',
  schemes: 'schemes',
};

interface MentorScreenProps {
  state: LocalAppState;
  setState: Dispatch<SetStateAction<LocalAppState>>;
  score: WealthScoreResult;
  draft: string;
  setDraft: (value: string) => void;
  onOutbound: (preview: OutboundPreview) => void;
  onOpenPrivacy: () => void;
  onNavigate: (mode: AppMode) => void;
}

export function MentorScreen({ state, setState, score, draft, setDraft, onOutbound, onOpenPrivacy, onNavigate }: MentorScreenProps) {
  const language = state.settings.language;
  const [response, setResponse] = useState<MentorResponse | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [textFallback, setTextFallback] = useState(false);
  const sessionRef = useRef<VoiceSession | null>(null);
  const speechSupported = useMemo(() => canUseSpeechRecognition(), []);
  const synthesisSupported = useMemo(() => canUseSpeechSynthesis(), []);

  useEffect(() => () => sessionRef.current?.stop(), []);

  const preview = useMemo(
    () => buildMentorScrub(state.profile, language, draft || 'Example: How should I think about my emergency fund?', score),
    [state.profile, language, draft, score],
  );
  const redactionCount = Object.values(preview.report.redactions).reduce((a, b) => a + (b ?? 0), 0);

  const setLanguage = (next: Language) => {
    sessionRef.current?.stop();
    setListening(false);
    setInterim('');
    setVoiceError('');
    stopSpeaking();
    setState((s) => ({ ...s, settings: { ...s.settings, language: next } }));
  };

  const toggleMic = () => {
    setVoiceError('');
    if (listening) {
      sessionRef.current?.stop();
      sessionRef.current = null;
      setListening(false);
      setInterim('');
      return;
    }
    stopSpeaking();
    const session = startListening(language, {
      onInterim: setInterim,
      onFinal: (text) => {
        setDraft(text);
        setInterim('');
        setListening(false);
        sessionRef.current = null;
      },
      onError: (message) => {
        setVoiceError(message);
        setListening(false);
        setInterim('');
        sessionRef.current = null;
      },
      onEnd: () => {
        setListening(false);
        sessionRef.current = null;
      },
    });
    if (session) {
      sessionRef.current = session;
      setListening(true);
    }
  };

  const send = async () => {
    const q = draft.trim();
    if (!q) {
      setError('Type or say a question first.');
      return;
    }
    setError('');
    setVoiceError('');
    stopSpeaking();
    const scrub = buildMentorScrub(state.profile, language, q, score);
    onOutbound({
      label: 'POST /api/mentor',
      payload: scrub.value,
      report: scrub.report,
      at: new Date().toISOString(),
      mode: 'sent',
    });
    setSending(true);
    setResponse(null);
    try {
      const res = await requestMentor(scrub.value);
      setResponse(res);
      if (state.settings.voiceOutput && synthesisSupported) speak(res.answer, language);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the mentor. Your simulators still work offline.');
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceOutput = () => {
    setState((s) => ({ ...s, settings: { ...s.settings, voiceOutput: !s.settings.voiceOutput } }));
  };

  return (
    <div className="space-y-5">
      <PageHero
        eyebrow="Vernacular Voice Mentor"
        title="Ask in your language. Get a plain answer."
        description="The mentor explains concepts and points you to a simulator. It never does the money math — that stays in the deterministic engine. Your question is scrubbed before it leaves your device."
        right={
          <div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3.5 text-left backdrop-blur-md lg:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">Active Language</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white">
              {language === 'en-IN' ? 'English' : language === 'hi-IN' ? 'हिन्दी' : language === 'mr-IN' ? 'मराठी' : 'தமிழ்'}
            </p>
            <p className="mt-0.5 text-xs font-medium text-white/65">
              {redactionCount > 0 ? `${redactionCount} PII detail(s) scrubbed` : 'Privacy scrubber ready'}
            </p>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-card" aria-label="Ask the mentor">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
              <span>Language</span>
              {LANGUAGE_OPTIONS.map((opt) => (
                <button key={opt.code} type="button" onClick={() => setLanguage(opt.code)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${language === opt.code ? 'bg-ink text-white' : 'border border-ink/15 bg-white text-ink'}`}>{opt.code === 'en-IN' ? 'EN' : opt.code === 'hi-IN' ? 'हिन्दी' : opt.code === 'mr-IN' ? 'मराठी' : 'தமிழ்'}</button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-ink/65">
              <input
                type="checkbox"
                checked={state.settings.voiceOutput}
                onChange={toggleVoiceOutput}
                disabled={!synthesisSupported}
                className="h-4 w-4 accent-mint"
              />
              Read answers aloud {!synthesisSupported && '(not supported here)'}
            </label>
          </div>

          <button type="button" onClick={() => setTextFallback((v) => !v)} className="mt-4 rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink">{textFallback ? 'Hide text fallback' : 'Use text fallback'}</button>
          {(textFallback || !speechSupported) && <label className="mt-3 block">
            <span className="text-sm font-medium text-ink">Your question</span>
            <textarea
              value={listening && interim ? `${draft}${draft ? ' ' : ''}${interim}` : draft}
              onChange={(e) => setDraft(e.target.value.slice(0, 500))}
              rows={4}
              maxLength={500}
              placeholder="e.g. Why does inflation matter for my savings?"
              className="mt-1.5 w-full resize-y rounded-xl border border-ink/15 bg-sand/50 px-3.5 py-3 text-[15px] leading-relaxed outline-none focus:border-mint focus:bg-white focus:ring-2 focus:ring-mint/25"
            />
          </label>}
          <div className="mt-1 flex items-center justify-between text-xs text-ink/50">
            <span>{listening ? 'Listening… speak now.' : speechSupported ? 'Voice or text — your choice.' : 'Voice input is not supported in this browser. Type instead.'}</span>
            <span>{draft.length}/500</span>
          </div>

          {redactionCount > 0 && (
            <p className="mt-3 rounded-xl border border-mint/30 bg-mint/10 px-3.5 py-2.5 text-xs leading-relaxed text-ink">
              We detected {redactionCount} personal detail{redactionCount > 1 ? 's' : ''} (like a phone number, email, PAN or
              account number) in your draft. They will be replaced with [REDACTED] before sending.
            </p>
          )}
          {voiceError && <p className="mt-3 text-sm text-signal" role="alert">{voiceError}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleMic}
              disabled={!speechSupported && !listening}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                listening ? 'bg-signal text-white hover:bg-signal/90' : 'border border-ink/15 bg-white text-ink hover:bg-sand'
              }`}
            >
              <span aria-hidden="true">{listening ? '■' : '🎙'}</span>
              {listening ? 'Stop listening' : 'Speak question'}
            </button>
            <button
              type="button"
              onClick={send}
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-xl bg-mint px-5 py-2.5 text-sm font-bold text-white transition hover:bg-mint/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sending ? 'Thinking…' : 'Ask mentor'}
            </button>
          </div>

          <div className="mt-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-ink/45">Try asking</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDraft(s)}
                  className="rounded-full border border-ink/10 bg-sand px-3 py-1.5 text-left text-xs text-ink/75 transition hover:border-mint hover:text-ink"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-ink/10 bg-sand/70 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink/50">Outbound preview (scrubbed)</span>
              <button type="button" onClick={onOpenPrivacy} className="text-xs font-semibold text-mint underline-offset-2 hover:underline">
                Open Privacy Inspector
              </button>
            </div>
            <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ink p-3 text-[11px] leading-relaxed text-emerald-100">
{JSON.stringify(preview.value, null, 2)}
            </pre>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-card" aria-label="Mentor response" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-ink">Mentor</h2>
            {response && (
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                response.meta.provider === 'gemini' ? 'bg-mint/15 text-mint' : 'bg-amber-100 text-amber-800'
              }`}>
                {response.meta.provider === 'gemini' ? 'Gemini' : 'Offline coach'}
              </span>
            )}
          </div>

          {sending && (
            <div className="mt-4 space-y-2" aria-label="Loading">
              <div className="h-4 w-11/12 animate-pulse rounded bg-ink/10" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-ink/10" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-ink/10" />
            </div>
          )}

          {!sending && !response && !error && (
            <div className="mt-4 rounded-xl border border-dashed border-ink/20 px-4 py-8 text-center">
              <p className="text-sm text-ink/60">Ask a question and the mentor’s answer will appear here.</p>
              <p className="mt-1 text-xs text-ink/45">You can also tap a suggestion to fill the question box.</p>
            </div>
          )}

          {error && !sending && (
            <div className="mt-4 rounded-xl border border-signal/30 bg-signal/10 px-4 py-3 text-sm text-ink" role="alert">
              {error}
            </div>
          )}

          {response && !sending && (
            <div className="mt-4">
              {response.meta.provider === 'offline' && (
                <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                  Gemini is not available right now, so this is the built-in offline coach message. No question was sent to an AI model.
                </p>
              )}
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/90">{response.answer}</p>
              {response.keyPoints.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {response.keyPoints.map((point) => (
                    <li key={point} className="flex gap-2 text-sm leading-relaxed text-ink/80">
                      <span aria-hidden="true" className="mt-0.5 text-mint">✓</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
              {response.followUp && (
                <p className="mt-4 rounded-xl bg-sand px-3.5 py-2.5 text-sm text-ink/75">
                  <span className="font-semibold text-ink">Next question: </span>{response.followUp}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {response.action && (
                  <button
                    type="button"
                    onClick={() => onNavigate(MODE_MAP[response.action!.mode] ?? 'home')}
                    className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/85"
                  >
                    {response.action.label}
                  </button>
                )}
                {synthesisSupported && (
                  <>
                    <button
                      type="button"
                      onClick={() => speak(`${response.answer} ${response.keyPoints.join('. ')}`, language)}
                      className="rounded-xl border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-sand"
                    >
                      🔊 Play reply
                    </button>
                    <button
                      type="button"
                      onClick={stopSpeaking}
                      className="rounded-xl border border-signal/30 bg-signal/10 px-4 py-2 text-sm font-semibold text-ink transition hover:bg-signal/20"
                    >
                      ■ Stop
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          <p className="mt-5 text-xs leading-relaxed text-ink/50">
            General financial education only, not personalised investment or tax advice. Voice input uses your browser’s
            speech service; audio is not sent to our server. Prefer typing? The text box always works.
          </p>
        </section>
      </div>
    </div>
  );
}
