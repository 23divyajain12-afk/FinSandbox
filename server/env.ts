import 'dotenv/config';

function num(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const env = {
  PORT: num('PORT', 8787),
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  AI_PROVIDER: (process.env.AI_PROVIDER || 'gemini') as 'gemini' | 'offline',
  LEADERBOARD_STORE_PATH: process.env.LEADERBOARD_STORE_PATH || '',
};
