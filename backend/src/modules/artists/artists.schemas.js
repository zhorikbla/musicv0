import { z } from 'zod';

export const verificationSchema = z.object({
  artistId: z.string().uuid().optional(),
  requestedName: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(1000).nullable().optional(),
  links: z.array(z.object({ platform: z.string().trim().min(1).max(40), url: z.string().url() })).max(8).default([]),
});
