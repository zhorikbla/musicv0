CREATE TABLE "post_reads" (
    "id" UUID NOT NULL,
    "postId" UUID NOT NULL,
    "authenticated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_reads_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "post_reads_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "post_reads_createdAt_postId_idx" ON "post_reads"("createdAt", "postId");
CREATE INDEX "post_reads_postId_idx" ON "post_reads"("postId");
