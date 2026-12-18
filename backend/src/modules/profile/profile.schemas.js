import { z } from 'zod';
import { mediaPathSchema } from '../../utils/validation.js';

export const updateProfileSchema = z.object({
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_.-]+$/).optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  avatarPath: mediaPathSchema.nullable().optional(),
});

export const updateThemeSchema = z.object({ theme: z.enum(['LIGHT', 'DARK']) });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72),
});
