import { z } from 'zod';
import { httpUrlSchema, eventLinkSchema, mediaPathSchema } from '../../utils/validation.js';
import { paginationFields } from '../../utils/pagination.js';

const authorSchema = z.object({
  type: z.enum(['ADMIN', 'ARTIST', 'COMMUNITY']),
  id: z.string().uuid().optional(),
}).refine((value) => value.type === 'ADMIN' ? !value.id : Boolean(value.id), 'Некорректный автор');

const mediaSchema = z.array(z.object({
  type: z.enum(['IMAGE', 'VIDEO']),
  path: mediaPathSchema,
  mimeType: z.string().trim().max(100).optional(),
})).max(4).superRefine((media, context) => {
  if (media.filter((item) => item.type === 'IMAGE').length > 3) context.addIssue({ code: 'custom', message: 'Можно добавить не более трёх изображений' });
  if (media.filter((item) => item.type === 'VIDEO').length > 1) context.addIssue({ code: 'custom', message: 'Можно добавить не более одного видео' });
});

const commonPostFields = {
  category: z.enum(['NEWS', 'RELEASE', 'ANNOUNCEMENT']),
  title: z.string().trim().min(2).max(180),
  body: z.string().trim().min(1).max(10000),
  sourceUrl: httpUrlSchema.nullable().optional(),
  eventUrl: eventLinkSchema.nullable().optional(),
  mentionedArtistIds: z.array(z.string().uuid()).max(20).default([]),
  media: mediaSchema.default([]),
};

export const createPostSchema = z.object({
  ...commonPostFields,
  author: authorSchema,
  reactionLabels: z.array(z.string().trim().min(1).max(25)).min(1).max(5).optional(),
});

export const updatePostSchema = z.object({
  category: commonPostFields.category.optional(),
  title: commonPostFields.title.optional(),
  body: commonPostFields.body.optional(),
  sourceUrl: commonPostFields.sourceUrl,
  eventUrl: commonPostFields.eventUrl,
  mentionedArtistIds: commonPostFields.mentionedArtistIds.optional(),
  media: mediaSchema.optional(),
}).refine((value) => Object.keys(value).length > 0, 'Нет изменений');

export const reactionSchema = z.object({ optionId: z.string().uuid() });

// The cursor is an opaque date + UUID pair from the preceding response.
export const postsQuery = z.strictObject({
  ...paginationFields,
  limit: paginationFields.limit.removeDefault().default(15),
  mode: z.enum(['all', 'fan']).default('all'),
  category: z.enum(['NEWS', 'RELEASE', 'ANNOUNCEMENT']).optional(),
});
export const bookmarksQuery = z.strictObject(paginationFields);
export const postParams = z.object({ id: z.uuid() });
