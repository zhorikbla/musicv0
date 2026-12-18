import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { clampLimit } from '../../utils/validation.js';
import { eventInclude, serializeEvent } from '../../utils/serializers.js';

const EVENT_COMMUNITY_TYPES = ['VENUE', 'MUSIC_COLLECTIVE', 'LABEL', 'EVENT_ORGANIZER'];

async function normalizeCompletedEvents() {
  const now = new Date();
  const completed = await prisma.event.findMany({
    where: { eventStatus: { in: ['SCHEDULED', 'POSTPONED'] }, OR: [{ endsAt: { lt: now } }, { endsAt: null, startsAt: { lt: now } }] },
    select: { id: true },
  });
  if (!completed.length) return;
  const ids = completed.map((event) => event.id);
  await prisma.$transaction([
    prisma.event.updateMany({ where: { id: { in: ids } }, data: { eventStatus: 'COMPLETED' } }),
    prisma.eventAttendance.updateMany({ where: { eventId: { in: ids }, status: 'GOING' }, data: { status: 'ATTENDED' } }),
  ]);
}

async function eventOwnerData(user, author) {
  if (author.type === 'ADMIN') {
    if (user.role !== 'ADMIN') throw new AppError(403, 'EVENT_OWNER_FORBIDDEN', 'Нет права создавать мероприятие от администратора');
    return { adminOwnerId: user.id };
  }
  if (author.type === 'ARTIST') {
    const artist = await prisma.artist.findUnique({ where: { id: author.id } });
    if (!artist || (!artist.isVerified && user.role !== 'ADMIN') || (artist.userId !== user.id && user.role !== 'ADMIN')) throw new AppError(403, 'EVENT_OWNER_FORBIDDEN', 'Нет права создавать мероприятие от этого артиста');
    return { artistOwnerId: artist.id };
  }
  const community = await prisma.community.findUnique({ where: { id: author.id } });
  if (!community || !EVENT_COMMUNITY_TYPES.includes(community.type) || (community.ownerUserId !== user.id && user.role !== 'ADMIN')) throw new AppError(403, 'EVENT_OWNER_FORBIDDEN', 'Это сообщество не может создавать мероприятия');
  return { communityOwnerId: community.id };
}

async function assertEventRelations(input) {
  const [city, venue, artistCount] = await Promise.all([
    prisma.city.findUnique({ where: { id: input.cityId } }),
    prisma.venue.findUnique({ where: { id: input.venueId } }),
    prisma.artist.count({ where: { id: { in: [...new Set(input.artistIds)] } } }),
  ]);
  if (!city || !venue || venue.cityId !== city.id) throw new AppError(400, 'EVENT_LOCATION_INVALID', 'Площадка не относится к выбранному городу');
  if (artistCount !== new Set(input.artistIds).size) throw new AppError(400, 'EVENT_ARTISTS_INVALID', 'Один из участников не найден');
}

function canManageEvent(user, event) {
  return user.role === 'ADMIN' || event.adminOwnerId === user.id || event.artistOwner?.userId === user.id || event.communityOwner?.ownerUserId === user.id;
}

export async function listEvents(query, viewer) {
  await normalizeCompletedEvents();
  const limit = clampLimit(query.limit, 30, 50);
  const where = {
    moderationStatus: 'APPROVED',
    ...(query.city ? { city: { slug: query.city } } : {}),
    ...(query.artist ? { artists: { some: { artist: { slug: query.artist } } } } : {}),
    ...(query.venue ? { venue: { slug: query.venue } } : {}),
    ...(query.date ? { startsAt: { gte: new Date(`${query.date}T00:00:00+03:00`), lt: new Date(`${query.date}T23:59:59+03:00`) } } : {}),
  };
  const events = await prisma.event.findMany({ where, include: eventInclude, orderBy: { startsAt: 'asc' }, take: limit });
  return events.map((event) => serializeEvent(event, viewer?.id, viewer?.role));
}

export async function getEvent(slug, viewer) {
  await normalizeCompletedEvents();
  const event = await prisma.event.findUnique({ where: { slug }, include: eventInclude });
  if (!event || (event.moderationStatus !== 'APPROVED' && viewer?.role !== 'ADMIN')) throw new AppError(404, 'EVENT_NOT_FOUND', 'Мероприятие не найдено');
  return serializeEvent(event, viewer?.id, viewer?.role);
}

export async function createEvent(user, input) {
  await assertEventRelations(input);
  const ownerData = await eventOwnerData(user, input.author);
  const artistIds = [...new Set(input.artistIds)];
  try {
    const event = await prisma.event.create({
      data: {
        title: input.title, slug: input.slug, description: input.description, posterPath: input.posterPath,
        startsAt: input.startsAt, endsAt: input.endsAt, cityId: input.cityId, venueId: input.venueId,
        priceMin: input.priceMin, priceMax: input.priceMax, ticketUrl: input.ticketUrl, ageRestriction: input.ageRestriction,
        moderationStatus: user.role === 'ADMIN' ? 'APPROVED' : 'PENDING',
        approvedBy: user.role === 'ADMIN' ? user.id : null,
        ...ownerData,
        artists: { create: artistIds.map((artistId, sortOrder) => ({ artistId, sortOrder, isHeadliner: sortOrder === 0 })) },
      },
      include: eventInclude,
    });
    return serializeEvent(event, user.id, user.role);
  } catch (error) {
    if (error.code === 'P2002') throw new AppError(409, 'EVENT_SLUG_TAKEN', 'Такой адрес мероприятия уже занят');
    throw error;
  }
}

export async function updateEvent(user, id, input) {
  const current = await prisma.event.findUnique({ where: { id }, include: { artistOwner: true, communityOwner: true, subscriptions: true } });
  if (!current) throw new AppError(404, 'EVENT_NOT_FOUND', 'Мероприятие не найдено');
  if (!canManageEvent(user, current)) throw new AppError(403, 'EVENT_FORBIDDEN', 'Нет права управлять мероприятием');
  if (input.cityId || input.venueId || input.artistIds) {
    await assertEventRelations({ cityId: input.cityId || current.cityId, venueId: input.venueId || current.venueId, artistIds: input.artistIds || (await prisma.eventArtist.findMany({ where: { eventId: id }, select: { artistId: true } })).map((item) => item.artistId) });
  }
  const requiresModeration = Boolean(input.startsAt || input.cityId || input.venueId || input.artistIds);
  return prisma.$transaction(async (transaction) => {
    if (input.artistIds) {
      await transaction.eventArtist.deleteMany({ where: { eventId: id } });
      await transaction.eventArtist.createMany({ data: [...new Set(input.artistIds)].map((artistId, sortOrder) => ({ eventId: id, artistId, sortOrder, isHeadliner: sortOrder === 0 })) });
    }
    const { artistIds, ...changes } = input;
    const event = await transaction.event.update({
      where: { id },
      data: {
        ...changes,
        ...(requiresModeration && user.role !== 'ADMIN' ? { moderationStatus: 'PENDING', approvedBy: null } : {}),
      },
      include: eventInclude,
    });
    const notificationStatus = input.eventStatus && input.eventStatus !== current.eventStatus && ['POSTPONED', 'CANCELLED'].includes(input.eventStatus)
      ? input.eventStatus
      : input.startsAt && new Date(input.startsAt).getTime() !== current.startsAt.getTime() ? 'POSTPONED' : null;
    if (notificationStatus) {
      const recipients = current.subscriptions.map((item) => item.userId);
      if (recipients.length) await transaction.notification.createMany({ data: recipients.map((userId) => ({ userId, type: `EVENT_${notificationStatus}`, title: notificationStatus === 'CANCELLED' ? 'Мероприятие отменено' : 'Мероприятие перенесено', body: event.title, entityType: 'EVENT', entityId: event.id })) });
    }
    return serializeEvent(event, user.id, user.role);
  });
}

export function setAttendance(userId, eventId, status) {
  return prisma.eventAttendance.upsert({ where: { userId_eventId: { userId, eventId } }, update: { status }, create: { userId, eventId, status } });
}
export function removeAttendance(userId, eventId) { return prisma.eventAttendance.deleteMany({ where: { userId, eventId } }); }
export function subscribeEvent(userId, eventId) { return prisma.eventSubscription.upsert({ where: { userId_eventId: { userId, eventId } }, update: {}, create: { userId, eventId } }); }
export function unsubscribeEvent(userId, eventId) { return prisma.eventSubscription.deleteMany({ where: { userId, eventId } }); }

export async function getEventOptions(user) {
  const [cities, venues, artists, ownedArtist, community] = await Promise.all([
    prisma.city.findMany({ orderBy: { name: 'asc' } }),
    prisma.venue.findMany({ orderBy: { name: 'asc' }, include: { city: true } }),
    prisma.artist.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, slug: true } }),
    prisma.artist.findUnique({ where: { userId: user.id }, select: { id: true, name: true, isVerified: true } }),
    prisma.community.findUnique({ where: { ownerUserId: user.id }, select: { id: true, name: true, type: true } }),
  ]);
  const authors = [
    ...(user.role === 'ADMIN' ? [{ type: 'ADMIN', id: null, name: 'MUSNEWS' }] : []),
    ...(ownedArtist?.isVerified ? [{ type: 'ARTIST', id: ownedArtist.id, name: ownedArtist.name }] : []),
    ...(community && EVENT_COMMUNITY_TYPES.includes(community.type) ? [{ type: 'COMMUNITY', id: community.id, name: community.name }] : []),
  ];
  return { cities, venues, artists, authors };
}
