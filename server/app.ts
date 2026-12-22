import express from 'express';
import cors from 'cors';
import { env } from './env.js';
import { scenariosRouter } from './routes/scenarios.js';
import { healthRouter } from './routes/health.js';
import { mentorRouter } from './routes/mentor.js';
import { schemesRouter } from './routes/schemes.js';
import { leaderboardRouter } from './routes/leaderboard.js';
import { errorHandler } from './middleware/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: env.CLIENT_ORIGIN === '*' ? true : env.CLIENT_ORIGIN }));
  app.use(express.json({ limit: '16kb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/mentor', mentorRouter);
  app.use('/api/schemes', schemesRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/scenarios', scenariosRouter);

  app.use(errorHandler);
  return app;
}
