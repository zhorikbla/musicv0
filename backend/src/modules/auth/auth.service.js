import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    status: user.status,
    bio: user.bio,
    avatarPath: user.avatarPath,
    theme: user.theme,
    createdAt: user.createdAt,
    artistSubscriptions: user.artistSubscriptions?.map(({ artist }) => ({ id: artist.id, slug: artist.slug, name: artist.name })) || [],
    communitySubscriptions: user.communitySubscriptions?.map(({ community }) => ({ id: community.id, slug: community.slug, name: community.name })) || [],
    artist: user.artist ? { id: user.artist.id, slug: user.artist.slug, name: user.artist.name, isVerified: user.artist.isVerified } : null,
    ownedCommunity: user.ownedCommunity ? { id: user.ownedCommunity.id, slug: user.ownedCommunity.slug, name: user.ownedCommunity.name, type: user.ownedCommunity.type } : null,
  };
}

function issueToken(user) {
  return jwt.sign(
    { role: user.role },
    env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '7d', issuer: 'musnews-api', audience: 'musnews-web', subject: user.id },
  );
}

export async function registerUser(input) {
  const duplicate = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
    select: { email: true, username: true },
  });
  if (duplicate) {
    const field = duplicate.email === input.email ? 'email' : 'username';
    throw new AppError(409, 'ACCOUNT_EXISTS', 'Пользователь с такими данными уже существует', { field });
  }

  const user = await prisma.user.create({
    data: {
      username: input.username,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, 12),
    },
  });

  return { token: issueToken(user), user: publicUser(user) };
}

export async function loginUser(input) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordMatches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Неверный email или пароль');
  }
  if (user.status !== 'ACTIVE') {
    throw new AppError(403, 'ACCOUNT_BLOCKED', 'Аккаунт заблокирован');
  }
  return { token: issueToken(user), user: publicUser(user) };
}

export async function getCurrentUser(user) {
  const hydratedUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    include: {
      artistSubscriptions: { include: { artist: { select: { id: true, slug: true, name: true } } } },
      communitySubscriptions: { include: { community: { select: { id: true, slug: true, name: true } } } },
      artist: { select: { id: true, slug: true, name: true, isVerified: true } },
      ownedCommunity: { select: { id: true, slug: true, name: true, type: true } },
    },
  });
  return publicUser(hydratedUser);
}
