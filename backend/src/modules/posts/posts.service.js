import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { afterCursor, paginate } from '../../utils/pagination.js';

const authorFields = { id: true, name: true, slug: true };

function visiblePosts() {
  return { moderationState: 'VISIBLE', publishedAt: { lte: new Date() } };
}

function postRelations(userId) {
  return {
    artistAuthor: { select: { ...authorFields, isVerified: true } },
    communityAuthor: { select: authorFields },
    rssSource: { select: { id: true, name: true } },
    media: { orderBy: { sortOrder: 'asc' }, select: { type: true, path: true } },
    mentionedArtists: { select: { artist: { select: authorFields } } },
    reactionOptions: {
      where: { isRemoved: false },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, label: true, _count: { select: { reactions: true } } },
    },
    ...(userId && {
      bookmarks: { where: { userId }, select: { postId: true } },
      reactions: { where: { userId, option: { isRemoved: false } }, select: { optionId: true } },
    }),
  };
}

function serializePost(post) {
  let author = { type: 'ADMIN', name: 'MUSNEWS' };
  if (post.artistAuthor) author = { type: 'ARTIST', ...post.artistAuthor };
  if (post.communityAuthor) author = { type: 'COMMUNITY', ...post.communityAuthor };
  return {
    id: post.id,
    category: post.category,
    title: post.title,
    body: post.body,
    sourceUrl: post.sourceUrl,
    rssSource: post.rssSource,
    eventUrl: post.eventUrl,
    publishedAt: post.publishedAt,
    author,
    media: post.media,
    mentionedArtists: post.mentionedArtists.map(({ artist }) => artist),
    reactions: post.reactionOptions.map(({ id, label, _count }) => ({ id, label, count: _count.reactions })),
    reactionOptionId: post.reactions?.[0]?.optionId ?? null,
    bookmarked: Boolean(post.bookmarks?.length),
  };
}

function postNotFound() {
  return new AppError(404, 'POST_NOT_FOUND', 'Публикация не найдена');
}

export async function listPosts({ mode, category, cursor, limit }, userId) {
  const where = { ...visiblePosts(), AND: [afterCursor(cursor, 'publishedAt', 'id')] };
  if (category) where.category = category;
  if (mode === 'fan') {
    if (!userId) throw new AppError(401, 'AUTH_REQUIRED', 'Необходимо войти в аккаунт');
    const subscribed = { subscriptions: { some: { userId } } };
    where.OR = [
      { artistAuthor: subscribed },
      { communityAuthor: subscribed },
      { mentionedArtists: { some: { artist: subscribed } } },
    ];
  }
  const posts = await prisma.post.findMany({
    where,
    include: postRelations(userId),
    orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
  });
  return paginate(posts, limit, 'publishedAt', 'id', serializePost);
}

export async function getPost(id, userId) {
  const post = await prisma.post.findUnique({ where: { id, ...visiblePosts() }, include: postRelations(userId) });
  if (!post) throw postNotFound();
  return serializePost(post);
}

export async function listBookmarks(userId, { cursor, limit }) {
  const rows = await prisma.bookmark.findMany({
    where: { userId, post: visiblePosts(), ...afterCursor(cursor, 'createdAt', 'postId') },
    include: { post: { include: postRelations(userId) } },
    orderBy: [{ createdAt: 'desc' }, { postId: 'desc' }],
    take: limit + 1,
  });
  return paginate(rows, limit, 'createdAt', 'postId', ({ post, createdAt }) => ({
    ...serializePost(post), bookmarkedAt: createdAt,
  }));
}

export async function addBookmark(userId, postId) {
  await prisma.$transaction(async (transaction) => {
    const post = await transaction.post.findUnique({ where: { id: postId, ...visiblePosts() }, select: { id: true } });
    if (!post) throw postNotFound();
    await transaction.bookmark.createMany({ data: [{ userId, postId }], skipDuplicates: true });
  });
}

export async function removeBookmark(userId, postId) {
  await prisma.bookmark.deleteMany({ where: { userId, postId } });
}
