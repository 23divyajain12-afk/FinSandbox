# Finance Sandbox

Mobile-first Indian (₹) personal finance literacy prototype. Learn by simulation, not quizzes.

## What it is
- Deterministic money math in `src/engine/` (EMI/SIP/inflation/crash/WealthScore).
- Minimal Express API in `server/` for Gemini mentor + grounded scheme lookup + anonymous leaderboard.
- `localStorage` + static JSON fallbacks. No external DB.
- Privacy Inspector shows raw local state vs scrubbed outbound JSON.

## Dev
1. `npm install`
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` (or set `AI_PROVIDER=offline`). Optionally set `DATABASE_PATH` to a custom SQLite file path (defaults to `server/data/finance-sandbox.db`).
3. `npm run dev`
   - Vite: http://localhost:5173
   - API: http://localhost:8787/api/health

## Storage
Leaderboard scores are persisted in a SQLite database (`server/data/finance-sandbox.db` by default) via the `DATABASE_PATH` env var. No external DB server is required — SQLite is a single local file with ACID transactions.

## Scripts
- `npm run dev` — client + server
- `npm run typecheck` — TS checks (web + server)
- `npm test` — engine/privacy/server tests
- `npm run build` — Vite production build

## Safety / privacy
- Gemini key stays server-side (`server/` only).
- The client scrubber allowlists fields and redacts PII patterns; server re-scrubs/validates.
- Leaderboard accepts only `{ anon_handle, challenge_id, sim_score }` and rejects PII-like handles.
- No request bodies/PII are logged.

## Ownership
- OpenCode: scaffold, engine, API, state, wiring, tests.
- Stitch: design system + presentational React UI components (see `PLAN.md`).
