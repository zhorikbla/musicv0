import { app } from './app.js';
import { env } from './config/env.js';

app.listen(env.BACKEND_PORT, () => {
  console.log(`MusNews API listening on http://localhost:${env.BACKEND_PORT}`);
});
