import { AppError } from '../utils/app-error.js';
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

  let apiError = error;
  if (error.type === 'entity.parse.failed') {
    apiError = new AppError(400, 'INVALID_JSON', 'Некорректное тело JSON');
  } else if (error.type === 'entity.too.large') {
    apiError = new AppError(413, 'BODY_TOO_LARGE', 'Тело запроса слишком большое');
  } else if (!(error instanceof AppError)) {
    apiError = new AppError(500, 'INTERNAL_ERROR', 'Внутренняя ошибка сервера');
  }

  const { status, code, message, details } = apiError;
  if (status >= 500) {
    logEvent('error', 'http.error', {
      requestId: response.locals.requestId,
      status,
      code,
      errorType: error.name,
      causeCode: error.code,
    });
  }
  response.status(status).json({ error: { code, message, details } });
}
