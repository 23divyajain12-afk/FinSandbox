import { Router } from 'express';
import { SchemesRequestSchema } from '../../shared/schemas.js';
import { scrubSchemesRequest, looksLikePii } from '../../shared/privacy/scrub.js';
import { validateBody } from '../middleware/validate.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { getProvider } from '../ai/provider.js';
import { OfflineProvider } from '../ai/offlineProvider.js';
import { HttpError } from '../middleware/errors.js';

export const schemesRouter = Router();

schemesRouter.post(
  '/',
  rateLimit({ windowMs: 60_000, max: 20, keyPrefix: 'schemes' }),
  (req, _res, next) => {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query : '';
    if (rawQuery && looksLikePii(rawQuery)) {
      return next(new HttpError(400, 'PII_REJECTED', 'Please remove personal details from the query.', ['query']));
    }
    const scrubbed = scrubSchemesRequest(req.body);
    req.body = scrubbed.value;
    return next();
  },
  validateBody(SchemesRequestSchema),
  async (req, res, next) => {
    try {
      const provider = getProvider();
      try {
        const data = await provider.schemes(req.body);
        res.set('Cache-Control', 'no-store');
        return res.json(data);
      } catch {
        const data = await new OfflineProvider().schemes(req.body);
        res.set('Cache-Control', 'no-store');
        return res.json(data);
      }
    } catch (err) {
      return next(err);
    }
  },
);
