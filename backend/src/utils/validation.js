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

export const mediaPathSchema = z.string().trim().refine((value) => (
  value.startsWith('/media/')
  && !value.includes('..')
  && !value.includes('\\')
  && !value.includes('://')
  && !value.startsWith('//')
), 'Разрешены только безопасные пути внутри /media/');

export const slugSchema = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug должен содержать латиницу, цифры и дефисы');

export function clampLimit(value, fallback = 20, max = 50) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}
