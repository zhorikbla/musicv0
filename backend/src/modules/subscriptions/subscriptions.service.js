import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

export async function setArtistSubscription(userId, artistId, subscribed) {
  const artist = await prisma.artist.findUnique({ where: { id: artistId }, select: { id: true } });
  if (!artist) throw new AppError(404, 'ARTIST_NOT_FOUND', 'Артист не найден');

  if (subscribed) {
    await prisma.artistSubscription.upsert({
      where: { userId_artistId: { userId, artistId } },
      update: {},
      create: { userId, artistId },
    });
  } else {
    await prisma.artistSubscription.deleteMany({ where: { userId, artistId } });
  }
}

export async function setCommunitySubscription(userId, communityId, subscribed) {
  const community = await prisma.community.findUnique({ where: { id: communityId }, select: { id: true } });
  if (!community) throw new AppError(404, 'COMMUNITY_NOT_FOUND', 'Сообщество не найдено');

  if (subscribed) {
    await prisma.communitySubscription.upsert({
      where: { userId_communityId: { userId, communityId } },
      update: {},
      create: { userId, communityId },
    });
  } else {
    await prisma.communitySubscription.deleteMany({ where: { userId, communityId } });
  }
}
