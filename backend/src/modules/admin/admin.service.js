import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { postInclude, serializePost } from '../../utils/serializers.js';

async function logAction(client, adminUserId, action, targetType, targetId, details = null) {
  await client.adminAction.create({ data: { adminUserId, action, targetType, targetId, details } });
}

export async function getAdminOverview(query) {
  const search = String(query.q || '').trim();
  const [users, artists, verifications, communities, communityRequests, posts, events, venues, cities, charts, featuredBlocks, tracks, albums, actions] = await Promise.all([
    prisma.user.findMany({ where: search ? { OR: [{ username: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] } : undefined, orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, username: true, email: true, role: true, status: true, createdAt: true } }),
    prisma.artist.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { user: { select: { id: true, username: true, email: true } } } }),
    prisma.artistVerification.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { user: { select: { id: true, username: true, email: true } }, artist: true, links: { orderBy: { sortOrder: 'asc' } } } }),
    prisma.community.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { owner: { select: { id: true, username: true, email: true } } } }),
    prisma.communityRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { user: { select: { id: true, username: true, email: true } } } }),
    prisma.post.findMany({ orderBy: { publishedAt: 'desc' }, take: 50, include: postInclude }),
    prisma.event.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { city: true, venue: true, artistOwner: true, communityOwner: true, adminOwner: { select: { username: true } } } }),
    prisma.venue.findMany({ orderBy: { name: 'asc' }, include: { city: true } }),
    prisma.city.findMany({ orderBy: { name: 'asc' } }),
    prisma.chart.findMany({ include: { entries: { orderBy: { position: 'asc' }, include: { track: true, album: true } } } }),
    prisma.featuredBlock.findMany({ orderBy: { type: 'asc' } }),
    prisma.track.findMany({ orderBy: { title: 'asc' }, select: { id: true, title: true, artistName: true } }),
    prisma.album.findMany({ orderBy: { title: 'asc' }, select: { id: true, title: true, artistName: true } }),
    prisma.adminAction.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { admin: { select: { username: true } } } }),
  ]);
  return { users, artists, verifications, communities, communityRequests, posts: posts.map((post) => serializePost(post)), events, venues, cities, charts, featuredBlocks, tracks, albums, actions };
}

export async function setUserStatus(admin, id, status) {
  if (admin.id === id && status === 'BLOCKED') throw new AppError(400, 'CANNOT_BLOCK_SELF', 'Нельзя заблокировать собственный аккаунт');
  return prisma.$transaction(async (transaction) => {
    const user = await transaction.user.update({ where: { id }, data: { status } });
    await logAction(transaction, admin.id, status === 'BLOCKED' ? 'USER_BLOCKED' : 'USER_UNBLOCKED', 'USER', id);
    return user;
  });
}

export async function createAdminArtist(admin, input) {
  return prisma.$transaction(async (transaction) => {
    const artist = await transaction.artist.create({ data: input });
    await logAction(transaction, admin.id, 'ARTIST_CREATED', 'ARTIST', artist.id, { name: artist.name });
    return artist;
  });
}

export async function updateAdminArtist(admin, id, input) {
  return prisma.$transaction(async (transaction) => {
    const artist = await transaction.artist.update({ where: { id }, data: input });
    await logAction(transaction, admin.id, 'ARTIST_UPDATED', 'ARTIST', id);
    return artist;
  });
}

export async function reviewVerification(admin, id, input) {
  const request = await prisma.artistVerification.findUnique({ where: { id }, include: { user: true, links: true } });
  if (!request || request.status !== 'PENDING') throw new AppError(404, 'VERIFICATION_NOT_PENDING', 'Активная заявка не найдена');
  return prisma.$transaction(async (transaction) => {
    let artistId = request.artistId || input.artistId;
    if (input.status === 'APPROVED') {
      if (artistId) {
        const artist = await transaction.artist.findUnique({ where: { id: artistId } });
        if (!artist || (artist.userId && artist.userId !== request.userId)) throw new AppError(409, 'ARTIST_UNAVAILABLE', 'Артист уже привязан');
        await transaction.artist.update({ where: { id: artistId }, data: { userId: request.userId, isVerified: true, bio: request.bio || undefined } });
      } else {
        if (!input.slug) throw new AppError(400, 'ARTIST_SLUG_REQUIRED', 'Для нового артиста нужен slug');
        const artist = await transaction.artist.create({ data: { userId: request.userId, name: request.requestedName, slug: input.slug, bio: request.bio, isVerified: true } });
        artistId = artist.id;
      }
      if (request.links.length) {
        await transaction.artistLink.createMany({ data: request.links.map((link) => ({ artistId, platform: link.platform, url: link.url, sortOrder: link.sortOrder })), skipDuplicates: true });
      }
    }
    const verification = await transaction.artistVerification.update({ where: { id }, data: { status: input.status, artistId, rejectionReason: input.rejectionReason, reviewedBy: admin.id, reviewedAt: new Date() } });
    await transaction.notification.create({ data: { userId: request.userId, type: `ARTIST_VERIFICATION_${input.status}`, title: input.status === 'APPROVED' ? 'Заявка артиста одобрена' : 'Заявка артиста отклонена', body: input.rejectionReason || request.requestedName, entityType: 'ARTIST_VERIFICATION', entityId: id } });
    await logAction(transaction, admin.id, `ARTIST_VERIFICATION_${input.status}`, 'ARTIST_VERIFICATION', id, { artistId, reason: input.rejectionReason });
    return verification;
  });
}

export async function createAdminCommunity(admin, input) {
  return prisma.$transaction(async (transaction) => {
    const community = await transaction.community.create({ data: input });
    await logAction(transaction, admin.id, 'COMMUNITY_CREATED', 'COMMUNITY', community.id, { name: community.name });
    return community;
  });
}

export async function updateAdminCommunity(admin, id, input) {
  return prisma.$transaction(async (transaction) => {
    const community = await transaction.community.update({ where: { id }, data: input });
    await logAction(transaction, admin.id, 'COMMUNITY_UPDATED', 'COMMUNITY', id);
    return community;
  });
}

export async function reviewCommunityRequest(admin, id, input) {
  const request = await prisma.communityRequest.findUnique({ where: { id }, include: { user: { include: { ownedCommunity: true } } } });
  if (!request || request.status !== 'PENDING') throw new AppError(404, 'COMMUNITY_REQUEST_NOT_PENDING', 'Активная заявка не найдена');
  return prisma.$transaction(async (transaction) => {
    let community = null;
    if (input.status === 'APPROVED') {
      if (request.user.ownedCommunity) throw new AppError(409, 'COMMUNITY_ALREADY_OWNED', 'У пользователя уже есть сообщество');
      community = await transaction.community.create({ data: { ownerUserId: request.userId, type: request.type, name: request.requestedName, slug: request.requestedSlug, description: request.description } });
    }
    const reviewed = await transaction.communityRequest.update({ where: { id }, data: { status: input.status, rejectionReason: input.rejectionReason, reviewedBy: admin.id, reviewedAt: new Date() } });
    await transaction.notification.create({ data: { userId: request.userId, type: `COMMUNITY_REQUEST_${input.status}`, title: input.status === 'APPROVED' ? 'Сообщество одобрено' : 'Заявка сообщества отклонена', body: input.rejectionReason || request.requestedName, entityType: 'COMMUNITY_REQUEST', entityId: id } });
    await logAction(transaction, admin.id, `COMMUNITY_REQUEST_${input.status}`, 'COMMUNITY_REQUEST', id, { communityId: community?.id, reason: input.rejectionReason });
    return reviewed;
  });
}

export async function moderatePost(admin, id, input) {
  return prisma.$transaction(async (transaction) => {
    const post = await transaction.post.update({ where: { id }, data: { moderationState: input.state, moderationReason: input.state === 'HIDDEN' ? input.reason : null, moderatedBy: input.state === 'HIDDEN' ? admin.id : null, moderatedAt: input.state === 'HIDDEN' ? new Date() : null } });
    await logAction(transaction, admin.id, input.state === 'HIDDEN' ? 'POST_HIDDEN' : 'POST_RESTORED', 'POST', id, { reason: input.reason });
    return post;
  });
}

export async function removeReactionOption(admin, id) {
  const option = await prisma.reactionOption.findUnique({ where: { id } });
  if (!option || option.isRemoved) throw new AppError(404, 'REACTION_OPTION_NOT_FOUND', 'Вариант реакции не найден');
  return prisma.$transaction(async (transaction) => {
    await transaction.reaction.deleteMany({ where: { optionId: id } });
    await transaction.reactionOption.update({ where: { id }, data: { isRemoved: true, removedAt: new Date(), removedBy: admin.id } });
    const activeCount = await transaction.reactionOption.count({ where: { postId: option.postId, isRemoved: false } });
    if (!activeCount) {
      const max = await transaction.reactionOption.aggregate({ where: { postId: option.postId }, _max: { sortOrder: true } });
      const labels = ['Завоз', 'Некстап', 'Мимо'];
      await transaction.reactionOption.createMany({ data: labels.map((label, index) => ({ postId: option.postId, label, sortOrder: (max._max.sortOrder ?? -1) + index + 1, isDefault: true })) });
    }
    await logAction(transaction, admin.id, 'REACTION_OPTION_REMOVED', 'POST', option.postId, { optionId: id, label: option.label });
  });
}

export async function moderateEvent(admin, id, input) {
  return prisma.$transaction(async (transaction) => {
    const event = await transaction.event.update({ where: { id }, data: { moderationStatus: input.status, rejectionReason: input.status === 'REJECTED' ? input.rejectionReason : null, approvedBy: input.status === 'APPROVED' ? admin.id : null } });
    const ownerUserId = event.adminOwnerId || (event.artistOwnerId ? (await transaction.artist.findUnique({ where: { id: event.artistOwnerId } }))?.userId : null) || (event.communityOwnerId ? (await transaction.community.findUnique({ where: { id: event.communityOwnerId } }))?.ownerUserId : null);
    if (ownerUserId) await transaction.notification.create({ data: { userId: ownerUserId, type: `EVENT_MODERATION_${input.status}`, title: input.status === 'APPROVED' ? 'Мероприятие опубликовано' : 'Мероприятие отклонено', body: input.rejectionReason || event.title, entityType: 'EVENT', entityId: id } });
    await logAction(transaction, admin.id, `EVENT_${input.status}`, 'EVENT', id, { reason: input.rejectionReason });
    return event;
  });
}

export async function setAdminEventStatus(admin, id, status) {
  return prisma.$transaction(async (transaction) => {
    const event = await transaction.event.update({ where: { id }, data: { eventStatus: status } });
    if (['POSTPONED', 'CANCELLED'].includes(status)) {
      const subscriptions = await transaction.eventSubscription.findMany({ where: { eventId: id }, select: { userId: true } });
      if (subscriptions.length) await transaction.notification.createMany({ data: subscriptions.map(({ userId }) => ({ userId, type: `EVENT_${status}`, title: status === 'CANCELLED' ? 'Мероприятие отменено' : 'Мероприятие перенесено', body: event.title, entityType: 'EVENT', entityId: id })) });
    }
    await logAction(transaction, admin.id, `EVENT_STATUS_${status}`, 'EVENT', id);
    return event;
  });
}

export async function createVenue(admin, input) { return prisma.$transaction(async (transaction) => { const venue = await transaction.venue.create({ data: input }); await logAction(transaction, admin.id, 'VENUE_CREATED', 'VENUE', venue.id); return venue; }); }
export async function updateVenue(admin, id, input) { return prisma.$transaction(async (transaction) => { const venue = await transaction.venue.update({ where: { id }, data: input }); await logAction(transaction, admin.id, 'VENUE_UPDATED', 'VENUE', id); return venue; }); }
export async function createCity(admin, input) { return prisma.$transaction(async (transaction) => { const city = await transaction.city.create({ data: input }); await logAction(transaction, admin.id, 'CITY_CREATED', 'CITY', city.id); return city; }); }
export async function updateCity(admin, id, input) { return prisma.$transaction(async (transaction) => { const city = await transaction.city.update({ where: { id }, data: input }); await logAction(transaction, admin.id, 'CITY_UPDATED', 'CITY', id); return city; }); }

export async function updateChart(admin, id, input) {
  return prisma.$transaction(async (transaction) => {
    await transaction.chartEntry.deleteMany({ where: { chartId: id } });
    const { entries, ...chartData } = input;
    const chart = await transaction.chart.update({ where: { id }, data: { ...chartData, updatedBy: admin.id } });
    await transaction.chartEntry.createMany({ data: entries.map((entry) => ({ ...entry, chartId: id })) });
    await logAction(transaction, admin.id, 'CHART_UPDATED', 'CHART', id, { entries: entries.length });
    return chart;
  });
}

export async function updateFeaturedBlock(admin, type, input) {
  if (!['ARTIST90', 'TRACK90', 'ALBUM90', 'CONCERT90'].includes(type)) throw new AppError(400, 'FEATURED_TYPE_INVALID', 'Неизвестный блок 90');
  return prisma.$transaction(async (transaction) => {
    const block = await transaction.featuredBlock.upsert({ where: { type }, update: { ...input, updatedBy: admin.id }, create: { type, ...input, updatedBy: admin.id } });
    await logAction(transaction, admin.id, 'FEATURED_BLOCK_UPDATED', 'FEATURED_BLOCK', block.id, { type });
    return block;
  });
}

export function getAdminActions() { return prisma.adminAction.findMany({ orderBy: { createdAt: 'desc' }, take: 200, include: { admin: { select: { username: true } } } }); }
