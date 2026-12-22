import type { ChallengeId, LeaderboardEntry, LeaderboardListResponse, LeaderboardSubmitResponse, RankedLeaderboardEntry } from '../../shared/types.js';
import { getDb } from '../db/connection.js';

type StoredEntry = LeaderboardEntry & { createdAt: string };

function rank(entries: StoredEntry[], challengeId: ChallengeId): RankedLeaderboardEntry[] {
  return entries
    .filter((e) => e.challenge_id === challengeId)
    .sort((a, b) => b.sim_score - a.sim_score || a.createdAt.localeCompare(b.createdAt))
    .map((e, i) => ({ anon_handle: e.anon_handle, challenge_id: e.challenge_id, sim_score: e.sim_score, rank: i + 1 }));
}

export function listLeaderboard(challengeId: ChallengeId, limit: number): LeaderboardListResponse {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT anon_handle, challenge_id, sim_score, created_at AS createdAt
       FROM leaderboard_entries
       WHERE challenge_id = ?
       ORDER BY sim_score DESC, created_at ASC
       LIMIT ?`
    )
    .all(challengeId, limit) as StoredEntry[];

  const ranked = rank(rows, challengeId);
  const totalRow = db
    .prepare(`SELECT COUNT(*) AS total FROM leaderboard_entries WHERE challenge_id = ?`)
    .get(challengeId) as { total: number };

  return { challenge_id: challengeId, entries: ranked.slice(0, limit), total: totalRow.total };
}

export function submitScore(entry: LeaderboardEntry): LeaderboardSubmitResponse {
  const db = getDb();
  const createdAt = new Date().toISOString();

  const insert = db.prepare(
    `INSERT INTO leaderboard_entries (anon_handle, challenge_id, sim_score, created_at)
     VALUES (?, ?, ?, ?)`
  );
  const result = insert.run(entry.anon_handle, entry.challenge_id, entry.sim_score, createdAt);
  const insertedId = result.lastInsertRowid as number;

  // Rank = number of entries for this challenge that sort ahead of the inserted one, + 1.
  // Ahead = higher score, or same score but earlier submission (created_at).
  const rankRow = db
    .prepare(
      `SELECT COUNT(*) + 1 AS rank FROM leaderboard_entries
       WHERE challenge_id = ? AND id != ?
         AND (sim_score > ? OR (sim_score = ? AND created_at < ?))`
    )
    .get(entry.challenge_id, insertedId, entry.sim_score, entry.sim_score, createdAt) as { rank: number };

  const stored: StoredEntry = { ...entry, createdAt };
  return { entry: stored, rank: rankRow.rank };
}

export function listAllLeaderboard(): StoredEntry[] {
  const db = getDb();
  return db
    .prepare(`SELECT anon_handle, challenge_id, sim_score, created_at AS createdAt FROM leaderboard_entries ORDER BY created_at DESC`)
    .all() as StoredEntry[];
}

export function clearLeaderboard(): void {
  const db = getDb();
  const deleteAll = db.prepare(`DELETE FROM leaderboard_entries`);
  deleteAll.run();
}
