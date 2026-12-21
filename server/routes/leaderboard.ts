import { Router } from 'express';
import { LeaderboardEntrySchema, LeaderboardListQuerySchema } from '../../shared/schemas.js';
import { validateBody } from '../middleware/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { HttpError } from '../middleware/errors.js';
import { listLeaderboard, submitScore } from '../store/leaderboardStore.js';
import { looksLikePii } from '../../shared/privacy/scrub.js';

export const leaderboardRouter = Router();

leaderboardRouter.get('/', rateLimit({ windowMs: 60_000, max: 60, keyPrefix: 'lb-list' }), async (req, res, next) => {
  try {
    const parsed = LeaderboardListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      const fields = [...new Set(parsed.error.issues.map((i) => i.path.join('.') || 'query'))];
      return next(new HttpError(400, 'VALIDATION_ERROR', 'Invalid leaderboard query.', fields));
    }
    const data = await listLeaderboard(parsed.data.challenge_id, parsed.data.limit);
    res.set('Cache-Control', 'no-store');
    return res.json(data);
  } catch (err) {
    return next(err);
  }
});

leaderboardRouter.post(
  '/',
  rateLimit({ windowMs: 60_000, max: 10, keyPrefix: 'lb-submit' }),
  (req, _res, next) => {
    // Reject any extra keys early (strict schema will also reject, but we want clear PII handling).
    const allowed = new Set(['anon_handle', 'challenge_id', 'sim_score']);
    const keys = Object.keys((req.body ?? {}) as Record<string, unknown>);
    const extra = keys.filter((k) => !allowed.has(k));
    if (extra.length > 0) {
      return next(new HttpError(422, 'PII_REJECTED', 'Only anon_handle, challenge_id, and sim_score are allowed.', extra));
    }
    return next();
  },
  validateBody(LeaderboardEntrySchema),
  async (req, res, next) => {
    try {
      const entry = req.body as { anon_handle: string; challenge_id: any; sim_score: number };
      if (looksLikePii(entry.anon_handle)) {
        return next(new HttpError(422, 'PII_REJECTED', 'Handle looks like personal information. Pick a nickname.', ['anon_handle']));
      }
      const result = await submitScore(entry);
      res.set('Cache-Control', 'no-store');
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  },
);
