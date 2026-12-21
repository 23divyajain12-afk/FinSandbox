import { Router } from 'express';
import { env } from '../env.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, provider: env.AI_PROVIDER === 'offline' || !env.GEMINI_API_KEY ? 'offline' : 'gemini' });
});
