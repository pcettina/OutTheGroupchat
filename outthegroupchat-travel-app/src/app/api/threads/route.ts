/**
 * @module api/threads
 * @description Group-chat thread bootstrap + inbox (Day 15).
 *
 *   POST — get-or-create the single `MessageThread` anchored to a SubCrew or
 *          Meetup. Idempotent and race-safe: the anchor columns are `@unique`,
 *          so a losing concurrent writer catches `P2002` and re-reads the row
 *          the winner created. Two callers always converge on one `threadId`.
 *   GET  — the caller's chat inbox: every thread whose anchor group they still
 *          belong to, each with a human title and its most recent message.
 *
 * Access is never stored on the thread. It is derived from the anchor group via
 * `@/lib/chat/thread-access`, so leaving a SubCrew or flipping an RSVP to
 * `DECLINED` revokes chat access with no extra bookkeeping — and the same
 * derivation backs both this bootstrap route and the per-thread message route.
 *
 * A caller who is not a member of the group gets a flat 403 whether or not the
 * group (or its thread) exists, so group ids cannot be probed for existence.
 *
 * Author hydration is limited to `{ id, name, image }` — email is never exposed
 * to other members of a chat.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { captureException } from '@/lib/sentry';
import { apiRateLimiter, checkRateLimit, getRateLimitHeaders } from '@/lib/rate-limit';
import { resolveGroupMembership } from '@/lib/chat/thread-access';
import type { Prisma, MessageThreadScope } from '@prisma/client';

/** Public author projection — never includes email. */
const AUTHOR_SELECT = { id: true, name: true, image: true } as const;

/**
 * Last-message projection for the inbox. Mirrors `MESSAGE_SELECT` in
 * `api/threads/[threadId]/messages` so a client can render a preview row and a
 * full message with the same type.
 */
const LAST_MESSAGE_SELECT = {
  id: true,
  threadId: true,
  authorId: true,
  body: true,
  createdAt: true,
  updatedAt: true,
  author: { select: AUTHOR_SELECT },
} as const;

/** Thread projection for POST — the bootstrap response is built from this. */
const THREAD_SELECT = {
  id: true,
  scope: true,
  subCrewId: true,
  meetupId: true,
} as const;

/**
 * Thread projection for GET. The nested anchor selects pull the display label
 * in the same round trip, so listing never issues a follow-up query per thread.
 * A SubCrew is labelled by its Topic's `displayName`; a Meetup by its `title`.
 */
const THREAD_LIST_SELECT = {
  id: true,
  scope: true,
  subCrewId: true,
  meetupId: true,
  createdAt: true,
  subCrew: { select: { topic: { select: { displayName: true } } } },
  meetup: { select: { title: true } },
} as const;

/** Shown when an anchor row is unexpectedly missing its label. */
const FALLBACK_TITLE = 'Group chat';

/** Body contract for POST. */
const createThreadSchema = z.object({
  scope: z.enum(['SUBCREW', 'MEETUP']),
  scopeId: z.string().min(1),
});

/** A single inbox entry. */
type ThreadListItem = {
  threadId: string;
  scope: MessageThreadScope;
  scopeId: string;
  title: string;
  lastMessage: Prisma.MessageGetPayload<{ select: typeof LAST_MESSAGE_SELECT }> | null;
};

/**
 * Structural check for Prisma's unique-constraint violation.
 *
 * Deliberately duck-typed on `code` rather than `instanceof
 * PrismaClientKnownRequestError`: the concrete error class differs between the
 * generated client and test doubles, and only the error code is contractual.
 */
function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

/**
 * The `where` clause that uniquely identifies a group's thread. Exactly one
 * anchor column is populated per scope, and both are `@unique`, so this is the
 * lookup key that makes bootstrap idempotent.
 */
function anchorWhere(
  scope: MessageThreadScope,
  scopeId: string
): Prisma.MessageThreadWhereUniqueInput {
  return scope === 'SUBCREW' ? { subCrewId: scopeId } : { meetupId: scopeId };
}

/**
 * POST /api/threads
 *
 * Body: `{ scope: 'SUBCREW' | 'MEETUP', scopeId: string }`.
 *
 * Returns `{ success: true, data: { threadId, scope, scopeId, created } }` —
 * 201 when this call created the thread, 200 when it already existed. 403 when
 * the caller is not a member of the group (or the group has no members at all).
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const rl = await checkRateLimit(apiRateLimiter, `thread-create:${userId}`);
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429, headers: getRateLimitHeaders(rl) },
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = createThreadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { scope, scopeId } = parsed.data;

    const membership = await resolveGroupMembership(prisma, userId, scope, scopeId);
    if (!membership) {
      // Flat 403 for both "no such group" and "not a member" — do not leak existence.
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const where = anchorWhere(scope, scopeId);

    const existing = await prisma.messageThread.findUnique({
      where,
      select: THREAD_SELECT,
    });

    if (existing) {
      return NextResponse.json({
        success: true,
        data: { threadId: existing.id, scope, scopeId, created: false },
      });
    }

    try {
      const created = await prisma.messageThread.create({
        data: scope === 'SUBCREW' ? { scope, subCrewId: scopeId } : { scope, meetupId: scopeId },
        select: THREAD_SELECT,
      });

      logger.info({ threadId: created.id, scope, scopeId, userId }, '[CHAT] Thread created');

      return NextResponse.json(
        { success: true, data: { threadId: created.id, scope, scopeId, created: true } },
        { status: 201 },
      );
    } catch (error) {
      if (!isUniqueConstraintError(error)) {
        throw error;
      }

      // A concurrent POST for the same group won the race against the unique
      // anchor column. Re-read its row so both callers return one threadId.
      const raced = await prisma.messageThread.findUnique({
        where,
        select: THREAD_SELECT,
      });

      if (!raced) {
        // P2002 with no readable row means the conflict was not the anchor —
        // let the outer handler report it as a 500 rather than inventing a
        // success response.
        throw error;
      }

      logger.info(
        { threadId: raced.id, scope, scopeId, userId },
        '[CHAT] Thread bootstrap lost create race, reusing existing thread',
      );

      return NextResponse.json({
        success: true,
        data: { threadId: raced.id, scope, scopeId, created: false },
      });
    }
  } catch (error) {
    captureException(error, { route: 'api/threads', method: 'POST' });
    logger.error({ error }, '[CHAT] Failed to bootstrap thread');
    return NextResponse.json(
      { success: false, error: 'Failed to open thread' },
      { status: 500 },
    );
  }
}

/**
 * GET /api/threads
 *
 * Returns `{ success: true, data: { threads } }` — every thread the caller can
 * currently reach, newest activity first. Membership is re-derived on every
 * request from live `SubCrewMember` / non-`DECLINED` `MeetupAttendee` rows, so a
 * group the caller left, or a Meetup they declined, drops out immediately.
 *
 * Runs a bounded four queries regardless of how many threads the caller has:
 * the two membership scans, one batched thread fetch (labels pulled through
 * nested selects), and one batched newest-message-per-thread fetch.
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const [subCrewRows, meetupRows] = await Promise.all([
      prisma.subCrewMember.findMany({
        where: { userId },
        select: { subCrewId: true },
      }),
      prisma.meetupAttendee.findMany({
        // A DECLINED RSVP revokes chat access, matching thread-access.ts.
        where: { userId, status: { not: 'DECLINED' } },
        select: { meetupId: true },
      }),
    ]);

    const subCrewIds = subCrewRows.map((row) => row.subCrewId);
    const meetupIds = meetupRows.map((row) => row.meetupId);

    const anchorFilters: Prisma.MessageThreadWhereInput[] = [];
    if (subCrewIds.length > 0) {
      anchorFilters.push({ subCrewId: { in: subCrewIds } });
    }
    if (meetupIds.length > 0) {
      anchorFilters.push({ meetupId: { in: meetupIds } });
    }

    if (anchorFilters.length === 0) {
      return NextResponse.json({ success: true, data: { threads: [] } });
    }

    const threadRows = await prisma.messageThread.findMany({
      where: { OR: anchorFilters },
      select: THREAD_LIST_SELECT,
    });

    if (threadRows.length === 0) {
      return NextResponse.json({ success: true, data: { threads: [] } });
    }

    const threadIds = threadRows.map((row) => row.id);

    // One batched query for the newest message of every thread: `distinct`
    // keeps the first row per `threadId` in the given order, and ordering by
    // `threadId` then `createdAt` desc makes that row the most recent one.
    const latestMessages = await prisma.message.findMany({
      where: { threadId: { in: threadIds } },
      orderBy: [{ threadId: 'asc' }, { createdAt: 'desc' }],
      distinct: ['threadId'],
      select: LAST_MESSAGE_SELECT,
    });

    const lastMessageByThread = new Map<
      string,
      Prisma.MessageGetPayload<{ select: typeof LAST_MESSAGE_SELECT }>
    >();
    for (const message of latestMessages) {
      const current = lastMessageByThread.get(message.threadId);
      // Defensive against ties on `createdAt`: keep the newest.
      if (!current || current.createdAt < message.createdAt) {
        lastMessageByThread.set(message.threadId, message);
      }
    }

    const threads: ThreadListItem[] = [];
    for (const row of threadRows) {
      const scopeId = row.scope === 'SUBCREW' ? row.subCrewId : row.meetupId;
      if (!scopeId) {
        // Defensive: a thread whose anchor column is null has no group to name.
        continue;
      }

      const title =
        (row.scope === 'SUBCREW' ? row.subCrew?.topic.displayName : row.meetup?.title) ??
        FALLBACK_TITLE;

      threads.push({
        threadId: row.id,
        scope: row.scope,
        scopeId,
        title,
        lastMessage: lastMessageByThread.get(row.id) ?? null,
      });
    }

    // Most recent activity first; threads with no messages fall back to their
    // own creation time so a freshly bootstrapped chat still sorts sensibly.
    const activityAt = new Map<string, number>(
      threadRows.map((row) => [
        row.id,
        (lastMessageByThread.get(row.id)?.createdAt ?? row.createdAt).getTime(),
      ]),
    );
    threads.sort((a, b) => (activityAt.get(b.threadId) ?? 0) - (activityAt.get(a.threadId) ?? 0));

    return NextResponse.json({ success: true, data: { threads } });
  } catch (error) {
    captureException(error, { route: 'api/threads', method: 'GET' });
    logger.error({ error }, '[CHAT] Failed to list threads');
    return NextResponse.json(
      { success: false, error: 'Failed to load threads' },
      { status: 500 },
    );
  }
}
