import bcrypt from 'bcrypt';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

const profileInclude = {
  artist: { select: { id: true, name: true, slug: true, isVerified: true } },
  ownedCommunity: { select: { id: true, name: true, slug: true, type: true, description: true, avatarPath: true, coverPath: true } },
  artistSubscriptions: { include: { artist: { select: { id: true, name: true, slug: true, avatarPath: true } } } },
  communitySubscriptions: { include: { community: { select: { id: true, name: true, slug: true, avatarPath: true } } } },
  bookmarks: {
    include: { post: { select: { id: true, title: true, category: true, publishedAt: true } } },
    orderBy: { createdAt: 'desc' },
  },
  eventAttendances: {
    include: { event: { select: { id: true, slug: true, title: true, startsAt: true, eventStatus: true, posterPath: true } } },
    orderBy: { updatedAt: 'desc' },
  },
};

export async function getProfile(userId) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, include: profileInclude });
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

export async function updateProfile(userId, input) {
  try {
    await prisma.user.update({ where: { id: userId }, data: input });
  } catch (error) {
    if (error.code === 'P2002') throw new AppError(409, 'USERNAME_TAKEN', 'Этот username уже занят');
    throw error;
  }
  return getProfile(userId);
}

export async function changePassword(userId, input) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!await bcrypt.compare(input.currentPassword, user.passwordHash)) {
    throw new AppError(400, 'INVALID_CURRENT_PASSWORD', 'Текущий пароль указан неверно');
  }
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(input.newPassword, 12) } });
}
