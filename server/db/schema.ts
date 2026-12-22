export const SCHEMA = `
-- Schema version tracking for migrations.
CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Leaderboard entries (replaces the legacy leaderboard.json file).
-- Pseudonymous, no PII. Ranked by score desc then submission time asc.
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  anon_handle  TEXT NOT NULL,
  challenge_id TEXT NOT NULL CHECK (challenge_id IN ('crash-panic-v1', 'upi-scam-v1', 'fine-print-v1')),
  sim_score    INTEGER NOT NULL CHECK (sim_score >= 0 AND sim_score <= 100),
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_challenge_score
  ON leaderboard_entries (challenge_id, sim_score DESC, created_at ASC);

-- Bounded size: keep only the most recent 2000 entries across all challenges.
CREATE TRIGGER IF NOT EXISTS trg_leaderboard_bound_size
AFTER INSERT ON leaderboard_entries
BEGIN
  DELETE FROM leaderboard_entries
  WHERE id NOT IN (
    SELECT id FROM leaderboard_entries
    ORDER BY created_at DESC, id DESC
    LIMIT 2000
  );
END;

INSERT OR IGNORE INTO app_meta (key, value) VALUES ('schema_version', '1');
`;
