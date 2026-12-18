import { logEvent } from '../utils/logger.js';
export function notFoundHandler(request, response) {
  response.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Маршрут не найден',
      details: null,
    },
  });
}

export function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error.code === 'P2025') {
    response.status(404).json({ error: { code: 'RESOURCE_NOT_FOUND', message: 'Запись не найдена', details: null } });
    return;
  }
  if (error.code === 'P2002') {
    response.status(409).json({ error: { code: 'UNIQUE_CONSTRAINT', message: 'Такая запись уже существует', details: error.meta?.target || null } });
    return;
  }
  if (error.type === 'entity.parse.failed') {
    response.status(400).json({ error: { code: 'INVALID_JSON', message: 'Не удалось прочитать данные запроса', details: null } });
    return;
  }
  if (!error.status || error.status >= 500) logEvent('error', 'http.error', { requestId: response.locals.requestId, errorType: error.name, status: error.status ?? 500 });
  response.status(error.status ?? 500).json({
    error: {
      code: error.code ?? 'INTERNAL_ERROR',
      message: error.status ? error.message : 'Внутренняя ошибка сервера',
      details: error.details ?? null,
    },
  });
}
