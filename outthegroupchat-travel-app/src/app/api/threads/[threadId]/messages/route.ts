/**
 * @module api/threads/[threadId]/messages
 * @description Group-chat message store (Day 15).
 *
 *   GET  — newest-first, cursor-paginated page of messages in a thread.
 *   POST — append a message to a thread.
 *
 * Both handlers derive access from the thread's anchor group via
 * `resolveThreadMembership` (see `@/lib/chat/thread-access`). A caller who is
 * not a member gets a flat 403 whether or not the thread exists, so thread ids
 * cannot be probed for existence.
 *
 * Author hydration is limited to `{ id, name, image }` — email is never
 * returned to other members of a chat.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { captureException } from '@/lib/sentry';
import { apiRateLimiter, checkRateLimit, getRateLimitHeaders } from '@/lib/rate-limit';
import { resolveThreadMembership } from '@/lib/chat/thread-access';

type RouteParams = { params: { threadId: string } };

/** Default page size when `?limit=` is omitted. */
const DEFAULT_LIMIT = 30;

/** Public author projection — never includes email. */
const AUTHOR_SELECT = { id: true, name: true, image: true } as const;

/** Full message projection returned by both handlers. */
const MESSAGE_SELECT = {
  id: true,
  threadId: true,
  authorId: true,
  body: true,
  createdAt: true,
  updatedAt: true,
  author: { select: AUTHOR_SELECT },
} as const;

/** Query-string contract for GET: opaque message-id cursor + page size. */
const listQuerySchema = z.object({
  before: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(DEFAULT_LIMIT),
});

/** Body contract for POST. */
const createMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

/**
 * GET /api/threads/[threadId]/messages
 *
 * Returns `{ success: true, data: { messages, nextCursor } }` where `messages`
 * is ordered newest-first and `nextCursor` is the id to pass as `?before=` for
 * the next (older) page, or `null` once the thread is exhausted.
 */
export async function GET(request: NextRequest, context: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { threadId } = context.params;
    if (!threadId) {
      return NextResponse.json({ success: false, error: 'Thread id required' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = listQuerySchema.safeParse({
      before: searchParams.get('before') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    });
    if (!parsedQuery.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid query parameters', details: parsedQuery.error.flatten() },
        { status: 400 },
      );
    }
    const { before, limit } = parsedQuery.data;

    const membership = await resolveThreadMembership(prisma, session.user.id, threadId);
    if (!membership) {
      // Flat 403 for both "no such thread" and "not a member" — do not leak existence.
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    // Resolve the opaque cursor to a timestamp, scoped to this thread so a
    // message id from another thread cannot be used to page here.
    let beforeCreatedAt: Date | null = null;
    if (before) {
      const cursorMessage = await prisma.message.findFirst({
        where: { id: before, threadId },
        select: { createdAt: true },
      });
      if (!cursorMessage) {
        return NextResponse.json({ success: false, error: 'Invalid cursor' }, { status: 400 });
      }
      beforeCreatedAt = cursorMessage.createdAt;
    }

    // Over-fetch by one to detect whether an older page exists.
    const rows = await prisma.message.findMany({
      where: {
        threadId,
        ...(beforeCreatedAt ? { createdAt: { lt: beforeCreatedAt } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      select: MESSAGE_SELECT,
    });

    const hasMore = rows.length > limit;
    const messages = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? messages[messages.length - 1].id : null;

    return NextResponse.json({ success: true, data: { messages, nextCursor } });
  } catch (error) {
    captureException(error, { route: 'api/threads/[threadId]/messages', method: 'GET' });
    logger.error({ error }, '[CHAT] Failed to list thread messages');
    return NextResponse.json(
      { success: false, error: 'Failed to load messages' },
      { status: 500 },
    );
  }
}

/**
 * POST /api/threads/[threadId]/messages
 *
 * Appends a message authored by the caller. Returns 201 with the persisted row
 * (author hydrated), 403 for non-members, 429 when the send quota is exhausted.
 */
export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const rl = await checkRateLimit(apiRateLimiter, `chat-send:${userId}`);
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429, headers: getRateLimitHeaders(rl) },
      );
    }

    const { threadId } = context.params;
    if (!threadId) {
      return NextResponse.json({ success: false, error: 'Thread id required' }, { status: 400 });
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = createMessageSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request body', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const membership = await resolveThreadMembership(prisma, userId, threadId);
    if (!membership) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const message = await prisma.message.create({
      data: {
        threadId,
        authorId: userId,
        body: parsed.data.body,
      },
      select: MESSAGE_SELECT,
    });

    logger.info({ threadId, messageId: message.id, authorId: userId }, '[CHAT] Message created');

    return NextResponse.json({ success: true, data: message }, { status: 201 });
  } catch (error) {
    captureException(error, { route: 'api/threads/[threadId]/messages', method: 'POST' });
    logger.error({ error }, '[CHAT] Failed to create thread message');
    return NextResponse.json(
      { success: false, error: 'Failed to send message' },
      { status: 500 },
    );
  }
}
