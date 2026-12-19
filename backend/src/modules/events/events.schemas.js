import { z } from 'zod';
import { httpUrlSchema, mediaPathSchema, slugSchema } from '../../utils/validation.js';

const eventAuthorSchema = z.object({
  type: z.enum(['ADMIN', 'ARTIST', 'COMMUNITY']),
  id: z.string().uuid().optional(),
}).refine((value) => value.type === 'ADMIN' ? !value.id : Boolean(value.id), 'Некорректный владелец мероприятия');

const eventFields = {
  title: z.string().trim().min(2).max(180),
  slug: slugSchema,
  description: z.string().trim().min(1).max(10000),
  posterPath: mediaPathSchema.nullable().optional(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date().nullable().optional(),
  cityId: z.string().uuid(),
  venueId: z.string().uuid(),
  artistIds: z.array(z.string().uuid()).min(1).max(50),
  priceMin: z.coerce.number().min(0).nullable().optional(),
  priceMax: z.coerce.number().min(0).nullable().optional(),
  ticketUrl: httpUrlSchema,
  ageRestriction: z.string().trim().max(40).nullable().optional(),
};

export const createEventSchema = z.object({ ...eventFields, author: eventAuthorSchema }).superRefine((value, context) => {
  if (value.endsAt && value.endsAt <= value.startsAt) context.addIssue({ code: 'custom', message: 'Окончание должно быть позже начала', path: ['endsAt'] });
  if (value.priceMin !== null && value.priceMax !== null && value.priceMin > value.priceMax) context.addIssue({ code: 'custom', message: 'Максимальная цена должна быть не меньше минимальной', path: ['priceMax'] });
});

export const updateEventSchema = z.object({
  title: eventFields.title.optional(),
  description: eventFields.description.optional(),
  posterPath: eventFields.posterPath,
  startsAt: eventFields.startsAt.optional(),
  endsAt: eventFields.endsAt,
  cityId: eventFields.cityId.optional(),
  venueId: eventFields.venueId.optional(),
  artistIds: eventFields.artistIds.optional(),
  priceMin: eventFields.priceMin,
  priceMax: eventFields.priceMax,
  ticketUrl: eventFields.ticketUrl.optional(),
  ageRestriction: eventFields.ageRestriction,
  eventStatus: z.enum(['SCHEDULED', 'POSTPONED', 'CANCELLED']).optional(),
}).refine((value) => Object.keys(value).length > 0, 'Нет изменений');

export const attendanceSchema = z.object({ status: z.enum(['INTERESTED', 'GOING', 'ATTENDED']) });
