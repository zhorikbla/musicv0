import { ZodError, z } from 'zod';
import { AppError } from './app-error.js';

export function parseInput(schema, value) {
  try {
    return schema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Проверьте заполненные поля', error.flatten());
    }
    throw error;
  }
}

// Allow only project media paths; encoded separators and query strings are not needed.
export const mediaPathSchema = z.string().trim().refine((value) => (
  /^\/media\/[a-zA-Z0-9_./-]+$/.test(value)
  && !value.includes('..')
  && !value.includes('//')
), 'Разрешены только безопасные пути внутри /media/');

export const httpUrlSchema = z.string().trim().url().refine((value) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}, 'Разрешены только ссылки HTTP/HTTPS без учетных данных');

export const eventLinkSchema = z.union([
  httpUrlSchema,
  z.string().trim().regex(/^\/events(?:\/[a-z0-9-]+)?\/?$/),
]).refine(value => value.length <= 2048, 'Ссылка слишком длинная');

export const slugSchema = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug должен содержать латиницу, цифры и дефисы');

export function clampLimit(value, fallback = 20, max = 50) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}
