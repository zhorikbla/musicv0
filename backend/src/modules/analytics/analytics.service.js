import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

// One event per message UUID; no user ID, IP address, device or cookie is stored.
// The caller supplies a new random UUID for each opening and reuses it on retry.
export async function recordRead(postId, eventId, authenticated) {
  return prisma.$transaction(async tx => {
    const post = await tx.post.findFirst({
      where: { id: postId, moderationState: 'VISIBLE', publishedAt: { lte: new Date() } },
      select: { id: true },
    });
    if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Публикация не найдена');
    const insertion = await tx.postRead.createMany({
      data: [{ id: eventId, postId, authenticated }],
      skipDuplicates: true,
    });
    const readCount = await tx.postRead.count({ where: { postId } });
    return { recorded: insertion.count === 1, readCount };
  });
}

// Admin-only rolling period; count openings, not unique human readers.
export async function readAnalytics(days) {
  const end = new Date();
  const start = new Date(end.getTime() - days * 86400000);
  const where = { createdAt: { gte: start, lte: end } };
  const [audiences, top] = await Promise.all([
    prisma.postRead.groupBy({ by: ['authenticated'], where, _count: { _all: true } }),
    prisma.postRead.groupBy({
      by: ['postId'], where, _count: { postId: true },
      orderBy: [{ _count: { postId: 'desc' } }, { postId: 'asc' }], take: 10,
    }),
  ]);
  const posts = top.length ? await prisma.post.findMany({
    where: { id: { in: top.map(item => item.postId) } },
    select: { id: true, title: true, category: true },
  }) : [];
  const byId = new Map(posts.map(post => [post.id, post]));
  const authenticated = audiences.find(item => item.authenticated)?._count._all || 0;
  const guest = audiences.find(item => !item.authenticated)?._count._all || 0;
  return {
    days, start, end, total: authenticated + guest, authenticated, guest,
    topPosts: top.flatMap(item => {
      const post = byId.get(item.postId);
      return post ? [{ ...post, count: item._count.postId }] : [];
    }),
  };
}
