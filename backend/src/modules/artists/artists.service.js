import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { clampLimit } from '../../utils/validation.js';
import { eventInclude, postInclude, serializeEvent, serializePost } from '../../utils/serializers.js';

export async function listArtists(query) {
  const limit = clampLimit(query.limit, 30, 50);
  const artists = await prisma.artist.findMany({
    where: query.q ? { name: { contains: query.q, mode: 'insensitive' } } : undefined,
    orderBy: { name: 'asc' },
    take: limit,
    select: { id: true, name: true, slug: true, bio: true, avatarPath: true, coverPath: true, isVerified: true, _count: { select: { subscriptions: true, authoredPosts: true, mentionedPosts: true } } },
  });
  return artists;
}

export async function getArtist(slug, viewerId) {
  const artist = await prisma.artist.findUnique({
    where: { slug },
    include: {
      links: { orderBy: { sortOrder: 'asc' } },
      subscriptions: viewerId ? { where: { userId: viewerId } } : false,
      authoredPosts: { where: { moderationState: 'VISIBLE' }, orderBy: { publishedAt: 'desc' }, take: 20, include: postInclude },
      mentionedPosts: { where: { post: { moderationState: 'VISIBLE' } }, orderBy: { post: { publishedAt: 'desc' } }, take: 20, include: { post: { include: postInclude } } },
      events: { where: { event: { moderationStatus: 'APPROVED' } }, orderBy: { event: { startsAt: 'asc' } }, take: 20, include: { event: { include: eventInclude } } },
      _count: { select: { subscriptions: true } },
    },
  });
  if (!artist) throw new AppError(404, 'ARTIST_NOT_FOUND', 'Артист не найден');
  return {
    id: artist.id, name: artist.name, slug: artist.slug, bio: artist.bio, avatarPath: artist.avatarPath, coverPath: artist.coverPath,
    isVerified: artist.isVerified, links: artist.links, followers: artist._count.subscriptions,
    subscribed: Boolean(artist.subscriptions?.length),
    posts: artist.authoredPosts.map((post) => serializePost(post, viewerId)),
    mentions: artist.mentionedPosts.filter(({ post }) => post.artistAuthorId !== artist.id).map(({ post }) => serializePost(post, viewerId)),
    events: artist.events.map(({ event }) => serializeEvent(event, viewerId)),
  };
}

export async function createVerification(userId, input) {
  const [user, pending] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, include: { artist: true } }),
    prisma.artistVerification.findFirst({ where: { userId, status: 'PENDING' } }),
  ]);
  if (user.artist) throw new AppError(409, 'ARTIST_ALREADY_LINKED', 'К аккаунту уже привязан артист');
  if (pending) throw new AppError(409, 'VERIFICATION_PENDING', 'У вас уже есть активная заявка');
  if (input.artistId) {
    const artist = await prisma.artist.findUnique({ where: { id: input.artistId } });
    if (!artist || artist.userId) throw new AppError(400, 'ARTIST_UNAVAILABLE', 'Этот артист недоступен для привязки');
  }
  return prisma.$transaction(async (transaction) => {
    const request = await transaction.artistVerification.create({
      data: {
        userId, artistId: input.artistId, requestedName: input.requestedName, bio: input.bio,
        links: { create: input.links.map((link, sortOrder) => ({ ...link, sortOrder })) },
      },
      include: { links: { orderBy: { sortOrder: 'asc' } } },
    });
    return request;
  });
}

export function getMyVerifications(userId) {
  return prisma.artistVerification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, include: { artist: true, links: { orderBy: { sortOrder: 'asc' } } } });
}
