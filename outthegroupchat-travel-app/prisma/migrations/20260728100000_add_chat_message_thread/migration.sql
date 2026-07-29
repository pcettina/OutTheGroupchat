-- Day 15 (Group Chat): add the MessageThread + Message tables backing per-group
-- chat, plus the MessageThreadScope enum.
--
-- A MessageThread is anchored to exactly one group: SUBCREW threads carry
-- "subCrewId", MEETUP threads carry "meetupId". Both anchor columns are UNIQUE
-- so thread bootstrap ("get or create the thread for this group") is idempotent
-- at the database level. Threads store no membership of their own — read/write
-- access is derived from the anchor group's members, so deleting the anchor
-- cascades into the thread and (transitively) into its messages.
--
-- Message rows cascade from both the thread and the author, and the
-- ("threadId", "createdAt") index backs the newest-first cursor pagination in
-- GET /api/threads/[threadId]/messages.
--
-- Additive + idempotent so per-PR Neon branches that inherited these objects
-- out-of-band do not fail on re-apply. CREATE TYPE has no IF NOT EXISTS form,
-- so the enum is guarded by a pg_type lookup.

-- MessageThreadScope — which kind of group a thread hangs off
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'MessageThreadScope'
  ) THEN
    CREATE TYPE "MessageThreadScope" AS ENUM ('SUBCREW', 'MEETUP');
  END IF;
END $$;

-- MessageThread — one conversation per SubCrew or per Meetup
CREATE TABLE IF NOT EXISTS "MessageThread" (
    "id" TEXT NOT NULL,
    "scope" "MessageThreadScope" NOT NULL,
    "subCrewId" TEXT,
    "meetupId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MessageThread_pkey" PRIMARY KEY ("id")
);

-- Message — one chat message inside a MessageThread
CREATE TABLE IF NOT EXISTS "Message" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "MessageThread_subCrewId_key" ON "MessageThread"("subCrewId");
CREATE UNIQUE INDEX IF NOT EXISTS "MessageThread_meetupId_key" ON "MessageThread"("meetupId");
CREATE INDEX IF NOT EXISTS "MessageThread_scope_idx" ON "MessageThread"("scope");
CREATE INDEX IF NOT EXISTS "Message_threadId_createdAt_idx" ON "Message"("threadId", "createdAt");
CREATE INDEX IF NOT EXISTS "Message_authorId_idx" ON "Message"("authorId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'MessageThread_subCrewId_fkey'
      AND conrelid = 'public."MessageThread"'::regclass
  ) THEN
    ALTER TABLE "MessageThread" ADD CONSTRAINT "MessageThread_subCrewId_fkey"
      FOREIGN KEY ("subCrewId") REFERENCES "SubCrew"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'MessageThread_meetupId_fkey'
      AND conrelid = 'public."MessageThread"'::regclass
  ) THEN
    ALTER TABLE "MessageThread" ADD CONSTRAINT "MessageThread_meetupId_fkey"
      FOREIGN KEY ("meetupId") REFERENCES "Meetup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'Message_threadId_fkey'
      AND conrelid = 'public."Message"'::regclass
  ) THEN
    ALTER TABLE "Message" ADD CONSTRAINT "Message_threadId_fkey"
      FOREIGN KEY ("threadId") REFERENCES "MessageThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'Message_authorId_fkey'
      AND conrelid = 'public."Message"'::regclass
  ) THEN
    ALTER TABLE "Message" ADD CONSTRAINT "Message_authorId_fkey"
      FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
