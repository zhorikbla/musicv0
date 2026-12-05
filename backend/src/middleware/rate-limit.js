import { AppError } from '../utils/app-error.js';

const attempts = new Map();

export function rateLimit({ windowMs, max }) {
  return (request, response, next) => {
    const key = request.ip;
    const now = Date.now();
    const current = attempts.get(key);
    const entry = !current || current.resetAt <= now
      ? { count: 0, resetAt: now + windowMs }
      : current;

    entry.count += 1;
    attempts.set(key, entry);

    if (entry.count > max) {
      next(new AppError(429, 'RATE_LIMITED', 'Слишком много попыток. Попробуйте позже.'));
      return;
    }

    next();
  };
}
