import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { homeRouter } from './modules/home/home.routes.js';
import { subscriptionsRouter } from './modules/subscriptions/subscriptions.routes.js';
import { profileRouter } from './modules/profile/profile.routes.js';
import { artistsRouter } from './modules/artists/artists.routes.js';
import { communitiesRouter } from './modules/communities/communities.routes.js';
import { postsRouter } from './modules/posts/posts.routes.js';
import { eventsRouter } from './modules/events/events.routes.js';
import { discoveryRouter } from './modules/discovery/discovery.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { openapi } from './openapi.js';

export const app = express();
const allowedOrigins = new Set([env.FRONTEND_ORIGIN]);
if (env.NODE_ENV !== 'production') {
  const frontendUrl = new URL(env.FRONTEND_ORIGIN);
  allowedOrigins.add(`${frontendUrl.protocol}//localhost:${frontendUrl.port || '5173'}`);
  allowedOrigins.add(`${frontendUrl.protocol}//127.0.0.1:${frontendUrl.port || '5173'}`);
}

app.disable('x-powered-by');
app.use(cors({ origin(origin, callback) { callback(null, !origin || allowedOrigins.has(origin)); } }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/v1/health', (request, response) => {
  response.json({ data: { status: 'ok', service: 'musnews-api' } });
});
app.get('/api/v1/openapi.json', (request, response) => response.json(openapi));
app.get('/api/docs', (request, response) => response.type('html').send(`<!doctype html><html lang="ru"><meta charset="utf-8"><title>MusNews API</title><style>body{font:16px system-ui;max-width:900px;margin:40px auto;padding:0 20px;background:#101111;color:#eee}a{color:#eaff00}code{background:#242525;padding:4px 7px;border-radius:6px}</style><h1>MusNews API</h1><p>OpenAPI 3.1 доступен в <a href="/api/v1/openapi.json"><code>/api/v1/openapi.json</code></a>.</p><p>Импортируйте этот URL в Swagger Editor, Bruno, Postman или Insomnia.</p></html>`));

app.use('/api/v1/home', homeRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/profile', profileRouter);
app.use('/api/v1', subscriptionsRouter);
app.use('/api/v1', artistsRouter);
app.use('/api/v1', communitiesRouter);
app.use('/api/v1', postsRouter);
app.use('/api/v1', eventsRouter);
app.use('/api/v1', discoveryRouter);
app.use('/api/v1/admin', adminRouter);

app.use(notFoundHandler);
app.use(errorHandler);
