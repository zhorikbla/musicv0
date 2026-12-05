DELETE FROM "chart_entries"
WHERE "chartId" IN (SELECT "id" FROM "charts" WHERE "type" = 'EDITORIAL');

DELETE FROM "charts" WHERE "type" = 'EDITORIAL';

ALTER TYPE "ChartType" RENAME TO "ChartType_old";
CREATE TYPE "ChartType" AS ENUM ('TRACKS', 'ALBUMS');
ALTER TABLE "charts"
ALTER COLUMN "type" TYPE "ChartType"
USING ("type"::text::"ChartType");
DROP TYPE "ChartType_old";
