import { AppError } from '../utils/app-error.js';

export function rateLimit({ windowMs, max }) {
  // Each route has its own budget; expired transient IP buckets are removed.
  const attempts = new Map();
  let nextCleanup = 0;
  return (request, response, next) => {
    const key = request.ip;
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [ip, entry] of attempts) if (entry.resetAt <= now) attempts.delete(ip);
      nextCleanup = now + windowMs;
    }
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
