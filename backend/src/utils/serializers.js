const categoryLabels = { NEWS: 'Новости', RELEASE: 'Релизы', ANNOUNCEMENT: 'Анонсы' };

export function serializePost(post, viewerId = null) {
  const author = post.artistAuthor?.name || post.communityAuthor?.name || post.adminAuthor?.username || 'MUSNEWS';
  const activeOptions = post.reactionOptions?.filter((option) => !option.isRemoved) || [];
  const viewerReaction = post.reactions?.find((reaction) => reaction.userId === viewerId) || null;
  return {
    id: post.id,
    category: post.category,
    author,
    authorEntity: post.artistAuthor
      ? { id: post.artistAuthor.slug, databaseId: post.artistAuthor.id, type: 'Артист', title: post.artistAuthor.name }
      : post.communityAuthor
        ? { id: post.communityAuthor.slug, databaseId: post.communityAuthor.id, type: 'Сообщество', title: post.communityAuthor.name }
        : null,
    verified: Boolean(post.artistAuthor?.isVerified || post.adminAuthorId),
    title: post.title,
    body: post.body,
    sourceUrl: post.sourceUrl,
    rssSource: post.rssSource ? { id: post.rssSource.id, name: post.rssSource.name } : null,
    eventUrl: post.eventUrl,
    publishedAt: post.publishedAt,
    time: `${post.publishedAt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'Europe/Moscow' })} · ${categoryLabels[post.category]}`,
    moderationState: post.moderationState,
    moderationReason: post.moderationReason,
    media: (post.media || []).map((media) => ({ id: media.id, type: media.type, path: media.path, mimeType: media.mimeType, sortOrder: media.sortOrder })),
    image: post.media?.find((media) => media.type === 'IMAGE')?.path || null,
    imageAlt: post.title,
    mentions: (post.mentionedArtists || []).map(({ artist }) => ({ id: artist.slug, databaseId: artist.id, type: 'Артист', title: artist.name })),
    followTargets: [author, ...(post.mentionedArtists || []).map(({ artist }) => artist.name)],
    reactions: activeOptions.map((option) => ({ id: option.id, label: option.label, count: option._count?.reactions ?? option.reactions?.length ?? 0 })),
    reactionsEditedByAdmin: Boolean(post.reactionOptions?.some((option) => option.isRemoved)),
    viewerReactionOptionId: viewerReaction?.optionId || null,
    bookmarked: Boolean(post.bookmarks?.some((bookmark) => bookmark.userId === viewerId)),
  };
}

export function serializeEvent(event, viewerId = null, viewerRole = null) {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    description: event.description,
    date: event.startsAt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }),
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue.name,
    venueId: event.venue.id,
    address: event.venue.address,
    city: event.city.name,
    citySlug: event.city.slug,
    age: event.ageRestriction || '18+',
    image: event.posterPath,
    imageAlt: `Афиша ${event.title}`,
    coordinates: [Number(event.venue.longitude), Number(event.venue.latitude)],
    ticketUrl: event.ticketUrl,
    priceMin: event.priceMin === null ? null : Number(event.priceMin),
    priceMax: event.priceMax === null ? null : Number(event.priceMax),
    moderationStatus: event.moderationStatus,
    eventStatus: event.eventStatus,
    artists: (event.artists || []).map(({ artist, isHeadliner }) => ({ id: artist.id, slug: artist.slug, name: artist.name, isHeadliner })),
    attendance: event.attendances?.find((item) => item.userId === viewerId)?.status || null,
    subscribed: Boolean(event.subscriptions?.some((item) => item.userId === viewerId)),
    canManage: Boolean(viewerId && (viewerRole === 'ADMIN' || event.adminOwnerId === viewerId || event.artistOwner?.userId === viewerId || event.communityOwner?.ownerUserId === viewerId)),
  };
}

export const postInclude = {
  rssSource: { select: { id: true, name: true } },
  artistAuthor: true,
  communityAuthor: true,
  adminAuthor: { select: { id: true, username: true } },
  media: { orderBy: { sortOrder: 'asc' } },
  mentionedArtists: { include: { artist: true } },
  reactionOptions: { orderBy: { sortOrder: 'asc' }, include: { _count: { select: { reactions: true } } } },
  reactions: true,
  bookmarks: true,
};

// Keep aggregate reaction counts, but fetch only the current viewer's relations.
export function postIncludeForViewer(viewerId) {
  return {
    ...postInclude,
    reactions: viewerId ? { where: { userId: viewerId }, select: { userId: true, optionId: true } } : false,
    bookmarks: viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false,
  };
}

export const eventInclude = {
  city: true,
  venue: true,
  artistOwner: { select: { userId: true } },
  communityOwner: { select: { ownerUserId: true } },
  artists: { orderBy: { sortOrder: 'asc' }, include: { artist: true } },
  attendances: true,
  subscriptions: true,
};
