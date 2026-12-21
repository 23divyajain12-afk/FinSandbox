import 'dotenv/config';
import { createApp } from './app.js';
import { env } from './env.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`[finance-sandbox] server listening on http://localhost:${env.PORT}`);
});
