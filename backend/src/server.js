import { app } from './app.js';
import { env } from './config/env.js';
import { logEvent } from './utils/logger.js';

app.listen(env.BACKEND_PORT, () => {
  logEvent('info', 'server.started', { port: env.BACKEND_PORT });
});
