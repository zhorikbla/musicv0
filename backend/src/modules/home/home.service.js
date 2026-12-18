import { prisma } from '../../config/prisma.js';
import { createAsyncCache } from '../../utils/async-cache.js';

const ARTIST_SLUGS = ['cardinparis', 'lildrughill', 'scally-milano', '9mice', 'kai-angel'];
const COMMUNITY_SLUGS = ['shmani-sound', 'viper-world', 'autism-gang'];
const EVENT_SLUGS = ['echotypes-fabula', 'lildrughill-sixseven', 'cardinparis-vinovnica'];

const categoryLabels = {
  NEWS: 'Новости',
  RELEASE: 'Релизы',
  ANNOUNCEMENT: 'Анонсы',
};

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function mapPost(post) {
  const author = post.artistAuthor?.name || post.communityAuthor?.name || post.rssSource?.name || 'MUSNEWS';
  const media = post.media[0];
  const mentionedNames = post.mentionedArtists.map((mention) => mention.artist.name);

  return {
    id: post.id,
    category: post.category,
    author,
    authorEntity: post.artistAuthor
      ? { id: post.artistAuthor.slug, databaseId: post.artistAuthor.id, type: 'Артист', title: post.artistAuthor.name }
      : post.communityAuthor
        ? { id: post.communityAuthor.slug, databaseId: post.communityAuthor.id, type: 'Сообщество', title: post.communityAuthor.name }
        : null,
    mentions: post.mentionedArtists.map(({ artist }) => ({ id: artist.slug, databaseId: artist.id, type: 'Артист', title: artist.name })),
    verified: Boolean(post.artistAuthor?.isVerified || post.adminAuthorId),
    time: `${post.publishedAt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'Europe/Moscow' })} · ${categoryLabels[post.category]}`,
    title: post.title,
    body: post.body,
    sourceUrl: post.sourceUrl,
    rssSource: post.rssSource || null,
    image: media?.path || null,
    imageAlt: media ? post.title : null,
    imagePosition: 'center',
    imageFit: media?.path?.includes('/events/') ? 'contain' : undefined,
    followTargets: unique([author, ...mentionedNames]),
    reactions: post.reactionOptions
      .filter((option) => !option.isRemoved)
      .map((option) => ({ label: option.label, count: option._count.reactions })),
  };
}

function mapEvent(event) {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    date: event.startsAt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }),
    venue: event.venue.name,
    age: event.ageRestriction || '18+',
    image: event.posterPath,
    imageAlt: `Афиша ${event.title}`,
    coordinates: [Number(event.venue.longitude), Number(event.venue.latitude)],
  };
}

function mapChart(chart) {
  const entry = chart.entries[0];
  const item = entry?.track || entry?.album;
  return {
    id: chart.type === 'TRACKS' ? 'track' : 'album',
    label: chart.type === 'TRACKS' ? 'ТРЕК НЕДЕЛИ' : 'АЛЬБОМ НЕДЕЛИ',
    title: item?.title || chart.title,
    artist: item?.artistName || 'MusNews',
    image: item?.coverPath || '/media/tracks/demo-track.svg',
    imageAlt: item ? `Обложка ${item.title}` : chart.title,
  };
}

const featuredLabels = {
  ARTIST90: 'АРТИСТ90',
  TRACK90: 'ТРЕК90',
  ALBUM90: 'АЛЬБОМ90',
  CONCERT90: 'КОНЦЕРТ90',
};

async function fetchHomeData() {
  const [artists, communities, events, charts, featuredBlocks] = await Promise.all([
    prisma.artist.findMany({
      where: { slug: { in: ARTIST_SLUGS } },
      select: {
        id: true, name: true, slug: true, avatarPath: true,
        _count: { select: { authoredPosts: true, mentionedPosts: true } },
      },
    }),
    prisma.community.findMany({
      where: { slug: { in: COMMUNITY_SLUGS } },
      select: { id: true, name: true, slug: true, description: true, avatarPath: true, _count: { select: { authoredPosts: true } } },
    }),
    prisma.event.findMany({
      where: { slug: { in: EVENT_SLUGS }, moderationStatus: 'APPROVED' },
      include: { venue: true },
      orderBy: { startsAt: 'desc' },
    }),
    prisma.chart.findMany({
      where: { type: { in: ['TRACKS', 'ALBUMS'] } },
      include: {
        entries: {
          where: { position: 1 },
          include: { track: true, album: true },
          take: 1,
        },
      },
    }),
    prisma.featuredBlock.findMany({ orderBy: { type: 'asc' } }),
  ]);

  const artistIds = artists.map((artist) => artist.id);
  const communityIds = communities.map((community) => community.id);
  const posts = await prisma.post.findMany({
    where: {
      moderationState: 'VISIBLE',
      publishedAt: { lte: new Date() },
      OR: [
        { rssSourceId: { not: null } },
        { artistAuthorId: { in: artistIds } },
        { communityAuthorId: { in: communityIds } },
        { mentionedArtists: { some: { artistId: { in: artistIds } } } },
      ],
    },
    include: {
      artistAuthor: true,
      communityAuthor: true,
      rssSource: { select: { id: true, name: true } },
      media: { orderBy: { sortOrder: 'asc' }, take: 3 },
      mentionedArtists: { include: { artist: true } },
      reactionOptions: { orderBy: { sortOrder: 'asc' }, include: { _count: { select: { reactions: true } } } },
    },
    orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
    take: 20,
  });

  const artistCards = artists
    .map((artist) => ({
      id: artist.slug,
      databaseId: artist.id,
      type: 'Артист',
      title: artist.name,
      image: artist.avatarPath,
      posts: Math.min(2, Math.max(1, artist._count.authoredPosts + artist._count.mentionedPosts)),
    }))
    .sort((left, right) => ARTIST_SLUGS.indexOf(left.id) - ARTIST_SLUGS.indexOf(right.id));

  const accents = ['acid', 'ice', 'hot'];
  const communityCards = communities
    .map((community) => ({
      id: community.slug,
      databaseId: community.id,
      type: 'Сообщество',
      title: community.name,
      relation: community.description,
      posts: Math.min(2, Math.max(1, community._count.authoredPosts)),
      accent: accents[COMMUNITY_SLUGS.indexOf(community.slug)] || 'acid',
    }))
    .sort((left, right) => COMMUNITY_SLUGS.indexOf(left.id) - COMMUNITY_SLUGS.indexOf(right.id));

  const eventCards = events.map(mapEvent);
  const searchItems = [
    ...artistCards.map((artist) => ({ id: artist.id, type: artist.type, title: artist.title, meta: 'артист' })),
    ...communityCards.map((community) => ({ id: community.id, type: community.type, title: community.title, meta: community.relation })),
    ...eventCards.map((event) => ({ id: event.id, type: 'Мероприятие', title: event.title, meta: `${event.date} · ${event.venue}` })),
  ];

  return {
    artists: artistCards,
    communities: communityCards,
    events: eventCards,
    posts: posts.map(mapPost),
    searchItems,
    weeklyCharts: charts.map(mapChart).sort((left) => left.id === 'track' ? -1 : 1),
    featured90: featuredBlocks.map((block) => ({
      type: featuredLabels[block.type],
      title: block.title,
      subtitle: block.subtitle,
      imagePath: block.imagePath,
      imageAlt: block.imageAlt,
      imagePosition: block.imagePosition,
      variant: block.variant,
    })),
  };
}


// /home is public and contains no per-user fields. Never cache personalized feeds.
const homeCache = createAsyncCache(fetchHomeData, { ttlMs: 10000 });
export const getCachedHomeData = () => homeCache.get();
export const invalidateHomeCache = () => homeCache.invalidate();
export async function getHomeData() { return (await getCachedHomeData()).data; }
