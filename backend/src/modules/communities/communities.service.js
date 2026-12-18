import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { clampLimit } from '../../utils/validation.js';
import { eventInclude, postInclude, serializeEvent, serializePost } from '../../utils/serializers.js';

export async function listCommunities(query) {
  return prisma.community.findMany({
    where: query.q ? { name: { contains: query.q, mode: 'insensitive' } } : undefined,
    orderBy: { name: 'asc' },
    take: clampLimit(query.limit, 30, 50),
    select: { id: true, name: true, slug: true, type: true, description: true, avatarPath: true, coverPath: true, _count: { select: { subscriptions: true, authoredPosts: true } } },
  });
}

export async function getCommunity(slug, viewerId) {
  const community = await prisma.community.findUnique({
    where: { slug },
    include: {
      subscriptions: viewerId ? { where: { userId: viewerId } } : false,
      authoredPosts: { where: { moderationState: 'VISIBLE' }, orderBy: { publishedAt: 'desc' }, take: 20, include: postInclude },
      ownedEvents: { where: { moderationStatus: 'APPROVED' }, orderBy: { startsAt: 'asc' }, take: 20, include: eventInclude },
      _count: { select: { subscriptions: true } },
    },
  });
  if (!community) throw new AppError(404, 'COMMUNITY_NOT_FOUND', 'Сообщество не найдено');
  return {
    id: community.id, name: community.name, slug: community.slug, type: community.type, description: community.description,
    avatarPath: community.avatarPath, coverPath: community.coverPath, followers: community._count.subscriptions,
    subscribed: Boolean(community.subscriptions?.length),
    posts: community.authoredPosts.map((post) => serializePost(post, viewerId)),
    events: community.ownedEvents.map((event) => serializeEvent(event, viewerId)),
  };
}

export async function createCommunityRequest(userId, input) {
  const [user, pending, slugExists] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { ownedCommunity: true } }),
    prisma.communityRequest.findFirst({ where: { userId, status: 'PENDING' } }),
    prisma.community.findUnique({ where: { slug: input.requestedSlug } }),
  ]);
  if (user.ownedCommunity) throw new AppError(409, 'COMMUNITY_ALREADY_OWNED', 'У вас уже есть сообщество');
  if (pending) throw new AppError(409, 'COMMUNITY_REQUEST_PENDING', 'У вас уже есть активная заявка');
  if (slugExists) throw new AppError(409, 'SLUG_TAKEN', 'Такой адрес сообщества уже занят');
  return prisma.communityRequest.create({ data: { userId, ...input } });
}

export function getMyCommunityRequests(userId) {
  return prisma.communityRequest.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
}

export async function updateOwnCommunity(userId, input) {
  const community = await prisma.community.findUnique({ where: { ownerUserId: userId } });
  if (!community) throw new AppError(404, 'OWNED_COMMUNITY_NOT_FOUND', 'У вас нет сообщества');
  return prisma.community.update({ where: { id: community.id }, data: input });
}
