import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ChallengeId, LeaderboardEntry, LeaderboardListResponse, LeaderboardSubmitResponse, RankedLeaderboardEntry } from '../../shared/types.js';
import { env } from '../env.js';

type StoredEntry = LeaderboardEntry & { createdAt: string };
type StoreShape = { entries: StoredEntry[] };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = env.LEADERBOARD_STORE_PATH || path.resolve(__dirname, '../data/leaderboard.json');

let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureStore(): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    const initial: StoreShape = { entries: [] };
    await fs.writeFile(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  }
}

async function readStore(): Promise<StoreShape> {
  await ensureStore();
  const raw = await fs.readFile(STORE_PATH, 'utf8');
  try {
    const parsed = JSON.parse(raw) as StoreShape;
    if (!parsed || !Array.isArray(parsed.entries)) return { entries: [] };
    return parsed;
  } catch {
    return { entries: [] };
  }
}

async function writeStore(store: StoreShape): Promise<void> {
  await ensureStore();
  const tmp = `${STORE_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), 'utf8');
  await fs.rename(tmp, STORE_PATH);
}

function rank(entries: StoredEntry[], challengeId: ChallengeId): RankedLeaderboardEntry[] {
  return entries
    .filter((e) => e.challenge_id === challengeId)
    .sort((a, b) => b.sim_score - a.sim_score || a.createdAt.localeCompare(b.createdAt))
    .map((e, i) => ({ anon_handle: e.anon_handle, challenge_id: e.challenge_id, sim_score: e.sim_score, rank: i + 1 }));
}

export async function listLeaderboard(challengeId: ChallengeId, limit: number): Promise<LeaderboardListResponse> {
  const store = await readStore();
  const ranked = rank(store.entries, challengeId);
  return { challenge_id: challengeId, entries: ranked.slice(0, limit), total: ranked.length };
}

export async function submitScore(entry: LeaderboardEntry): Promise<LeaderboardSubmitResponse> {
  const result = writeQueue.then(async () => {
    const store = await readStore();
    const stored: StoredEntry = { ...entry, createdAt: new Date().toISOString() };
    store.entries.push(stored);
    // keep file bounded
    if (store.entries.length > 2000) store.entries = store.entries.slice(-2000);
    await writeStore(store);
    // Rank by score desc, then earlier submission first. Track the inserted
    // entry by object identity so duplicate handles/scores still rank correctly.
    const ranked = store.entries
      .map((e, index) => ({ e, index }))
      .filter(({ e }) => e.challenge_id === entry.challenge_id)
      .sort((a, b) => b.e.sim_score - a.e.sim_score || a.e.createdAt.localeCompare(b.e.createdAt) || a.index - b.index);
    const position = ranked.findIndex(({ e }) => e === stored);
    return { entry, rank: position >= 0 ? position + 1 : ranked.length + 1 };
  });
  // keep queue alive even on failure
  writeQueue = result.then(() => undefined, () => undefined);
  return result;
}
