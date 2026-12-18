CREATE TABLE "rss_sources" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "url" VARCHAR(2048) NOT NULL,
    CONSTRAINT "rss_sources_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "rss_sources_url_key" ON "rss_sources"("url");

ALTER TABLE "posts"
    ADD COLUMN "rssSourceId" UUID,
    ADD COLUMN "rssItemKey" CHAR(64),
    ADD CONSTRAINT "posts_rss_fields_check" CHECK (
        ("rssSourceId" IS NULL AND "rssItemKey" IS NULL)
        OR ("rssSourceId" IS NOT NULL AND "rssItemKey" IS NOT NULL AND "sourceUrl" IS NOT NULL)
    ),
    ADD CONSTRAINT "posts_rssSourceId_fkey" FOREIGN KEY ("rssSourceId") REFERENCES "rss_sources"("id")
        ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "posts_rssSourceId_rssItemKey_key" ON "posts"("rssSourceId", "rssItemKey");
CREATE INDEX "bookmarks_userId_createdAt_postId_idx" ON "bookmarks"("userId", "createdAt", "postId");
