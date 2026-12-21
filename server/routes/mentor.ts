import { Router } from 'express';
import { MentorRequestSchema } from '../../shared/schemas.js';
import { scrubMentorRequest, looksLikePii } from '../../shared/privacy/scrub.js';
import { validateBody } from '../middleware/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { getProvider } from '../ai/provider.js';
import { OfflineProvider } from '../ai/offlineProvider.js';
import { HttpError } from '../middleware/errors.js';

export const mentorRouter = Router();

mentorRouter.post(
  '/',
  rateLimit({ windowMs: 60_000, max: 20, keyPrefix: 'mentor' }),
  (req, _res, next) => {
    // Reject identifiers in free text up front, then allowlist-scrub the payload
    // so local-only fields never reach validation, the provider, or logs.
    const rawQuestion = typeof req.body?.question === 'string' ? req.body.question : '';
    if (looksLikePii(rawQuestion)) {
      return next(new HttpError(400, 'PII_REJECTED', 'Please remove personal details from the question.', ['question']));
    }
    const scrubbed = scrubMentorRequest(req.body);
    req.body = scrubbed.value;
    return next();
  },
  validateBody(MentorRequestSchema),
  async (req, res, next) => {
    try {
      const provider = getProvider();
      try {
        const data = await provider.mentor(req.body);
        res.set('Cache-Control', 'no-store');
        return res.json(data);
      } catch {
        const data = await new OfflineProvider().mentor(req.body);
        res.set('Cache-Control', 'no-store');
        return res.json(data);
      }
    } catch (err) {
      return next(err);
    }
  },
);
