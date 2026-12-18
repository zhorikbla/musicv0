import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { logEvent } from '../utils/logger.js';
import { observeHttp } from '../utils/metrics.js';

export function requestLogger(request, response, next) {
  const id = randomUUID();
  const start = performance.now();
  response.locals.requestId = id;
  response.set('X-Request-Id', id);
  response.once('finish', () => {
    if (request.path === '/metrics') return;
    const durationMs = Math.round(performance.now() - start);
    observeHttp(response.statusCode, durationMs / 1000);
    logEvent(response.statusCode >= 500 ? 'error' : 'info', 'http.request', {
      requestId: id, method: request.method,
      route: request.route ? `${request.baseUrl}${request.route.path}` : null,
      status: response.statusCode, durationMs,
    });
  });
  next();
}
