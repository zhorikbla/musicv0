CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'BLOCKED');
CREATE TYPE "Theme" AS ENUM ('LIGHT', 'DARK');
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "CommunityType" AS ENUM ('NEWS_OUTLET', 'FAN_PUBLIC', 'VENUE', 'MUSIC_COLLECTIVE', 'LABEL', 'EVENT_ORGANIZER');
CREATE TYPE "PostCategory" AS ENUM ('NEWS', 'RELEASE', 'ANNOUNCEMENT');
CREATE TYPE "PostModerationState" AS ENUM ('VISIBLE', 'HIDDEN');
CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO');
CREATE TYPE "EventModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "EventStatus" AS ENUM ('SCHEDULED', 'POSTPONED', 'CANCELLED', 'COMPLETED');
CREATE TYPE "AttendanceStatus" AS ENUM ('INTERESTED', 'GOING', 'ATTENDED');
CREATE TYPE "Currency" AS ENUM ('RUB');
CREATE TYPE "ChartType" AS ENUM ('TRACKS', 'ALBUMS', 'EDITORIAL');
CREATE TYPE "ChartItemType" AS ENUM ('TRACK', 'ALBUM');

CREATE TABLE "users" (
  "id" UUID NOT NULL,
  "username" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "UserRole" NOT NULL DEFAULT 'USER',
  "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "bio" TEXT,
  "avatarPath" TEXT,
  "theme" "Theme" NOT NULL DEFAULT 'DARK',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "artists" (
  "id" UUID NOT NULL,
  "userId" UUID,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "bio" TEXT,
  "avatarPath" TEXT,
  "coverPath" TEXT,
  "isVerified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "artists_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "artist_verifications" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "artistId" UUID,
  "requestedName" TEXT NOT NULL,
  "bio" TEXT,
  "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
  "rejectionReason" TEXT,
  "reviewedBy" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "artist_verifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "artist_links" (
  "id" UUID NOT NULL,
  "artistId" UUID NOT NULL,
  "platform" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "artist_links_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "communities" (
  "id" UUID NOT NULL,
  "ownerUserId" UUID NOT NULL,
  "type" "CommunityType" NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "avatarPath" TEXT,
  "coverPath" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "communities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "artist_subscriptions" (
  "userId" UUID NOT NULL,
  "artistId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "artist_subscriptions_pkey" PRIMARY KEY ("userId", "artistId")
);

CREATE TABLE "community_subscriptions" (
  "userId" UUID NOT NULL,
  "communityId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "community_subscriptions_pkey" PRIMARY KEY ("userId", "communityId")
);

CREATE TABLE "posts" (
  "id" UUID NOT NULL,
  "category" "PostCategory" NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "sourceUrl" TEXT,
  "eventUrl" TEXT,
  "artistAuthorId" UUID,
  "communityAuthorId" UUID,
  "adminAuthorId" UUID,
  "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "moderationState" "PostModerationState" NOT NULL DEFAULT 'VISIBLE',
  "moderationReason" TEXT,
  "moderatedBy" UUID,
  "moderatedAt" TIMESTAMP(3),
  CONSTRAINT "posts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "posts_exactly_one_author_check" CHECK (num_nonnulls("artistAuthorId", "communityAuthorId", "adminAuthorId") = 1)
);

CREATE TABLE "post_media" (
  "id" UUID NOT NULL,
  "postId" UUID NOT NULL,
  "type" "MediaType" NOT NULL,
  "path" TEXT NOT NULL,
  "mimeType" TEXT,
  "sizeBytes" BIGINT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "post_media_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "post_media_static_path_check" CHECK ("path" LIKE '/media/%' AND "path" NOT LIKE '%..%')
);

CREATE TABLE "post_artists" (
  "postId" UUID NOT NULL,
  "artistId" UUID NOT NULL,
  CONSTRAINT "post_artists_pkey" PRIMARY KEY ("postId", "artistId")
);

CREATE TABLE "reaction_options" (
  "id" UUID NOT NULL,
  "postId" UUID NOT NULL,
  "label" VARCHAR(25) NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "isRemoved" BOOLEAN NOT NULL DEFAULT false,
  "removedAt" TIMESTAMP(3),
  "removedBy" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reaction_options_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "reaction_options_nonempty_label_check" CHECK (length(btrim("label")) > 0)
);

CREATE TABLE "reactions" (
  "id" UUID NOT NULL,
  "postId" UUID NOT NULL,
  "optionId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "reactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "bookmarks" (
  "userId" UUID NOT NULL,
  "postId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("userId", "postId")
);

CREATE TABLE "cities" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "venues" (
  "id" UUID NOT NULL,
  "cityId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "latitude" DECIMAL(9,6) NOT NULL,
  "longitude" DECIMAL(9,6) NOT NULL,
  "communityId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "venues_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "venues_coordinates_check" CHECK ("latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180)
);

CREATE TABLE "events" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "posterPath" TEXT,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3),
  "cityId" UUID NOT NULL,
  "venueId" UUID NOT NULL,
  "priceMin" DECIMAL(10,2),
  "priceMax" DECIMAL(10,2),
  "currency" "Currency" NOT NULL DEFAULT 'RUB',
  "ticketUrl" TEXT NOT NULL,
  "moderationStatus" "EventModerationStatus" NOT NULL DEFAULT 'PENDING',
  "eventStatus" "EventStatus" NOT NULL DEFAULT 'SCHEDULED',
  "artistOwnerId" UUID,
  "communityOwnerId" UUID,
  "adminOwnerId" UUID,
  "rejectionReason" TEXT,
  "approvedBy" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "events_exactly_one_owner_check" CHECK (num_nonnulls("artistOwnerId", "communityOwnerId", "adminOwnerId") = 1),
  CONSTRAINT "events_dates_check" CHECK ("endsAt" IS NULL OR "endsAt" >= "startsAt"),
  CONSTRAINT "events_prices_check" CHECK (("priceMin" IS NULL OR "priceMin" >= 0) AND ("priceMax" IS NULL OR "priceMax" >= 0) AND ("priceMin" IS NULL OR "priceMax" IS NULL OR "priceMax" >= "priceMin")),
  CONSTRAINT "events_poster_static_path_check" CHECK ("posterPath" IS NULL OR ("posterPath" LIKE '/media/%' AND "posterPath" NOT LIKE '%..%'))
);

CREATE TABLE "event_artists" (
  "eventId" UUID NOT NULL,
  "artistId" UUID NOT NULL,
  "isHeadliner" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "event_artists_pkey" PRIMARY KEY ("eventId", "artistId")
);

CREATE TABLE "event_attendances" (
  "userId" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "status" "AttendanceStatus" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "event_attendances_pkey" PRIMARY KEY ("userId", "eventId")
);

CREATE TABLE "event_subscriptions" (
  "userId" UUID NOT NULL,
  "eventId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_subscriptions_pkey" PRIMARY KEY ("userId", "eventId")
);

CREATE TABLE "tracks" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "artistId" UUID,
  "artistName" TEXT NOT NULL,
  "coverPath" TEXT,
  "platformUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "tracks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "albums" (
  "id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "artistId" UUID,
  "artistName" TEXT NOT NULL,
  "coverPath" TEXT,
  "platformUrl" TEXT,
  "releaseDate" DATE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "albums_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "charts" (
  "id" UUID NOT NULL,
  "type" "ChartType" NOT NULL,
  "title" TEXT NOT NULL,
  "sourceName" TEXT,
  "sourceUrl" TEXT,
  "updatedBy" UUID NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "charts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "chart_entries" (
  "id" UUID NOT NULL,
  "chartId" UUID NOT NULL,
  "position" INTEGER NOT NULL,
  "itemType" "ChartItemType" NOT NULL,
  "trackId" UUID,
  "albumId" UUID,
  "note" TEXT,
  "platformUrl" TEXT,
  CONSTRAINT "chart_entries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "chart_entries_item_check" CHECK (("itemType" = 'TRACK' AND "trackId" IS NOT NULL AND "albumId" IS NULL) OR ("itemType" = 'ALBUM' AND "albumId" IS NOT NULL AND "trackId" IS NULL)),
  CONSTRAINT "chart_entries_position_check" CHECK ("position" > 0)
);

CREATE TABLE "notifications" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "entityType" TEXT,
  "entityId" UUID,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "admin_actions" (
  "id" UUID NOT NULL,
  "adminUserId" UUID NOT NULL,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" UUID NOT NULL,
  "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_actions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "artists_userId_key" ON "artists"("userId");
CREATE UNIQUE INDEX "artists_slug_key" ON "artists"("slug");
CREATE INDEX "artists_name_idx" ON "artists"("name");
CREATE INDEX "artist_verifications_userId_status_idx" ON "artist_verifications"("userId", "status");
CREATE INDEX "artist_verifications_status_createdAt_idx" ON "artist_verifications"("status", "createdAt");
CREATE UNIQUE INDEX "artist_verifications_one_pending_per_user_key" ON "artist_verifications"("userId") WHERE "status" = 'PENDING';
CREATE INDEX "artist_links_artistId_sortOrder_idx" ON "artist_links"("artistId", "sortOrder");
CREATE UNIQUE INDEX "artist_links_artistId_platform_url_key" ON "artist_links"("artistId", "platform", "url");
CREATE UNIQUE INDEX "communities_ownerUserId_key" ON "communities"("ownerUserId");
CREATE UNIQUE INDEX "communities_slug_key" ON "communities"("slug");
CREATE INDEX "communities_name_idx" ON "communities"("name");
CREATE INDEX "artist_subscriptions_artistId_idx" ON "artist_subscriptions"("artistId");
CREATE INDEX "community_subscriptions_communityId_idx" ON "community_subscriptions"("communityId");
CREATE INDEX "posts_publishedAt_idx" ON "posts"("publishedAt");
CREATE INDEX "posts_category_publishedAt_idx" ON "posts"("category", "publishedAt");
CREATE INDEX "posts_moderationState_publishedAt_idx" ON "posts"("moderationState", "publishedAt");
CREATE INDEX "posts_artistAuthorId_idx" ON "posts"("artistAuthorId");
CREATE INDEX "posts_communityAuthorId_idx" ON "posts"("communityAuthorId");
CREATE INDEX "posts_adminAuthorId_idx" ON "posts"("adminAuthorId");
CREATE INDEX "post_media_postId_type_idx" ON "post_media"("postId", "type");
CREATE UNIQUE INDEX "post_media_postId_sortOrder_key" ON "post_media"("postId", "sortOrder");
CREATE INDEX "post_artists_artistId_idx" ON "post_artists"("artistId");
CREATE INDEX "reaction_options_postId_isRemoved_idx" ON "reaction_options"("postId", "isRemoved");
CREATE UNIQUE INDEX "reaction_options_postId_sortOrder_key" ON "reaction_options"("postId", "sortOrder");
CREATE INDEX "reactions_optionId_idx" ON "reactions"("optionId");
CREATE INDEX "reactions_userId_idx" ON "reactions"("userId");
CREATE UNIQUE INDEX "reactions_postId_userId_key" ON "reactions"("postId", "userId");
CREATE INDEX "bookmarks_postId_idx" ON "bookmarks"("postId");
CREATE UNIQUE INDEX "cities_name_key" ON "cities"("name");
CREATE UNIQUE INDEX "cities_slug_key" ON "cities"("slug");
CREATE UNIQUE INDEX "venues_slug_key" ON "venues"("slug");
CREATE INDEX "venues_cityId_idx" ON "venues"("cityId");
CREATE INDEX "venues_communityId_idx" ON "venues"("communityId");
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");
CREATE INDEX "events_startsAt_idx" ON "events"("startsAt");
CREATE INDEX "events_cityId_startsAt_idx" ON "events"("cityId", "startsAt");
CREATE INDEX "events_venueId_startsAt_idx" ON "events"("venueId", "startsAt");
CREATE INDEX "events_moderationStatus_startsAt_idx" ON "events"("moderationStatus", "startsAt");
CREATE INDEX "events_artistOwnerId_idx" ON "events"("artistOwnerId");
CREATE INDEX "events_communityOwnerId_idx" ON "events"("communityOwnerId");
CREATE INDEX "events_adminOwnerId_idx" ON "events"("adminOwnerId");
CREATE INDEX "event_artists_artistId_idx" ON "event_artists"("artistId");
CREATE INDEX "event_attendances_eventId_status_idx" ON "event_attendances"("eventId", "status");
CREATE INDEX "event_subscriptions_eventId_idx" ON "event_subscriptions"("eventId");
CREATE INDEX "tracks_artistId_idx" ON "tracks"("artistId");
CREATE INDEX "albums_artistId_idx" ON "albums"("artistId");
CREATE UNIQUE INDEX "charts_type_key" ON "charts"("type");
CREATE INDEX "charts_updatedBy_idx" ON "charts"("updatedBy");
CREATE INDEX "chart_entries_trackId_idx" ON "chart_entries"("trackId");
CREATE INDEX "chart_entries_albumId_idx" ON "chart_entries"("albumId");
CREATE UNIQUE INDEX "chart_entries_chartId_position_key" ON "chart_entries"("chartId", "position");
CREATE INDEX "notifications_userId_readAt_createdAt_idx" ON "notifications"("userId", "readAt", "createdAt");
CREATE INDEX "admin_actions_adminUserId_createdAt_idx" ON "admin_actions"("adminUserId", "createdAt");
CREATE INDEX "admin_actions_targetType_targetId_idx" ON "admin_actions"("targetType", "targetId");

ALTER TABLE "artists" ADD CONSTRAINT "artists_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "artist_verifications" ADD CONSTRAINT "artist_verifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "artist_verifications" ADD CONSTRAINT "artist_verifications_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "artist_verifications" ADD CONSTRAINT "artist_verifications_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "artist_links" ADD CONSTRAINT "artist_links_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "communities" ADD CONSTRAINT "communities_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "artist_subscriptions" ADD CONSTRAINT "artist_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "artist_subscriptions" ADD CONSTRAINT "artist_subscriptions_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "community_subscriptions" ADD CONSTRAINT "community_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "community_subscriptions" ADD CONSTRAINT "community_subscriptions_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "communities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_artistAuthorId_fkey" FOREIGN KEY ("artistAuthorId") REFERENCES "artists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_communityAuthorId_fkey" FOREIGN KEY ("communityAuthorId") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_adminAuthorId_fkey" FOREIGN KEY ("adminAuthorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_moderatedBy_fkey" FOREIGN KEY ("moderatedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "post_media" ADD CONSTRAINT "post_media_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "post_artists" ADD CONSTRAINT "post_artists_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "post_artists" ADD CONSTRAINT "post_artists_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reaction_options" ADD CONSTRAINT "reaction_options_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reaction_options" ADD CONSTRAINT "reaction_options_removedBy_fkey" FOREIGN KEY ("removedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "reaction_options"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reactions" ADD CONSTRAINT "reactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "venues" ADD CONSTRAINT "venues_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "venues" ADD CONSTRAINT "venues_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "venues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_artistOwnerId_fkey" FOREIGN KEY ("artistOwnerId") REFERENCES "artists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_communityOwnerId_fkey" FOREIGN KEY ("communityOwnerId") REFERENCES "communities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_adminOwnerId_fkey" FOREIGN KEY ("adminOwnerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_approvedBy_fkey" FOREIGN KEY ("approvedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "event_artists" ADD CONSTRAINT "event_artists_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_artists" ADD CONSTRAINT "event_artists_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_attendances" ADD CONSTRAINT "event_attendances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_attendances" ADD CONSTRAINT "event_attendances_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_subscriptions" ADD CONSTRAINT "event_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_subscriptions" ADD CONSTRAINT "event_subscriptions_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tracks" ADD CONSTRAINT "tracks_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "albums" ADD CONSTRAINT "albums_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "charts" ADD CONSTRAINT "charts_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "chart_entries" ADD CONSTRAINT "chart_entries_chartId_fkey" FOREIGN KEY ("chartId") REFERENCES "charts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "chart_entries" ADD CONSTRAINT "chart_entries_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "chart_entries" ADD CONSTRAINT "chart_entries_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "albums"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
