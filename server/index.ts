import 'dotenv/config';
import { createApp } from './app.js';
import { env } from './env.js';
import { initDb, closeDb } from './db/connection.js';

initDb();

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`[finance-sandbox] server listening on http://localhost:${env.PORT}`);
});

function shutdown() {
  closeDb();
  server.close(() => process.exit(0));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
