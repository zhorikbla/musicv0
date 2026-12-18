import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { logEvent } from '../utils/logger.js';

export function requestLogger(request, response, next) {
  const requestId = randomUUID();
  const startedAt = performance.now();
  response.locals.requestId = requestId;
  response.set('X-Request-Id', requestId);

  response.once('finish', () => {
    logEvent('info', 'http.request', {
      requestId,
      method: request.method,
      route: request.route ? `${request.baseUrl}${request.route.path}` : null,
      status: response.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
    });
  });
  next();
}
