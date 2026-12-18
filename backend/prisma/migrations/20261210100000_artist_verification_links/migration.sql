CREATE TABLE "artist_verification_links" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "verificationId" UUID NOT NULL,
  "platform" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "artist_verification_links_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "artist_verification_links_verificationId_platform_url_key"
  ON "artist_verification_links"("verificationId", "platform", "url");
CREATE INDEX "artist_verification_links_verificationId_sortOrder_idx"
  ON "artist_verification_links"("verificationId", "sortOrder");
ALTER TABLE "artist_verification_links"
  ADD CONSTRAINT "artist_verification_links_verificationId_fkey"
  FOREIGN KEY ("verificationId") REFERENCES "artist_verifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
