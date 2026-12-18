CREATE TYPE "FeaturedBlockType" AS ENUM ('ARTIST90', 'TRACK90', 'ALBUM90', 'CONCERT90');

CREATE TABLE "community_requests" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "CommunityType" NOT NULL,
    "requestedName" TEXT NOT NULL,
    "requestedSlug" TEXT NOT NULL,
    "description" TEXT,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "reviewedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    CONSTRAINT "community_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "featured_blocks" (
    "id" UUID NOT NULL,
    "type" "FeaturedBlockType" NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "imagePath" TEXT NOT NULL,
    "imageAlt" TEXT NOT NULL,
    "imagePosition" TEXT,
    "variant" TEXT,
    "updatedBy" UUID NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "featured_blocks_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "community_requests_userId_status_idx" ON "community_requests"("userId", "status");
CREATE INDEX "community_requests_status_createdAt_idx" ON "community_requests"("status", "createdAt");
CREATE UNIQUE INDEX "featured_blocks_type_key" ON "featured_blocks"("type");
CREATE INDEX "featured_blocks_updatedBy_idx" ON "featured_blocks"("updatedBy");

ALTER TABLE "community_requests" ADD CONSTRAINT "community_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "community_requests" ADD CONSTRAINT "community_requests_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "featured_blocks" ADD CONSTRAINT "featured_blocks_updatedBy_fkey" FOREIGN KEY ("updatedBy") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
