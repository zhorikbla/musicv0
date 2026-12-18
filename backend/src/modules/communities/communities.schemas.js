import { z } from 'zod';
import { mediaPathSchema, slugSchema } from '../../utils/validation.js';

export const communityRequestSchema = z.object({
  type: z.enum(['NEWS_OUTLET', 'FAN_PUBLIC', 'VENUE', 'MUSIC_COLLECTIVE', 'LABEL', 'EVENT_ORGANIZER']),
  requestedName: z.string().trim().min(2).max(100),
  requestedSlug: slugSchema,
  description: z.string().trim().max(1000).nullable().optional(),
});

export const updateOwnCommunitySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  avatarPath: mediaPathSchema.nullable().optional(),
  coverPath: mediaPathSchema.nullable().optional(),
});
