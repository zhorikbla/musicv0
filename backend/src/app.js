import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { homeRouter } from './modules/home/home.routes.js';
import { postsRouter } from './modules/posts/posts.routes.js';
import { rssRouter } from './modules/rss/rss.routes.js';
import { subscriptionsRouter } from './modules/subscriptions/subscriptions.routes.js';

export const app = express();

app.disable('x-powered-by');
app.use(requestLogger);
app.use(cors({ origin: env.FRONTEND_ORIGIN, exposedHeaders: ['X-Request-Id'] }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/v1/health', (request, response) => {
  response.json({ data: { status: 'ok', service: 'musnews-api' } });
});

app.use('/api/v1/home', homeRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1', subscriptionsRouter);
app.use('/api/v1', postsRouter);
app.use('/api/v1', rssRouter);

app.use(notFoundHandler);
app.use(errorHandler);
