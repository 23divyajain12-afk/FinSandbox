import type { Language } from '@shared/types';

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
};

function getRecognitionCtor(): (new () => RecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => RecognitionLike) | undefined;
  return ctor ?? null;
}

export function canUseSpeechRecognition(): boolean {
  return getRecognitionCtor() !== null;
}

export function canUseSpeechSynthesis(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export interface VoiceSession {
  stop: () => void;
}

export function startListening(
  language: Language,
  handlers: {
    onInterim?: (text: string) => void;
    onFinal: (text: string) => void;
    onError: (message: string) => void;
    onEnd?: () => void;
  },
): VoiceSession | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    handlers.onError('Voice input is not supported in this browser. Please type your question instead.');
    return null;
  }
  const recognition = new Ctor();
  recognition.lang = language;
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event: any) => {
    let interim = '';
    let final = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const text = result[0]?.transcript ?? '';
      if (result.isFinal) final += text;
      else interim += text;
    }
    if (interim) handlers.onInterim?.(interim);
    if (final.trim()) handlers.onFinal(final.trim());
  };
  recognition.onerror = (event: any) => {
    const code = event?.error ?? 'unknown';
    const messages: Record<string, string> = {
      'not-allowed': 'Microphone permission was denied. You can still type your question.',
      'service-not-allowed': 'Speech recognition is blocked by this browser. Please type instead.',
      'no-speech': 'No speech was heard. Tap the mic and try again, or type your question.',
      network: 'Speech recognition needs a network connection from your browser. You can still type.',
      aborted: 'Listening stopped.',
    };
    handlers.onError(messages[code] ?? 'Voice input failed. Please type your question instead.');
  };
  recognition.onend = () => handlers.onEnd?.();

  try {
    recognition.start();
  } catch {
    handlers.onError('Could not start voice input. Please type your question instead.');
    return null;
  }
  return { stop: () => recognition.stop() };
}

export function speak(text: string, language: Language): void {
  if (!canUseSpeechSynthesis()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (canUseSpeechSynthesis()) window.speechSynthesis.cancel();
}
