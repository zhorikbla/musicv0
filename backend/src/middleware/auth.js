import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';

export function optionalAuth(request, response, next) {
  response.vary('Authorization');
  if (request.get('authorization') === undefined) return next();
  return requireAuth(request, response, next);
}

export async function requireAuth(request, response, next) {
  response.set('Cache-Control', 'private, no-store');
  try {
    const authorization = request.get('authorization');
    if (!authorization?.startsWith('Bearer ')) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Необходимо войти в аккаунт');
    }

    let payload;
    try {
      payload = jwt.verify(authorization.slice(7), env.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: 'musnews-api',
        audience: 'musnews-web',
      });
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Сессия истекла или недействительна');
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(401, 'INVALID_TOKEN', 'Аккаунт недоступен');
    }

    request.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
