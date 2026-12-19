import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { clampLimit } from '../../utils/validation.js';

export async function search(query) {
  const q = String(query.q || '').trim();
  if (q.length < 2) throw new AppError(400, 'SEARCH_QUERY_TOO_SHORT', 'Введите минимум два символа');
  const limit = clampLimit(query.limit, 8, 20);
  const types = String(query.types || 'artists,communities,events').split(',');
  const [artists, communities, events] = await Promise.all([
    types.includes('artists') ? prisma.artist.findMany({ where: { name: { contains: q, mode: 'insensitive' } }, take: limit, orderBy: { name: 'asc' }, select: { slug: true, name: true, avatarPath: true } }) : [],
    types.includes('communities') ? prisma.community.findMany({ where: { name: { contains: q, mode: 'insensitive' } }, take: limit, orderBy: { name: 'asc' }, select: { slug: true, name: true, description: true, avatarPath: true } }) : [],
    types.includes('events') ? prisma.event.findMany({ where: { title: { contains: q, mode: 'insensitive' }, moderationStatus: 'APPROVED' }, take: limit, orderBy: { startsAt: 'asc' }, include: { venue: true } }) : [],
  ]);
  return [
    ...artists.map((item) => ({ id: item.slug, type: 'Артист', title: item.name, meta: 'артист', image: item.avatarPath })),
    ...communities.map((item) => ({ id: item.slug, type: 'Сообщество', title: item.name, meta: item.description || 'сообщество', image: item.avatarPath })),
    ...events.map((item) => ({ id: item.slug, type: 'Мероприятие', title: item.title, meta: `${item.startsAt.toLocaleDateString('ru-RU')} · ${item.venue.name}`, image: item.posterPath })),
  ].slice(0, limit);
}

export async function getCharts(type) {
  if (type && !['TRACKS', 'ALBUMS'].includes(type.toUpperCase())) throw new AppError(400, 'VALIDATION_ERROR', 'Неизвестный тип чарта');
  const where = type ? { type: type.toUpperCase() } : undefined;
  return prisma.chart.findMany({ where, orderBy: { type: 'asc' }, include: { entries: { orderBy: { position: 'asc' }, include: { track: true, album: true } } } });
}

export function getNotifications(userId) {
  return prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 });
}

export function markNotificationRead(userId, id) {
  return prisma.notification.updateMany({ where: { id, userId }, data: { readAt: new Date() } });
}

export function markAllNotificationsRead(userId) {
  return prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
