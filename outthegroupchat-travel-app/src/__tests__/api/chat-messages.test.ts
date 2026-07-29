/**
 * Unit tests for GET/POST /api/threads/[threadId]/messages (Day 15 group chat).
 *
 * Prisma, NextAuth, logger and sentry mocks come from src/__tests__/setup.ts.
 * `@/lib/rate-limit` is NOT mocked globally, so it is mocked locally here and
 * `checkRateLimit` is re-armed in `beforeEach` — the vitest config enables
 * `clearMocks`, which flushes factory-level resolved values and would otherwise
 * make every post-auth POST fall into the 500 handler.
 *
 * Dynamic route params in this app are plain (not a Promise): handlers are
 * called as `(request, { params: { threadId } })`.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/rate-limit', () => ({
  apiRateLimiter: null,
  aiRateLimiter: null,
  authRateLimiter: null,
  creationQuotaLimiter: null,
  checkRateLimit: vi.fn(),
  getRateLimitHeaders: vi.fn().mockReturnValue({}),
}));

import { GET, POST } from '@/app/api/threads/[threadId]/messages/route';
import { checkRateLimit } from '@/lib/rate-limit';

const mockGetServerSession = vi.mocked(getServerSession);
const mockCheckRateLimit = vi.mocked(checkRateLimit);

type MockFn = ReturnType<typeof vi.fn>;
const mockMessageThread = prisma.messageThread as unknown as { findUnique: MockFn };
const mockMessage = prisma.message as unknown as {
  findMany: MockFn;
  findFirst: MockFn;
  create: MockFn;
};
const mockSubCrewMember = prisma.subCrewMember as unknown as { findMany: MockFn };

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
const USER_ID = 'cluseralice000000000000001';
const OTHER_ID = 'cluserbob00000000000000002';
const THREAD_ID = 'clthreadsubcrew0000000001';
const SUBCREW_ID = 'clsubcrew0000000000000001';

const params = { params: { threadId: THREAD_ID } };

const sessionFor = (id = USER_ID) => ({
  user: { id, name: 'Tester', email: `${id}@example.com` },
  expires: '2099-01-01',
});

const makeGetReq = (query = '') =>
  new NextRequest(`http://localhost/api/threads/${THREAD_ID}/messages${query}`);

const makePostReq = (body: unknown) =>
  new NextRequest(`http://localhost/api/threads/${THREAD_ID}/messages`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });

const makeRawPostReq = (raw: string) =>
  new NextRequest(`http://localhost/api/threads/${THREAD_ID}/messages`, {
    method: 'POST',
    body: raw,
    headers: { 'content-type': 'application/json' },
  });

const messageRow = (id: string, createdAt: Date, body = 'hello', authorId = USER_ID) => ({
  id,
  threadId: THREAD_ID,
  authorId,
  body,
  createdAt,
  updatedAt: createdAt,
  author: { id: authorId, name: 'Tester', image: null },
});

/**
 * Arms `resolveThreadMembership` against the shared prisma mock: the thread is a
 * SUBCREW thread and `members` is the derived member list of its anchor SubCrew.
 */
function armMembership(members: string[]) {
  mockMessageThread.findUnique.mockResolvedValueOnce({
    id: THREAD_ID,
    scope: 'SUBCREW',
    subCrewId: SUBCREW_ID,
    meetupId: null,
  });
  mockSubCrewMember.findMany.mockResolvedValueOnce(members.map((userId) => ({ userId })));
}

beforeEach(() => {
  // Re-arm: `clearMocks` wipes the factory-level resolved value.
  mockCheckRateLimit.mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: 0 });
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
describe('GET/POST /api/threads/[threadId]/messages — authentication', () => {
  it('GET returns 401 when unauthenticated', async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const res = await GET(makeGetReq(), params);

    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('Unauthorized');
    expect(mockMessage.findMany).not.toHaveBeenCalled();
  });

  it('POST returns 401 when unauthenticated', async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const res = await POST(makePostReq({ body: 'hi' }), params);

    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('Unauthorized');
    expect(mockMessage.create).not.toHaveBeenCalled();
    // Rate limiting must not be consumed by an unauthenticated caller.
    expect(mockCheckRateLimit).not.toHaveBeenCalled();
  });

  it('GET returns 401 when the session has no user id', async () => {
    mockGetServerSession.mockResolvedValueOnce({ user: {}, expires: '2099-01-01' });

    const res = await GET(makeGetReq(), params);

    expect(res.status).toBe(401);
  });
});

// ---------------------------------------------------------------------------
// Authorization — flat 403 on both verbs
// ---------------------------------------------------------------------------
describe('GET/POST /api/threads/[threadId]/messages — authorization', () => {
  it('GET returns 403 for a non-member of the anchor group', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([OTHER_ID]);

    const res = await GET(makeGetReq(), params);

    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Forbidden');
    expect(mockMessage.findMany).not.toHaveBeenCalled();
  });

  it('POST returns 403 for a non-member of the anchor group', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([OTHER_ID]);

    const res = await POST(makePostReq({ body: 'let me in' }), params);

    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Forbidden');
    expect(mockMessage.create).not.toHaveBeenCalled();
  });

  it('GET returns 403 (not 404) for a thread that does not exist', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockMessageThread.findUnique.mockResolvedValueOnce(null);

    const res = await GET(makeGetReq(), params);

    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Forbidden');
  });
});

// ---------------------------------------------------------------------------
// GET — listing, ordering, pagination
// ---------------------------------------------------------------------------
describe('GET /api/threads/[threadId]/messages — listing', () => {
  it('returns messages newest-first and orders by createdAt desc', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID, OTHER_ID]);
    const newest = messageRow('clmsg00000000000000000003', new Date('2026-07-28T12:00:00Z'), 'c');
    const middle = messageRow('clmsg00000000000000000002', new Date('2026-07-28T11:00:00Z'), 'b');
    const oldest = messageRow('clmsg00000000000000000001', new Date('2026-07-28T10:00:00Z'), 'a');
    mockMessage.findMany.mockResolvedValueOnce([newest, middle, oldest]);

    const res = await GET(makeGetReq(), params);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.messages.map((m: { body: string }) => m.body)).toEqual(['c', 'b', 'a']);
    expect(mockMessage.findMany.mock.calls[0][0].orderBy).toEqual({ createdAt: 'desc' });
  });

  it('applies the default page size of 30 (over-fetching one row)', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.findMany.mockResolvedValueOnce([]);

    await GET(makeGetReq(), params);

    const args = mockMessage.findMany.mock.calls[0][0];
    expect(args.take).toBe(31);
    expect(args.where).toEqual({ threadId: THREAD_ID });
  });

  it('honours an explicit ?limit= and returns nextCursor when more remain', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    const rows = [
      messageRow('clmsg00000000000000000003', new Date('2026-07-28T12:00:00Z')),
      messageRow('clmsg00000000000000000002', new Date('2026-07-28T11:00:00Z')),
      messageRow('clmsg00000000000000000001', new Date('2026-07-28T10:00:00Z')),
    ];
    mockMessage.findMany.mockResolvedValueOnce(rows);

    const res = await GET(makeGetReq('?limit=2'), params);

    expect(mockMessage.findMany.mock.calls[0][0].take).toBe(3);
    const body = await res.json();
    expect(body.data.messages).toHaveLength(2);
    // The cursor is the id of the LAST returned (oldest) message on this page.
    expect(body.data.nextCursor).toBe('clmsg00000000000000000002');
  });

  it('returns nextCursor null when the thread is exhausted', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.findMany.mockResolvedValueOnce([
      messageRow('clmsg00000000000000000002', new Date('2026-07-28T11:00:00Z')),
      messageRow('clmsg00000000000000000001', new Date('2026-07-28T10:00:00Z')),
    ]);

    const res = await GET(makeGetReq('?limit=2'), params);

    const body = await res.json();
    expect(body.data.messages).toHaveLength(2);
    expect(body.data.nextCursor).toBeNull();
  });

  it('resolves ?before= to a createdAt filter scoped to the thread', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    const cursorAt = new Date('2026-07-28T11:00:00Z');
    mockMessage.findFirst.mockResolvedValueOnce({ createdAt: cursorAt });
    mockMessage.findMany.mockResolvedValueOnce([]);

    const res = await GET(makeGetReq('?before=clmsg00000000000000000002'), params);

    expect(res.status).toBe(200);
    expect(mockMessage.findFirst).toHaveBeenCalledWith({
      where: { id: 'clmsg00000000000000000002', threadId: THREAD_ID },
      select: { createdAt: true },
    });
    expect(mockMessage.findMany.mock.calls[0][0].where).toEqual({
      threadId: THREAD_ID,
      createdAt: { lt: cursorAt },
    });
  });

  it('returns 400 Invalid cursor for a message id from another thread', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    // Scoped findFirst finds nothing: the id belongs to a different thread.
    mockMessage.findFirst.mockResolvedValueOnce(null);

    const res = await GET(makeGetReq('?before=clmsgforeign00000000001'), params);

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid cursor');
    expect(mockMessage.findMany).not.toHaveBeenCalled();
  });

  it('returns 400 for ?limit=0', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await GET(makeGetReq('?limit=0'), params);

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid query parameters');
    expect(mockMessage.findMany).not.toHaveBeenCalled();
  });

  it('returns 400 for ?limit=51 (above the page-size cap)', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await GET(makeGetReq('?limit=51'), params);

    expect(res.status).toBe(400);
    expect(mockMessage.findMany).not.toHaveBeenCalled();
  });

  it('accepts the boundary page size of 50', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.findMany.mockResolvedValueOnce([]);

    const res = await GET(makeGetReq('?limit=50'), params);

    expect(res.status).toBe(200);
    expect(mockMessage.findMany.mock.calls[0][0].take).toBe(51);
  });

  it('hydrates the author as { id, name, image } and never selects email', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.findMany.mockResolvedValueOnce([
      messageRow('clmsg00000000000000000001', new Date('2026-07-28T10:00:00Z')),
    ]);

    const res = await GET(makeGetReq(), params);

    const select = mockMessage.findMany.mock.calls[0][0].select;
    expect(select.author.select).toEqual({ id: true, name: true, image: true });
    expect(select.author.select).not.toHaveProperty('email');
    expect(select).not.toHaveProperty('email');

    const body = await res.json();
    expect(body.data.messages[0].author).not.toHaveProperty('email');
    expect(JSON.stringify(body)).not.toContain('@example.com');
  });

  it('returns 500 when the message query fails', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.findMany.mockRejectedValueOnce(new Error('db down'));

    const res = await GET(makeGetReq(), params);

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Failed to load messages');
  });
});

// ---------------------------------------------------------------------------
// POST — sending
// ---------------------------------------------------------------------------
describe('POST /api/threads/[threadId]/messages — sending', () => {
  it('creates a message and returns 201 with the persisted row', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID, OTHER_ID]);
    const created = messageRow('clmsg00000000000000000009', new Date('2026-07-28T13:00:00Z'), 'hi');
    mockMessage.create.mockResolvedValueOnce(created);

    const res = await POST(makePostReq({ body: 'hi' }), params);

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.id).toBe('clmsg00000000000000000009');
    expect(body.data.body).toBe('hi');
    expect(mockMessage.create).toHaveBeenCalledTimes(1);
    const args = mockMessage.create.mock.calls[0][0];
    expect(args.data).toEqual({ threadId: THREAD_ID, authorId: USER_ID, body: 'hi' });
  });

  it('persists the TRIMMED body', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.create.mockResolvedValueOnce(
      messageRow('clmsg00000000000000000010', new Date('2026-07-28T13:00:00Z'), 'padded')
    );

    await POST(makePostReq({ body: '   padded   \n' }), params);

    expect(mockMessage.create.mock.calls[0][0].data.body).toBe('padded');
  });

  it('returns 400 for an empty body', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await POST(makePostReq({ body: '' }), params);

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid request body');
    expect(mockMessage.create).not.toHaveBeenCalled();
  });

  it('returns 400 for a whitespace-only body', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await POST(makePostReq({ body: '   \t\n  ' }), params);

    expect(res.status).toBe(400);
    expect(mockMessage.create).not.toHaveBeenCalled();
  });

  it('returns 400 for a body longer than 2000 characters', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await POST(makePostReq({ body: 'x'.repeat(2001) }), params);

    expect(res.status).toBe(400);
    expect(mockMessage.create).not.toHaveBeenCalled();
  });

  it('accepts a body of exactly 2000 characters', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    const maxBody = 'x'.repeat(2000);
    mockMessage.create.mockResolvedValueOnce(
      messageRow('clmsg00000000000000000011', new Date('2026-07-28T13:00:00Z'), maxBody)
    );

    const res = await POST(makePostReq({ body: maxBody }), params);

    expect(res.status).toBe(201);
    expect(mockMessage.create.mock.calls[0][0].data.body).toHaveLength(2000);
  });

  it('returns 400 when the request body is not valid JSON', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await POST(makeRawPostReq('not-json'), params);

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid JSON body');
    expect(mockMessage.create).not.toHaveBeenCalled();
  });

  it('returns 429 on the chat-send: key without touching the database', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockCheckRateLimit.mockResolvedValueOnce({
      success: false,
      limit: 100,
      remaining: 0,
      reset: 123,
    });

    const res = await POST(makePostReq({ body: 'spam' }), params);

    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe('Rate limit exceeded');
    expect(mockCheckRateLimit.mock.calls[0][1]).toBe(`chat-send:${USER_ID}`);
    // Rate limiting fires before ANY database work.
    expect(mockMessage.create).not.toHaveBeenCalled();
    expect(mockMessageThread.findUnique).not.toHaveBeenCalled();
  });

  it('hydrates the author as { id, name, image } and never selects email', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.create.mockResolvedValueOnce(
      messageRow('clmsg00000000000000000012', new Date('2026-07-28T13:00:00Z'))
    );

    const res = await POST(makePostReq({ body: 'hello' }), params);

    const select = mockMessage.create.mock.calls[0][0].select;
    expect(select.author.select).toEqual({ id: true, name: true, image: true });
    expect(select.author.select).not.toHaveProperty('email');

    const body = await res.json();
    expect(body.data.author).not.toHaveProperty('email');
    expect(JSON.stringify(body)).not.toContain('@example.com');
  });

  it('returns 500 when the insert fails', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    armMembership([USER_ID]);
    mockMessage.create.mockRejectedValueOnce(new Error('db down'));

    const res = await POST(makePostReq({ body: 'hello' }), params);

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Failed to send message');
  });
});
