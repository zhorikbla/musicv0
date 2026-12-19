import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(currentDirectory, '../../../.env'), quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  BACKEND_PORT: z.coerce.number().int().positive().default(Number(process.env.PORT || 3000)),
  FRONTEND_ORIGIN: z.string().url().default(process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173'),
  JWT_SECRET: z.string().min(32),
});

export const env = envSchema.parse(process.env);
