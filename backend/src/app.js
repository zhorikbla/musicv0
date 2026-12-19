import cors from 'cors';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { homeRouter } from './modules/home/home.routes.js';
import { invalidateHomeCache } from './modules/home/home.service.js';
import { subscriptionsRouter } from './modules/subscriptions/subscriptions.routes.js';
import { profileRouter } from './modules/profile/profile.routes.js';
import { artistsRouter } from './modules/artists/artists.routes.js';
import { communitiesRouter } from './modules/communities/communities.routes.js';
import { postsRouter } from './modules/posts/posts.routes.js';
import { eventsRouter } from './modules/events/events.routes.js';
import { discoveryRouter } from './modules/discovery/discovery.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { openapi } from './openapi.js';
import { prisma } from './config/prisma.js';
import { rssRouter } from './modules/rss/rss.routes.js';
import { requestLogger } from './middleware/request-logger.js';
import { metricsText } from './utils/metrics.js';

export const app = express();
const allowedOrigins = new Set([env.FRONTEND_ORIGIN]);
if (env.NODE_ENV !== 'production') {
  const frontendUrl = new URL(env.FRONTEND_ORIGIN);
  allowedOrigins.add(`${frontendUrl.protocol}//localhost:${frontendUrl.port || '5173'}`);
  allowedOrigins.add(`${frontendUrl.protocol}//127.0.0.1:${frontendUrl.port || '5173'}`);
}

app.disable('x-powered-by');
// Only the explicitly configured reverse proxy is trusted.
if (['1', '2'].includes(process.env.TRUST_PROXY)) app.set('trust proxy', Number(process.env.TRUST_PROXY));
const serveFrontend = process.env.SERVE_FRONTEND === '1';
app.use((request, response, next) => {
  response.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});
app.use('/api', (request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
});
app.use(requestLogger);
app.use(cors({ origin(origin, callback) { callback(null, !origin || allowedOrigins.has(origin)); } }));
app.use(express.json({ limit: '1mb' }));
// Invalidate public data after successful content mutations, including RSS import.
app.use('/api/v1', (request, response, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)
    && !/^\/posts\/[^/]+\/read\/?$/.test(request.path)) {
    response.once('finish', () => {
      if (response.statusCode >= 200 && response.statusCode < 300) invalidateHomeCache();
    });
  }
  next();
});

app.get('/api/v1/health', (request, response) => {
  response.json({ data: { status: 'ok', service: 'musnews-api' } });
});
app.get('/api/v1/ready', async (request, response) => {
  try { await prisma.$queryRaw`SELECT 1`; response.json({ data: { status: 'ready' } }); }
  catch { response.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'База недоступна', details: null } }); }
});
app.get('/metrics', async (request, response) => {
  if (serveFrontend) return notFoundHandler(request, response);
  let dbReady = 1;
  try { await prisma.$queryRaw`SELECT 1`; } catch { dbReady = 0; }
  response.type('text/plain; version=0.0.4; charset=utf-8').send(metricsText() + '# TYPE musnews_db_ready gauge\n' + 'musnews_db_ready ' + dbReady + '\n');
});
app.use('/api/v1', rssRouter);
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

// The Render demo serves the compiled SPA and API from one HTTPS origin.
// API mistakes never fall back to index.html, and no server files are exposed.
if (serveFrontend) {
  const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
  app.use('/api', notFoundHandler);
  app.use(express.static(dist, { index: false, dotfiles: 'deny' }));
  app.get(/.*/, (request, response, next) => {
    if (/\.[^/]+$/.test(request.path) || /^\/(?:media|assets|metrics)(?:\/|$)/.test(request.path) || !request.accepts('html')) return next();
    response.set('Cache-Control', 'no-cache').sendFile(join(dist, 'index.html'));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);
