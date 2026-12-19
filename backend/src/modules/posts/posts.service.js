import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { afterCursor, paginate } from '../../utils/pagination.js';
import { postIncludeForViewer, serializePost } from '../../utils/serializers.js';

const DEFAULT_REACTIONS = ['Завоз', 'Некстап', 'Мимо'];

async function authorDataForUser(user, author) {
  if (author.type === 'ADMIN') {
    if (user.role !== 'ADMIN') throw new AppError(403, 'AUTHOR_FORBIDDEN', 'Нельзя публиковать от администратора');
    return { adminAuthorId: user.id };
  }
  if (author.type === 'ARTIST') {
    const artist = await prisma.artist.findUnique({ where: { id: author.id } });
    if (!artist || (!artist.isVerified && user.role !== 'ADMIN') || (artist.userId !== user.id && user.role !== 'ADMIN')) {
      throw new AppError(403, 'AUTHOR_FORBIDDEN', 'Нет права публиковать от этого артиста');
    }
    return { artistAuthorId: artist.id };
  }
  const community = await prisma.community.findUnique({ where: { id: author.id } });
  if (!community || (community.ownerUserId !== user.id && user.role !== 'ADMIN')) {
    throw new AppError(403, 'AUTHOR_FORBIDDEN', 'Нет права публиковать от этого сообщества');
  }
  return { communityAuthorId: community.id };
}

async function assertMentionedArtists(ids) {
  const uniqueIds = [...new Set(ids)];
  const count = await prisma.artist.count({ where: { id: { in: uniqueIds } } });
  if (count !== uniqueIds.length) throw new AppError(400, 'UNKNOWN_ARTIST', 'Один из отмеченных артистов не найден');
  return uniqueIds;
}

function canManagePost(user, post) {
  return post.adminAuthorId === user.id
    || post.artistAuthor?.userId === user.id
    || post.communityAuthor?.ownerUserId === user.id;
}

function visiblePosts() {
  return { moderationState: 'VISIBLE', publishedAt: { lte: new Date() } };
}

export async function listPosts(query, viewer) {
  const { limit, mode, category, cursor } = query;
  if (mode === 'fan' && !viewer) throw new AppError(401, 'AUTH_REQUIRED', 'Для FAN MODE необходимо войти');
  let fanWhere;
  if (mode === 'fan') {
    const [artistSubscriptions, communitySubscriptions] = await Promise.all([
      prisma.artistSubscription.findMany({ where: { userId: viewer.id }, select: { artistId: true } }),
      prisma.communitySubscription.findMany({ where: { userId: viewer.id }, select: { communityId: true } }),
    ]);
    const artistIds = artistSubscriptions.map((item) => item.artistId);
    const communityIds = communitySubscriptions.map((item) => item.communityId);
    fanWhere = { OR: [
      { artistAuthorId: { in: artistIds } },
      { communityAuthorId: { in: communityIds } },
      { mentionedArtists: { some: { artistId: { in: artistIds } } } },
    ] };
  }
  const posts = await prisma.post.findMany({
    where: {
      ...visiblePosts(),
      ...(category ? { category } : {}),
      AND: [afterCursor(cursor, 'publishedAt', 'id')],
      ...(fanWhere || {}),
    },
    include: postIncludeForViewer(viewer?.id),
    orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
  });
  return paginate(posts, limit, 'publishedAt', 'id', (post) => serializePost(post, viewer?.id));
}

export async function getPost(id, viewer) {
  const post = await prisma.post.findUnique({ where: { id }, include: postIncludeForViewer(viewer?.id) });
  if (!post || (viewer?.role !== 'ADMIN' && (post.moderationState === 'HIDDEN' || post.publishedAt > new Date()))) throw new AppError(404, 'POST_NOT_FOUND', 'Публикация не найдена');
  return serializePost(post, viewer?.id);
}

export async function createPost(user, input) {
  const [authorData, mentionedArtistIds] = await Promise.all([authorDataForUser(user, input.author), assertMentionedArtists(input.mentionedArtistIds)]);
  const reactionLabels = input.reactionLabels?.length ? [...new Set(input.reactionLabels)] : DEFAULT_REACTIONS;
  return prisma.$transaction(async (transaction) => {
    const post = await transaction.post.create({
      data: {
        category: input.category, title: input.title, body: input.body, sourceUrl: input.sourceUrl, eventUrl: input.eventUrl,
        ...authorData,
        media: { create: input.media.map((media, sortOrder) => ({ ...media, sortOrder })) },
        mentionedArtists: { create: mentionedArtistIds.map((artistId) => ({ artistId })) },
        reactionOptions: { create: reactionLabels.map((label, sortOrder) => ({ label, sortOrder, isDefault: !input.reactionLabels?.length })) },
      },
      include: postIncludeForViewer(user.id),
    });
    return serializePost(post, user.id);
  });
}

export async function updatePost(user, id, input) {
  const existing = await prisma.post.findUnique({ where: { id }, include: { artistAuthor: true, communityAuthor: true } });
  if (!existing) throw new AppError(404, 'POST_NOT_FOUND', 'Публикация не найдена');
  if (!canManagePost(user, existing) && user.role !== 'ADMIN') throw new AppError(403, 'POST_FORBIDDEN', 'Нет права редактировать публикацию');
  const mentionedArtistIds = input.mentionedArtistIds ? await assertMentionedArtists(input.mentionedArtistIds) : null;
  return prisma.$transaction(async (transaction) => {
    if (input.media) {
      await transaction.postMedia.deleteMany({ where: { postId: id } });
      await transaction.postMedia.createMany({ data: input.media.map((media, sortOrder) => ({ postId: id, ...media, sortOrder })) });
    }
    if (mentionedArtistIds) {
      await transaction.postArtist.deleteMany({ where: { postId: id } });
      if (mentionedArtistIds.length) await transaction.postArtist.createMany({ data: mentionedArtistIds.map((artistId) => ({ postId: id, artistId })) });
    }
    const { media, mentionedArtistIds: ignoredMentions, ...data } = input;
    const post = await transaction.post.update({ where: { id }, data, include: postIncludeForViewer(user.id) });
    return serializePost(post, user.id);
  });
}

export async function deleteOwnPost(user, id) {
  const post = await prisma.post.findUnique({ where: { id }, include: { artistAuthor: true, communityAuthor: true } });
  if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Публикация не найдена');
  if (!canManagePost(user, post)) throw new AppError(403, 'POST_FORBIDDEN', 'Удалять публикацию может только её автор');
  if (post.moderationState === 'HIDDEN') throw new AppError(409, 'POST_MODERATED', 'Скрытую модератором публикацию нельзя удалить');
  await prisma.post.delete({ where: { id } });
}

export async function setReaction(userId, postId, optionId) {
  const option = await prisma.reactionOption.findFirst({ where: { id: optionId, postId, isRemoved: false } });
  if (!option) throw new AppError(400, 'REACTION_OPTION_INVALID', 'Вариант реакции недоступен');
  return prisma.reaction.upsert({ where: { postId_userId: { postId, userId } }, update: { optionId }, create: { postId, userId, optionId } });
}

export function removeReaction(userId, postId) {
  return prisma.reaction.deleteMany({ where: { userId, postId } });
}

export async function setBookmark(userId, postId, bookmarked) {
  if (!bookmarked) return prisma.bookmark.deleteMany({ where: { userId, postId } });
  return prisma.$transaction(async (transaction) => {
    const post = await transaction.post.findFirst({ where: { id: postId, ...visiblePosts() }, select: { id: true } });
    if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Публикация не найдена');
    return transaction.bookmark.createMany({ data: [{ userId, postId }], skipDuplicates: true });
  });
}

export async function getBookmarks(user, { cursor, limit }) {
  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: user.id, post: visiblePosts(), ...afterCursor(cursor, 'createdAt', 'postId') },
    include: { post: { include: postIncludeForViewer(user.id) } },
    orderBy: [{ createdAt: 'desc' }, { postId: 'desc' }],
    take: limit + 1,
  });
  return paginate(bookmarks, limit, 'createdAt', 'postId', ({ post, createdAt }) => ({
    ...serializePost(post, user.id), bookmarkedAt: createdAt,
  }));
}

export async function getAvailableAuthors(user) {
  const [artist, community] = await Promise.all([
    prisma.artist.findUnique({ where: { userId: user.id }, select: { id: true, name: true, slug: true, isVerified: true } }),
    prisma.community.findUnique({ where: { ownerUserId: user.id }, select: { id: true, name: true, slug: true, type: true } }),
  ]);
  return [
    ...(user.role === 'ADMIN' ? [{ type: 'ADMIN', id: null, name: 'MUSNEWS' }] : []),
    ...(artist?.isVerified ? [{ type: 'ARTIST', id: artist.id, name: artist.name }] : []),
    ...(community ? [{ type: 'COMMUNITY', id: community.id, name: community.name }] : []),
  ];
}
