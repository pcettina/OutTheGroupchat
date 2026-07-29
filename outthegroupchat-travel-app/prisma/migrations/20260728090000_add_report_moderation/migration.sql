-- Backfill: the Report model and its three enums shipped with Day 6 (Trust &
-- Safety II) in prisma/schema.prisma, but no migration was ever written for
-- them. On a fresh `prisma migrate deploy` the "Report" table simply would not
-- exist and every reporting route would 500. This migration adds the missing
-- DDL so the migration history once again matches the schema. It introduces no
-- new behaviour — the model, the routes, and the Prisma client have been live
-- since Day 6.
--
-- A Report is filed by "reporterId" against either a User or a Meetup, with the
-- target chosen polymorphically via "targetType" plus the nullable
-- "targetUserId"/"targetMeetupId" columns. There is deliberately NO composite
-- unique on those nullable columns (Postgres treats NULLs as distinct, so it
-- would not dedupe); dedupe is enforced at the app layer. Reports cascade from
-- the reporter, the reported user, and the reported meetup.
--
-- Additive + idempotent so production and per-PR Neon branches that already
-- acquired these objects out-of-band (via `db push`) do not fail on re-apply.
-- CREATE TYPE has no IF NOT EXISTS form, so each enum is guarded by a pg_type
-- lookup.

-- ReportReason — why the report was filed
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'ReportReason'
  ) THEN
    CREATE TYPE "ReportReason" AS ENUM ('SPAM', 'HARASSMENT', 'INAPPROPRIATE_CONTENT', 'IMPERSONATION', 'SAFETY_CONCERN', 'OTHER');
  END IF;
END $$;

-- ReportStatus — moderation lifecycle of a report
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'ReportStatus'
  ) THEN
    CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'REVIEWED', 'ACTIONED', 'DISMISSED');
  END IF;
END $$;

-- ReportTargetType — which kind of entity was reported
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'ReportTargetType'
  ) THEN
    CREATE TYPE "ReportTargetType" AS ENUM ('USER', 'MEETUP');
  END IF;
END $$;

-- Report — one row per report filed against a User or a Meetup
CREATE TABLE IF NOT EXISTS "Report" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "targetType" "ReportTargetType" NOT NULL,
    "targetUserId" TEXT,
    "targetMeetupId" TEXT,
    "reason" "ReportReason" NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Report_reporterId_idx" ON "Report"("reporterId");
CREATE INDEX IF NOT EXISTS "Report_targetUserId_idx" ON "Report"("targetUserId");
CREATE INDEX IF NOT EXISTS "Report_targetMeetupId_idx" ON "Report"("targetMeetupId");
CREATE INDEX IF NOT EXISTS "Report_status_idx" ON "Report"("status");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'Report_reporterId_fkey'
      AND conrelid = 'public."Report"'::regclass
  ) THEN
    ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey"
      FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'Report_targetUserId_fkey'
      AND conrelid = 'public."Report"'::regclass
  ) THEN
    ALTER TABLE "Report" ADD CONSTRAINT "Report_targetUserId_fkey"
      FOREIGN KEY ("targetUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'Report_targetMeetupId_fkey'
      AND conrelid = 'public."Report"'::regclass
  ) THEN
    ALTER TABLE "Report" ADD CONSTRAINT "Report_targetMeetupId_fkey"
      FOREIGN KEY ("targetMeetupId") REFERENCES "Meetup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
