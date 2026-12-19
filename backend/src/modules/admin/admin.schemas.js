import { z } from 'zod';
import { httpUrlSchema, mediaPathSchema, slugSchema } from '../../utils/validation.js';

export const userStatusSchema = z.object({ status: z.enum(['ACTIVE', 'BLOCKED']) });
export const adminArtistSchema = z.object({
  name: z.string().trim().min(2).max(100), slug: slugSchema, bio: z.string().trim().max(1000).nullable().optional(),
  avatarPath: mediaPathSchema.nullable().optional(), coverPath: mediaPathSchema.nullable().optional(),
  userId: z.string().uuid().nullable().optional(), isVerified: z.boolean().optional(),
});
export const verificationReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']), rejectionReason: z.string().trim().min(2).max(500).optional(),
  artistId: z.string().uuid().optional(), slug: slugSchema.optional(),
}).superRefine((value, context) => {
  if (value.status === 'REJECTED' && !value.rejectionReason) context.addIssue({ code: 'custom', message: 'Укажите причину отклонения', path: ['rejectionReason'] });
});
export const adminCommunitySchema = z.object({
  ownerUserId: z.string().uuid(), type: z.enum(['NEWS_OUTLET', 'FAN_PUBLIC', 'VENUE', 'MUSIC_COLLECTIVE', 'LABEL', 'EVENT_ORGANIZER']),
  name: z.string().trim().min(2).max(100), slug: slugSchema, description: z.string().trim().max(1000).nullable().optional(),
  avatarPath: mediaPathSchema.nullable().optional(), coverPath: mediaPathSchema.nullable().optional(),
});
export const communityRequestReviewSchema = z.object({ status: z.enum(['APPROVED', 'REJECTED']), rejectionReason: z.string().trim().min(2).max(500).optional() }).superRefine((value, context) => {
  if (value.status === 'REJECTED' && !value.rejectionReason) context.addIssue({ code: 'custom', message: 'Укажите причину отклонения', path: ['rejectionReason'] });
});
export const postModerationSchema = z.object({ state: z.enum(['VISIBLE', 'HIDDEN']), reason: z.string().trim().max(500).nullable().optional() });
export const eventModerationSchema = z.object({ status: z.enum(['APPROVED', 'REJECTED']), rejectionReason: z.string().trim().max(500).nullable().optional() });
export const eventStatusSchema = z.object({ status: z.enum(['SCHEDULED', 'POSTPONED', 'CANCELLED', 'COMPLETED']) });
export const venueSchema = z.object({
  cityId: z.string().uuid(), name: z.string().trim().min(2).max(120), slug: slugSchema, address: z.string().trim().min(3).max(300),
  latitude: z.coerce.number().min(-90).max(90), longitude: z.coerce.number().min(-180).max(180), communityId: z.string().uuid().nullable().optional(),
});
export const citySchema = z.object({ name: z.string().trim().min(2).max(100), slug: slugSchema });
export const chartSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(), sourceName: z.string().trim().max(120).nullable().optional(), sourceUrl: httpUrlSchema.nullable().optional(),
  entries: z.array(z.object({ position: z.number().int().min(1).max(100), itemType: z.enum(['TRACK', 'ALBUM']), trackId: z.string().uuid().optional(), albumId: z.string().uuid().optional(), note: z.string().trim().max(300).nullable().optional(), platformUrl: httpUrlSchema.nullable().optional() }).superRefine((item, context) => {
    if (item.itemType === 'TRACK' ? !item.trackId || item.albumId : !item.albumId || item.trackId) context.addIssue({ code: 'custom', message: 'Некорректная ссылка на элемент чарта' });
  })).min(1).max(100),
});
export const featuredBlockSchema = z.object({
  title: z.string().trim().min(1).max(120), subtitle: z.string().trim().max(200).nullable().optional(), imagePath: mediaPathSchema,
  imageAlt: z.string().trim().min(1).max(200), imagePosition: z.string().trim().max(80).nullable().optional(), variant: z.string().trim().max(40).nullable().optional(),
});
