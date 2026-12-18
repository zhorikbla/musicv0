import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ids = {
  admin: '10000000-0000-4000-8000-000000000001',
  listener: '10000000-0000-4000-8000-000000000002',
  artistUser: '10000000-0000-4000-8000-000000000003',
  newsOwner: '10000000-0000-4000-8000-000000000004',
  venueOwner: '10000000-0000-4000-8000-000000000005',
  labelOwner: '10000000-0000-4000-8000-000000000006',
  fanOwner: '10000000-0000-4000-8000-000000000007',
  artistLinked: '20000000-0000-4000-8000-000000000001',
  artistUnlinked: '20000000-0000-4000-8000-000000000002',
  artistLildrughill: '20000000-0000-4000-8000-000000000003',
  artist9mice: '20000000-0000-4000-8000-000000000004',
  artistKaiAngel: '20000000-0000-4000-8000-000000000005',
  communityNews: '30000000-0000-4000-8000-000000000001',
  communityVenue: '30000000-0000-4000-8000-000000000002',
  communityLabel: '30000000-0000-4000-8000-000000000003',
  communityFan: '30000000-0000-4000-8000-000000000004',
  moscow: '40000000-0000-4000-8000-000000000001',
  petersburg: '40000000-0000-4000-8000-000000000002',
  venueMoscow: '41000000-0000-4000-8000-000000000001',
  venuePetersburg: '41000000-0000-4000-8000-000000000002',
  venueSixseven: '41000000-0000-4000-8000-000000000003',
  venueVinovnica: '41000000-0000-4000-8000-000000000004',
  postNews: '50000000-0000-4000-8000-000000000001',
  postRelease: '50000000-0000-4000-8000-000000000002',
  postAnnouncement: '50000000-0000-4000-8000-000000000003',
  postHidden: '50000000-0000-4000-8000-000000000004',
  eventScheduled: '60000000-0000-4000-8000-000000000001',
  eventPostponed: '60000000-0000-4000-8000-000000000002',
  eventCancelled: '60000000-0000-4000-8000-000000000003',
  eventCompleted: '60000000-0000-4000-8000-000000000004',
  eventCardinparis: '60000000-0000-4000-8000-000000000005',
  trackLinked: '70000000-0000-4000-8000-000000000001',
  trackExternal: '70000000-0000-4000-8000-000000000002',
  albumLinked: '71000000-0000-4000-8000-000000000001',
  albumExternal: '71000000-0000-4000-8000-000000000002',
  chartTracks: '80000000-0000-4000-8000-000000000001',
  chartAlbums: '80000000-0000-4000-8000-000000000002',
  communityRequest: '92000000-0000-4000-8000-000000000001',
};

const fixedDate = (value) => new Date(value);

async function seedUsers(passwordHash, adminHash = passwordHash) {
  const users = [
    { id: ids.admin, username: 'admin', email: 'admin@musnews.local', role: 'ADMIN', theme: 'DARK', bio: 'Администратор демонстрационного стенда.' },
    { id: ids.listener, username: 'listener', email: 'listener@musnews.local', role: 'USER', theme: 'LIGHT', bio: 'Слушатель с подписками для проверки FAN MODE.' },
    { id: ids.artistUser, username: 'sever', email: 'artist@musnews.local', role: 'USER', theme: 'DARK', bio: 'Аккаунт верифицированного артиста.' },
    { id: ids.newsOwner, username: 'pulse_owner', email: 'pulse@musnews.local', role: 'USER', theme: 'LIGHT' },
    { id: ids.venueOwner, username: 'port_owner', email: 'port@musnews.local', role: 'USER', theme: 'DARK' },
    { id: ids.labelOwner, username: 'label_owner', email: 'label@musnews.local', role: 'USER', theme: 'DARK' },
    { id: ids.fanOwner, username: 'fan_owner', email: 'fan@musnews.local', role: 'USER', theme: 'LIGHT' },
  ];

  for (const user of users) {
    const hash = user.role === "ADMIN" ? adminHash : passwordHash;
    await prisma.user.upsert({
      where: { id: user.id },
      update: { ...user, passwordHash: hash },
      create: { ...user, passwordHash: hash },
    });
  }
}

async function seedArtistsAndCommunities() {
  await prisma.artist.upsert({
    where: { id: ids.artistLinked },
    update: {
      userId: ids.artistUser,
      name: 'Scally Milano',
      slug: 'scally-milano',
      bio: null,
      avatarPath: '/media/albums/scally-milano-emotions.jpg',
      coverPath: '/media/albums/scally-milano-emotions.jpg',
      isVerified: true,
    },
    create: {
      id: ids.artistLinked,
      userId: ids.artistUser,
      name: 'Scally Milano',
      slug: 'scally-milano',
      bio: null,
      avatarPath: '/media/albums/scally-milano-emotions.jpg',
      coverPath: '/media/albums/scally-milano-emotions.jpg',
      isVerified: true,
    },
  });

  await prisma.artist.upsert({
    where: { id: ids.artistUnlinked },
    update: {
      name: 'cardinparis',
      slug: 'cardinparis',
      bio: null,
      avatarPath: '/media/events/cardinparis-moscow-29-november.jpg',
      isVerified: false,
    },
    create: {
      id: ids.artistUnlinked,
      name: 'cardinparis',
      slug: 'cardinparis',
      bio: null,
      avatarPath: '/media/events/cardinparis-moscow-29-november.jpg',
      isVerified: false,
    },
  });

  const additionalArtists = [
    { id: ids.artistLildrughill, name: 'LILDRUGHILL', slug: 'lildrughill', avatarPath: '/media/events/lildrughill-sixseven-27-november.jpg', isVerified: true },
    { id: ids.artist9mice, name: '9mice', slug: '9mice', avatarPath: '/media/artists/9mice-photo.jpg', isVerified: true },
    { id: ids.artistKaiAngel, name: 'Kai Angel', slug: 'kai-angel', avatarPath: '/media/artists/kai-angel.jpg', isVerified: true },
  ];
  for (const artist of additionalArtists) {
    await prisma.artist.upsert({ where: { id: artist.id }, update: artist, create: artist });
  }

  const communities = [
    { id: ids.communityNews, ownerUserId: ids.newsOwner, type: 'FAN_PUBLIC', name: 'Шмани Саунд', slug: 'shmani-sound', description: 'Фан-паблик LILDRUGHILL.' },
    { id: ids.communityVenue, ownerUserId: ids.venueOwner, type: 'FAN_PUBLIC', name: 'Вайпер Ворлд', slug: 'viper-world', description: 'Фан-паблик VIPERR.' },
    { id: ids.communityLabel, ownerUserId: ids.labelOwner, type: 'FAN_PUBLIC', name: 'Аутизм Генг', slug: 'autism-gang', description: 'Фан-паблик cardinparis.' },
    { id: ids.communityFan, ownerUserId: ids.fanOwner, type: 'NEWS_OUTLET', name: 'Пульс Сцены', slug: 'puls-stseny', description: 'Музыкальное издание.' },
  ];

  for (const community of communities) {
    await prisma.community.upsert({
      where: { id: community.id },
      update: { ...community, avatarPath: '/media/communities/demo-community.svg' },
      create: { ...community, avatarPath: '/media/communities/demo-community.svg' },
    });
  }

  await prisma.artistLink.upsert({
    where: {
      artistId_platform_url: {
        artistId: ids.artistLinked,
        platform: 'Streaming',
        url: 'https://example.com/scally-milano',
      },
    },
    update: { sortOrder: 0 },
    create: {
      artistId: ids.artistLinked,
      platform: 'Streaming',
      url: 'https://example.com/scally-milano',
      sortOrder: 0,
    },
  });

  await prisma.artistVerification.upsert({
    where: { id: '21000000-0000-4000-8000-000000000001' },
    update: {
      artistId: ids.artistLinked,
      status: 'APPROVED',
      reviewedBy: ids.admin,
      reviewedAt: fixedDate('2026-11-15T12:00:00.000Z'),
    },
    create: {
      id: '21000000-0000-4000-8000-000000000001',
      userId: ids.artistUser,
      artistId: ids.artistLinked,
      requestedName: 'Scally Milano',
      bio: null,
      status: 'APPROVED',
      reviewedBy: ids.admin,
      reviewedAt: fixedDate('2026-11-15T12:00:00.000Z'),
    },
  });

  await prisma.artistSubscription.upsert({
    where: { userId_artistId: { userId: ids.listener, artistId: ids.artistLinked } },
    update: {},
    create: { userId: ids.listener, artistId: ids.artistLinked },
  });
  await prisma.communitySubscription.upsert({
    where: { userId_communityId: { userId: ids.listener, communityId: ids.communityNews } },
    update: {},
    create: { userId: ids.listener, communityId: ids.communityNews },
  });
}

async function upsertPost(post, optionLabels, isDefault = false) {
  await prisma.post.upsert({
    where: { id: post.id },
    update: post,
    create: post,
  });

  for (const [index, label] of optionLabels.entries()) {
    await prisma.reactionOption.upsert({
      where: { postId_sortOrder: { postId: post.id, sortOrder: index } },
      update: { label, isDefault },
      create: {
        postId: post.id,
        label,
        sortOrder: index,
        isDefault,
      },
    });
  }
}

async function seedPosts() {
  await upsertPost({
    id: ids.postNews,
    category: 'ANNOUNCEMENT',
    title: 'LILDRUGHILL в SIXSEVEN',
    body: 'Сохраняем афишу клубного выступления и дату.',
    sourceUrl: null,
    communityAuthorId: ids.communityNews,
    publishedAt: fixedDate('2026-12-04T19:00:00.000Z'),
  }, ['Иду', 'Сохранить']);

  await upsertPost({
    id: ids.postRelease,
    category: 'RELEASE',
    title: 'Scally Milano выпустил альбом «Эмоции»',
    body: 'Новый альбом российского рэпера и его главная обложка недели.',
    artistAuthorId: ids.artistLinked,
    publishedAt: fixedDate('2026-12-02T18:00:00.000Z'),
  }, ['На повторе', 'Разобрали', 'Мимо']);

  await upsertPost({
    id: ids.postAnnouncement,
    category: 'ANNOUNCEMENT',
    title: 'Три московские клубные афиши',
    body: 'echotypes, LILDRUGHILL и cardinparis — три даты в одной подборке.',
    eventUrl: '/events',
    adminAuthorId: ids.admin,
    publishedAt: fixedDate('2026-12-03T09:30:00.000Z'),
  }, ['Иду', 'Хочу', 'Ждём']);

  await upsertPost({
    id: ids.postHidden,
    category: 'NEWS',
    title: 'Скрытая демонстрационная публикация',
    body: 'Эта запись нужна для проверки административной модерации.',
    communityAuthorId: ids.communityFan,
    publishedAt: fixedDate('2026-11-28T15:00:00.000Z'),
    moderationState: 'HIDDEN',
    moderationReason: 'Демонстрация мягкого удаления',
    moderatedBy: ids.admin,
    moderatedAt: fixedDate('2026-11-29T10:00:00.000Z'),
  }, ['Огонь', 'В закладки', 'Обсудим'], true);

  const homepagePosts = [
    {
      post: { id: '50000000-0000-4000-8000-000000000010', category: 'NEWS', title: 'VIPERR снова в центре внимания', body: 'Следим за новыми совместными появлениями Kai Angel и 9mice.', communityAuthorId: ids.communityVenue, publishedAt: fixedDate('2026-12-05T11:00:00.000Z') },
      reactions: ['Ждём', 'Наконец-то'],
      mediaPath: '/media/artists/kai-angel.jpg',
      mentionedArtistIds: [ids.artistKaiAngel, ids.artist9mice],
    },
    {
      post: { id: '50000000-0000-4000-8000-000000000011', category: 'ANNOUNCEMENT', title: 'cardinparis — Москва', body: 'Love Is a Fetish Tour: московская дата и афиша.', communityAuthorId: ids.communityLabel, publishedAt: fixedDate('2026-12-04T20:00:00.000Z') },
      reactions: ['Буду', 'Любовь'],
      mediaPath: '/media/events/cardinparis-moscow-29-november.jpg',
      mentionedArtistIds: [ids.artistUnlinked],
    },
    {
      post: { id: '50000000-0000-4000-8000-000000000012', category: 'NEWS', title: 'Kai Angel: новый визуальный период', body: 'Один кадр — без лишних объяснений.', artistAuthorId: ids.artistKaiAngel, publishedAt: fixedDate('2026-12-04T15:00:00.000Z') },
      reactions: ['Сильно', 'Стиль'],
      mediaPath: '/media/artists/kai-angel.jpg',
      mentionedArtistIds: [],
    },
    {
      post: { id: '50000000-0000-4000-8000-000000000013', category: 'NEWS', title: 'Новый образ 9mice разделил слушателей', body: 'Фанаты обсуждают новый визуальный образ артиста.', artistAuthorId: ids.artist9mice, publishedAt: fixedDate('2026-12-04T12:00:00.000Z') },
      reactions: ['Идёт', 'Главное музыка'],
      mediaPath: '/media/artists/9mice-photo.jpg',
      mentionedArtistIds: [],
    },
  ];

  for (const [postIndex, item] of homepagePosts.entries()) {
    await upsertPost(item.post, item.reactions);
    await prisma.postMedia.upsert({
      where: { postId_sortOrder: { postId: item.post.id, sortOrder: 0 } },
      update: { path: item.mediaPath, type: 'IMAGE', mimeType: 'image/jpeg' },
      create: {
        id: `51000000-0000-4000-8000-${String(postIndex + 10).padStart(12, '0')}`,
        postId: item.post.id,
        path: item.mediaPath,
        type: 'IMAGE',
        mimeType: 'image/jpeg',
        sortOrder: 0,
      },
    });
    for (const artistId of item.mentionedArtistIds) {
      await prisma.postArtist.upsert({
        where: { postId_artistId: { postId: item.post.id, artistId } },
        update: {},
        create: { postId: item.post.id, artistId },
      });
    }
  }

  await prisma.postArtist.upsert({
    where: { postId_artistId: { postId: ids.postNews, artistId: ids.artistLildrughill } },
    update: {},
    create: { postId: ids.postNews, artistId: ids.artistLildrughill },
  });

  await prisma.postArtist.upsert({
    where: { postId_artistId: { postId: ids.postAnnouncement, artistId: ids.artistLinked } },
    update: {},
    create: { postId: ids.postAnnouncement, artistId: ids.artistLinked },
  });
  await prisma.postMedia.upsert({
    where: { postId_sortOrder: { postId: ids.postRelease, sortOrder: 0 } },
    update: { path: '/media/albums/scally-milano-emotions.jpg', type: 'IMAGE', mimeType: 'image/jpeg' },
    create: {
      id: '51000000-0000-4000-8000-000000000001',
      postId: ids.postRelease,
      path: '/media/albums/scally-milano-emotions.jpg',
      type: 'IMAGE',
      mimeType: 'image/jpeg',
      sortOrder: 0,
    },
  });
  await prisma.postMedia.upsert({
    where: { postId_sortOrder: { postId: ids.postNews, sortOrder: 0 } },
    update: { path: '/media/events/lildrughill-sixseven-27-november.jpg', type: 'IMAGE', mimeType: 'image/jpeg' },
    create: {
      id: '51000000-0000-4000-8000-000000000002',
      postId: ids.postNews,
      path: '/media/events/lildrughill-sixseven-27-november.jpg',
      type: 'IMAGE',
      mimeType: 'image/jpeg',
      sortOrder: 0,
    },
  });

  const releaseOption = await prisma.reactionOption.findUniqueOrThrow({
    where: { postId_sortOrder: { postId: ids.postRelease, sortOrder: 0 } },
  });
  await prisma.reaction.upsert({
    where: { postId_userId: { postId: ids.postRelease, userId: ids.listener } },
    update: { optionId: releaseOption.id },
    create: { postId: ids.postRelease, optionId: releaseOption.id, userId: ids.listener },
  });
  await prisma.bookmark.upsert({
    where: { userId_postId: { userId: ids.listener, postId: ids.postNews } },
    update: {},
    create: { userId: ids.listener, postId: ids.postNews },
  });
}

async function seedPlacesAndEvents() {
  await prisma.city.upsert({ where: { id: ids.moscow }, update: { name: 'Москва', slug: 'moskva' }, create: { id: ids.moscow, name: 'Москва', slug: 'moskva' } });
  await prisma.city.upsert({ where: { id: ids.petersburg }, update: { name: 'Санкт-Петербург', slug: 'sankt-peterburg' }, create: { id: ids.petersburg, name: 'Санкт-Петербург', slug: 'sankt-peterburg' } });

  await prisma.venue.upsert({
    where: { id: ids.venueMoscow },
    update: { cityId: ids.moscow, name: 'fābula HQ', slug: 'fabula-hq', address: 'Москва, Самокатная ул., 4, стр. 1', latitude: '55.755600', longitude: '37.678800' },
    create: { id: ids.venueMoscow, cityId: ids.moscow, name: 'fābula HQ', slug: 'fabula-hq', address: 'Москва, Самокатная ул., 4, стр. 1', latitude: '55.755600', longitude: '37.678800' },
  });
  await prisma.venue.upsert({
    where: { id: ids.venuePetersburg },
    update: { cityId: ids.petersburg, communityId: ids.communityVenue, name: 'Порт 90', slug: 'port-90-spb', address: 'Санкт-Петербург, Кожевенная линия, 40', latitude: '59.929145', longitude: '30.243461' },
    create: { id: ids.venuePetersburg, cityId: ids.petersburg, communityId: ids.communityVenue, name: 'Порт 90', slug: 'port-90-spb', address: 'Санкт-Петербург, Кожевенная линия, 40', latitude: '59.929145', longitude: '30.243461' },
  });

  await prisma.venue.upsert({
    where: { id: ids.venueSixseven },
    update: { cityId: ids.moscow, name: 'SIXSEVEN', slug: 'sixseven', address: 'Москва, Бутырская ул., 46, стр. 1', latitude: '55.809700', longitude: '37.586400' },
    create: { id: ids.venueSixseven, cityId: ids.moscow, name: 'SIXSEVEN', slug: 'sixseven', address: 'Москва, Бутырская ул., 46, стр. 1', latitude: '55.809700', longitude: '37.586400' },
  });
  await prisma.venue.upsert({
    where: { id: ids.venueVinovnica },
    update: { cityId: ids.moscow, name: 'Виновница', slug: 'vinovnica', address: 'Москва', latitude: '55.764200', longitude: '37.611800' },
    create: { id: ids.venueVinovnica, cityId: ids.moscow, name: 'Виновница', slug: 'vinovnica', address: 'Москва', latitude: '55.764200', longitude: '37.611800' },
  });

  const events = [
    { id: ids.eventScheduled, title: 'echotypes', slug: 'echotypes-fabula', description: 'Клубная вечеринка в fābula HQ.', posterPath: '/media/events/echotypes-fabula-11-december.jpg', startsAt: fixedDate('2026-12-11T16:00:00.000Z'), cityId: ids.moscow, venueId: ids.venueMoscow, ticketUrl: 'https://afisha.yandex.ru/moscow/party/echotypes-wiluji-x-matveykin-x-atc', ageRestriction: '16+ / после 23:00 — 18+', moderationStatus: 'APPROVED', eventStatus: 'SCHEDULED', artistOwnerId: null, communityOwnerId: null, adminOwnerId: ids.admin, approvedBy: ids.admin, participantArtistId: ids.artistKaiAngel },
    { id: ids.eventPostponed, title: 'Шум у залива', slug: 'shum-u-zaliva', description: 'Демонстрационное перенесённое мероприятие.', posterPath: '/media/events/demo-event.svg', startsAt: fixedDate('2027-02-14T16:00:00.000Z'), cityId: ids.petersburg, venueId: ids.venuePetersburg, priceMin: '1500', ticketUrl: 'https://example.com/tickets/bay-noise', moderationStatus: 'APPROVED', eventStatus: 'POSTPONED', communityOwnerId: ids.communityVenue, approvedBy: ids.admin },
    { id: ids.eventCancelled, title: 'Лейбл-шоу', slug: 'label-show-cancelled', description: 'Демонстрационное отменённое мероприятие.', startsAt: fixedDate('2026-12-20T17:00:00.000Z'), cityId: ids.moscow, venueId: ids.venueMoscow, priceMin: '2000', ticketUrl: 'https://example.com/tickets/label-show', moderationStatus: 'APPROVED', eventStatus: 'CANCELLED', communityOwnerId: ids.communityLabel, approvedBy: ids.admin },
    { id: ids.eventCompleted, title: 'LILDRUGHILL', slug: 'lildrughill-sixseven', description: 'Клубное выступление LILDRUGHILL.', posterPath: '/media/events/lildrughill-sixseven-27-november.jpg', startsAt: fixedDate('2026-11-27T00:30:00.000Z'), cityId: ids.moscow, venueId: ids.venueSixseven, ticketUrl: 'https://sixseven.moscow/tpost/15txp582k1-lildrughill', ageRestriction: '18+', moderationStatus: 'APPROVED', eventStatus: 'COMPLETED', artistOwnerId: ids.artistLildrughill, communityOwnerId: null, adminOwnerId: null, approvedBy: ids.admin, participantArtistId: ids.artistLildrughill },
    { id: ids.eventCardinparis, title: 'cardinparis', slug: 'cardinparis-vinovnica', description: 'Love Is a Fetish Tour, Москва.', posterPath: '/media/events/cardinparis-moscow-29-november.jpg', startsAt: fixedDate('2026-11-29T19:00:00.000Z'), cityId: ids.moscow, venueId: ids.venueVinovnica, ticketUrl: 'https://example.com/events/cardinparis', ageRestriction: '16+', moderationStatus: 'APPROVED', eventStatus: 'COMPLETED', artistOwnerId: ids.artistUnlinked, approvedBy: ids.admin, participantArtistId: ids.artistUnlinked },
  ];

  for (const event of events) {
    const { participantArtistId = ids.artistLinked, ...eventData } = event;
    await prisma.event.upsert({ where: { id: event.id }, update: eventData, create: eventData });
    await prisma.eventArtist.upsert({
      where: { eventId_artistId: { eventId: event.id, artistId: participantArtistId } },
      update: { isHeadliner: true, sortOrder: 0 },
      create: { eventId: event.id, artistId: participantArtistId, isHeadliner: true, sortOrder: 0 },
    });
  }

  await prisma.eventAttendance.upsert({
    where: { userId_eventId: { userId: ids.listener, eventId: ids.eventScheduled } },
    update: { status: 'GOING' },
    create: { userId: ids.listener, eventId: ids.eventScheduled, status: 'GOING' },
  });
  await prisma.eventAttendance.upsert({
    where: { userId_eventId: { userId: ids.listener, eventId: ids.eventCompleted } },
    update: { status: 'ATTENDED' },
    create: { userId: ids.listener, eventId: ids.eventCompleted, status: 'ATTENDED' },
  });
  await prisma.eventSubscription.upsert({
    where: { userId_eventId: { userId: ids.listener, eventId: ids.eventScheduled } },
    update: {},
    create: { userId: ids.listener, eventId: ids.eventScheduled },
  });
}

async function seedMusicAndCharts() {
  const tracks = [
    { id: ids.trackLinked, title: 'Вирт', artistId: ids.artistLinked, artistName: 'Scally Milano feat. cardinparis', coverPath: '/media/albums/scally-milano-emotions.jpg', platformUrl: 'https://example.com/music/virt' },
    { id: ids.trackExternal, title: 'Радиоволна', artistName: 'Внешний артист', coverPath: '/media/tracks/demo-track.svg', platformUrl: 'https://example.com/music/radiowave' },
  ];
  const albums = [
    { id: ids.albumLinked, title: 'NITROUS', artistId: null, artistName: 'Don Toliver', coverPath: '/media/albums/don-toliver-nitrous.jpg', platformUrl: 'https://example.com/music/nitrous', releaseDate: fixedDate('2026-12-04T00:00:00.000Z') },
    { id: ids.albumExternal, title: 'Параллельные линии', artistName: 'Городской хор', coverPath: '/media/albums/demo-album.svg', platformUrl: 'https://example.com/music/lines', releaseDate: fixedDate('2026-11-12T00:00:00.000Z') },
  ];
  for (const track of tracks) await prisma.track.upsert({ where: { id: track.id }, update: track, create: track });
  for (const album of albums) await prisma.album.upsert({ where: { id: album.id }, update: album, create: album });

  const charts = [
    { id: ids.chartTracks, type: 'TRACKS', title: 'Трек недели', sourceName: 'MusNews', sourceUrl: null, updatedBy: ids.admin },
    { id: ids.chartAlbums, type: 'ALBUMS', title: 'Альбом недели', sourceName: 'MusNews', sourceUrl: null, updatedBy: ids.admin },
  ];
  for (const chart of charts) await prisma.chart.upsert({ where: { id: chart.id }, update: chart, create: chart });

  const entries = [
    { id: '81000000-0000-4000-8000-000000000001', chartId: ids.chartTracks, position: 1, itemType: 'TRACK', trackId: ids.trackLinked, platformUrl: 'https://example.com/music/neon' },
    { id: '81000000-0000-4000-8000-000000000002', chartId: ids.chartTracks, position: 2, itemType: 'TRACK', trackId: ids.trackExternal, platformUrl: 'https://example.com/music/radiowave' },
    { id: '81000000-0000-4000-8000-000000000003', chartId: ids.chartAlbums, position: 1, itemType: 'ALBUM', albumId: ids.albumLinked, platformUrl: 'https://example.com/music/louder' },
    { id: '81000000-0000-4000-8000-000000000004', chartId: ids.chartAlbums, position: 2, itemType: 'ALBUM', albumId: ids.albumExternal, platformUrl: 'https://example.com/music/lines' },
  ];
  for (const entry of entries) await prisma.chartEntry.upsert({ where: { id: entry.id }, update: entry, create: entry });
}

async function seedSystemData() {
  await prisma.notification.upsert({
    where: { id: '90000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '90000000-0000-4000-8000-000000000001',
      userId: ids.listener,
      type: 'EVENT_REMINDER',
      title: 'Скоро концерт',
      body: 'Демонстрационное напоминание о событии «Ночная сцена: Москва».',
      entityType: 'EVENT',
      entityId: ids.eventScheduled,
    },
  });
  await prisma.adminAction.upsert({
    where: { id: '91000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '91000000-0000-4000-8000-000000000001',
      adminUserId: ids.admin,
      action: 'POST_HIDDEN',
      targetType: 'POST',
      targetId: ids.postHidden,
      details: { reason: 'Демонстрация мягкого удаления', demo: true },
    },
  });

  await prisma.communityRequest.upsert({
    where: { id: ids.communityRequest },
    update: {},
    create: {
      id: ids.communityRequest,
      userId: ids.listener,
      type: 'MUSIC_COLLECTIVE',
      requestedName: 'Нулевая Волна',
      requestedSlug: 'nulevaya-volna',
      description: 'Демонстрационная заявка на музыкальное объединение.',
    },
  });

  const featuredBlocks = [
    { type: 'ARTIST90', title: 'KAI ANGEL', subtitle: 'артист недели', imagePath: '/media/artists/kai-angel.jpg', imageAlt: 'Kai Angel', imagePosition: 'center 28%', variant: null },
    { type: 'TRACK90', title: 'Вирт', subtitle: 'Scally Milano feat. cardinparis', imagePath: '/media/albums/scally-milano-emotions.jpg', imageAlt: 'Обложка трека недели', imagePosition: 'center', variant: 'compact' },
    { type: 'ALBUM90', title: 'NITROUS', subtitle: 'Don Toliver', imagePath: '/media/albums/don-toliver-nitrous.jpg', imageAlt: 'Обложка альбома NITROUS', imagePosition: 'center', variant: null },
    { type: 'CONCERT90', title: 'echotypes', subtitle: '11 декабря · fābula HQ', imagePath: '/media/events/echotypes-fabula-11-december.jpg', imageAlt: 'Афиша echotypes', imagePosition: 'center', variant: null },
  ];
  for (const [index, block] of featuredBlocks.entries()) {
    await prisma.featuredBlock.upsert({
      where: { type: block.type },
      update: { ...block, updatedBy: ids.admin },
      create: { id: `93000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`, ...block, updatedBy: ids.admin },
    });
  }
}

async function main() {
  const password = process.env.DEMO_SEED_PASSWORD || 'MusNewsDemo2026!';
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || password;
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.DEMO_ADMIN_PASSWORD || adminPassword === password || password.length < 20 || adminPassword.length < 20 || Buffer.byteLength(password) > 72 || Buffer.byteLength(adminPassword) > 72) throw new Error('Production demo seed requires distinct strong DEMO_SEED_PASSWORD and DEMO_ADMIN_PASSWORD (20+ characters, max 72 bytes).');
    if (await prisma.user.count()) throw new Error('Production demo seed is allowed only on an empty users table.');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const adminHash = adminPassword === password ? passwordHash : await bcrypt.hash(adminPassword, 10);
  await seedUsers(passwordHash, adminHash);
  await seedArtistsAndCommunities();
  await seedPosts();
  await seedPlacesAndEvents();
  await seedMusicAndCharts();
  await seedSystemData();
  console.log('MusNews demo seed completed. Re-running is safe.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
