import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().trim().min(3, 'Минимум 3 символа').max(30, 'Максимум 30 символов').regex(/^[a-zA-Z0-9_.-]+$/, 'Используйте латиницу, цифры, точку, дефис или подчёркивание'),
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z.string().min(8, 'Минимум 8 символов').max(72, 'Максимум 72 символа'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Некорректный email'),
  password: z.string().min(1, 'Введите пароль').max(72),
});
