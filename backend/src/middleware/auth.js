import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';

export async function requireAuth(request, response, next) {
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

export function requireAdmin(request, response, next) {
  if (request.user?.role !== 'ADMIN') {
    next(new AppError(403, 'ADMIN_REQUIRED', 'Доступно только администратору'));
    return;
  }
  next();
}

export async function optionalAuth(request, response, next) {
  if (!request.get('authorization')) {
    next();
    return;
  }
  requireAuth(request, response, next);
}
