import { Router } from 'express';
import { ScenarioGenerateRequestSchema } from '../../shared/schemas.js';
import { validateBody } from '../middleware/validate.js';
import { getProvider } from '../ai/provider.js';

export const scenariosRouter = Router();

scenariosRouter.post(
  '/generate',
  validateBody(ScenarioGenerateRequestSchema),
  async (req, res, next) => {
    try {
      const provider = getProvider();
      const data = await provider.scenario(req.body);
      res.set('Cache-Control', 'no-store');
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  },
);
