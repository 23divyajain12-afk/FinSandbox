export type AppMode =
  | 'home'
  | 'time-travel'
  | 'micro-sims'
  | 'crash'
  | 'mentor'
  | 'schemes'
  | 'leaderboard';

export interface ModeMeta {
  id: AppMode;
  labelKey: string;
  icon: string;
  blurb: string;
}

export const MODES: ModeMeta[] = [
  { id: 'home', labelKey: 'nav_home', icon: '🏠', blurb: 'Your dashboard' },
  { id: 'time-travel', labelKey: 'nav_timeTravel', icon: '⏳', blurb: 'Project SIP, inflation and real value; save snapshots and rewind.' },
  { id: 'micro-sims', labelKey: 'nav_microSims', icon: '⚡', blurb: 'UPI Scam and Fine-Print X-Ray: one 60-second decision a day.' },
  { id: 'crash', labelKey: 'nav_crash', icon: '📉', blurb: 'Face a market fall in 60 seconds and see if you panic-sell.' },
  { id: 'mentor', labelKey: 'nav_mentor', icon: '🎙️', blurb: 'Ask a money question in English, Hindi, Marathi or Tamil.' },
  { id: 'schemes', labelKey: 'nav_schemes', icon: '🏛️', blurb: 'Search government schemes and tax topics with sources.' },
  { id: 'leaderboard', labelKey: 'nav_leaderboard', icon: '🏆', blurb: 'Compare anonymous sim scores. No accounts, no PII.' },
];

export const MODE_META: Record<AppMode, ModeMeta> = Object.fromEntries(
  MODES.map((m) => [m.id, m]),
) as Record<AppMode, ModeMeta>;
