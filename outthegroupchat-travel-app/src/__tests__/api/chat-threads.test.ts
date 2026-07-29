/**
 * Unit tests for POST/GET /api/threads (Day 15 group chat bootstrap + inbox).
 *
 * Prisma, NextAuth, logger and sentry mocks come from src/__tests__/setup.ts.
 * `@/lib/rate-limit` is NOT mocked globally, so it is mocked locally here and
 * `checkRateLimit` is re-armed in `beforeEach` — the vitest config enables
 * `clearMocks`, which flushes factory-level resolved values and would otherwise
 * make every post-auth POST fall into the 500 handler.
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

import { GET, POST } from '@/app/api/threads/route';
import { checkRateLimit } from '@/lib/rate-limit';

const mockGetServerSession = vi.mocked(getServerSession);
const mockCheckRateLimit = vi.mocked(checkRateLimit);

type MockFn = ReturnType<typeof vi.fn>;
const mockMessageThread = prisma.messageThread as unknown as {
  findUnique: MockFn;
  findMany: MockFn;
  create: MockFn;
};
const mockMessage = prisma.message as unknown as { findMany: MockFn };
const mockSubCrewMember = prisma.subCrewMember as unknown as { findMany: MockFn };
const mockMeetupAttendee = prisma.meetupAttendee as unknown as { findMany: MockFn };

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
const USER_ID = 'cluseralice000000000000001';
const OTHER_ID = 'cluserbob00000000000000002';

const SUBCREW_LIVE = 'clsubcrewlive000000000001';
const SUBCREW_LEFT = 'clsubcrewleft000000000002';
const MEETUP_GOING = 'clmeetupgoing00000000001';
const MEETUP_DECLINED = 'clmeetupdeclined000000002';

const THREAD_SUBCREW = 'clthreadsubcrew0000000001';
const THREAD_MEETUP = 'clthreadmeetup00000000001';
const THREAD_LEFT = 'clthreadleft0000000000001';
const THREAD_DECLINED = 'clthreaddeclined000000001';

const sessionFor = (id = USER_ID) => ({
  user: { id, name: 'Tester', email: `${id}@example.com` },
  expires: '2099-01-01',
});

const getReq = () => new NextRequest('http://localhost/api/threads');

const postReq = (body: unknown) =>
  new NextRequest('http://localhost/api/threads', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });

const rawPostReq = (raw: string) =>
  new NextRequest('http://localhost/api/threads', {
    method: 'POST',
    body: raw,
    headers: { 'content-type': 'application/json' },
  });

beforeEach(() => {
  // Re-arm: `clearMocks` wipes the factory-level resolved value.
  mockCheckRateLimit.mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: 0 });
});

// ---------------------------------------------------------------------------
// POST — bootstrap (get-or-create)
// ---------------------------------------------------------------------------
describe('POST /api/threads — bootstrap', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('Unauthorized');
    expect(mockCheckRateLimit).not.toHaveBeenCalled();
    expect(mockMessageThread.create).not.toHaveBeenCalled();
  });

  it('returns 403 for a caller who is not a member of the group', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ userId: OTHER_ID }]);

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Forbidden');
    expect(mockMessageThread.findUnique).not.toHaveBeenCalled();
    expect(mockMessageThread.create).not.toHaveBeenCalled();
  });

  it('returns 403 (not 404) when the group has no members at all', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockMeetupAttendee.findMany.mockResolvedValueOnce([]);

    const res = await POST(postReq({ scope: 'MEETUP', scopeId: MEETUP_GOING }));

    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Forbidden');
  });

  it('returns 201 with created:true on the first bootstrap of a SubCrew thread', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ userId: USER_ID }]);
    mockMessageThread.findUnique.mockResolvedValueOnce(null);
    mockMessageThread.create.mockResolvedValueOnce({
      id: THREAD_SUBCREW,
      scope: 'SUBCREW',
      subCrewId: SUBCREW_LIVE,
      meetupId: null,
    });

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      threadId: THREAD_SUBCREW,
      scope: 'SUBCREW',
      scopeId: SUBCREW_LIVE,
      created: true,
    });
    // Looked up by the @unique anchor column, then created with it.
    expect(mockMessageThread.findUnique.mock.calls[0][0].where).toEqual({
      subCrewId: SUBCREW_LIVE,
    });
    expect(mockMessageThread.create.mock.calls[0][0].data).toEqual({
      scope: 'SUBCREW',
      subCrewId: SUBCREW_LIVE,
    });
  });

  it('returns 201 with created:true for a MEETUP-scoped bootstrap', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockMeetupAttendee.findMany.mockResolvedValueOnce([{ userId: USER_ID }]);
    mockMessageThread.findUnique.mockResolvedValueOnce(null);
    mockMessageThread.create.mockResolvedValueOnce({
      id: THREAD_MEETUP,
      scope: 'MEETUP',
      subCrewId: null,
      meetupId: MEETUP_GOING,
    });

    const res = await POST(postReq({ scope: 'MEETUP', scopeId: MEETUP_GOING }));

    expect(res.status).toBe(201);
    expect((await res.json()).data.created).toBe(true);
    expect(mockMessageThread.findUnique.mock.calls[0][0].where).toEqual({
      meetupId: MEETUP_GOING,
    });
    expect(mockMessageThread.create.mock.calls[0][0].data).toEqual({
      scope: 'MEETUP',
      meetupId: MEETUP_GOING,
    });
    // The DECLINED-exclusion filter is applied on the bootstrap path too.
    expect(mockMeetupAttendee.findMany).toHaveBeenCalledWith({
      where: { meetupId: MEETUP_GOING, status: { not: 'DECLINED' } },
      select: { userId: true },
    });
  });

  it('returns 200 with created:false when the thread already exists (idempotent)', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ userId: USER_ID }]);
    mockMessageThread.findUnique.mockResolvedValueOnce({
      id: THREAD_SUBCREW,
      scope: 'SUBCREW',
      subCrewId: SUBCREW_LIVE,
      meetupId: null,
    });

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual({
      threadId: THREAD_SUBCREW,
      scope: 'SUBCREW',
      scopeId: SUBCREW_LIVE,
      created: false,
    });
    expect(mockMessageThread.create).not.toHaveBeenCalled();
  });

  it('re-reads the winner row on a P2002 race and converges on one threadId', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ userId: USER_ID }]);
    // First read: no thread yet. Concurrent writer wins the unique anchor.
    mockMessageThread.findUnique.mockResolvedValueOnce(null);
    mockMessageThread.create.mockRejectedValueOnce({ code: 'P2002' });
    mockMessageThread.findUnique.mockResolvedValueOnce({
      id: THREAD_SUBCREW,
      scope: 'SUBCREW',
      subCrewId: SUBCREW_LIVE,
      meetupId: null,
    });

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      threadId: THREAD_SUBCREW,
      scope: 'SUBCREW',
      scopeId: SUBCREW_LIVE,
      created: false,
    });
    // Exactly one create attempt — the loser never retries the insert.
    expect(mockMessageThread.create).toHaveBeenCalledTimes(1);
    expect(mockMessageThread.findUnique).toHaveBeenCalledTimes(2);
  });

  it('returns 500 when P2002 is raised but no anchor row can be re-read', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ userId: USER_ID }]);
    mockMessageThread.findUnique.mockResolvedValueOnce(null);
    mockMessageThread.create.mockRejectedValueOnce({ code: 'P2002' });
    mockMessageThread.findUnique.mockResolvedValueOnce(null);

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Failed to open thread');
  });

  it('rethrows a non-P2002 create failure as a 500', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ userId: USER_ID }]);
    mockMessageThread.findUnique.mockResolvedValueOnce(null);
    mockMessageThread.create.mockRejectedValueOnce({ code: 'P2003' });

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(500);
    // No blind re-read on an unrelated error code.
    expect(mockMessageThread.findUnique).toHaveBeenCalledTimes(1);
  });

  it('returns 400 for an unsupported scope', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await POST(postReq({ scope: 'DM', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid request body');
    expect(mockSubCrewMember.findMany).not.toHaveBeenCalled();
    expect(mockMessageThread.create).not.toHaveBeenCalled();
  });

  it('returns 400 for a missing/empty scopeId', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: '' }));

    expect(res.status).toBe(400);
    expect(mockMessageThread.create).not.toHaveBeenCalled();
  });

  it('returns 400 when the request body is not valid JSON', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());

    const res = await POST(rawPostReq('not-json'));

    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid JSON body');
  });

  it('returns 429 on the thread-create: key without touching the database', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockCheckRateLimit.mockResolvedValueOnce({
      success: false,
      limit: 100,
      remaining: 0,
      reset: 456,
    });

    const res = await POST(postReq({ scope: 'SUBCREW', scopeId: SUBCREW_LIVE }));

    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe('Rate limit exceeded');
    expect(mockCheckRateLimit.mock.calls[0][1]).toBe(`thread-create:${USER_ID}`);
    expect(mockSubCrewMember.findMany).not.toHaveBeenCalled();
    expect(mockMessageThread.create).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// GET — inbox
// ---------------------------------------------------------------------------
describe('GET /api/threads — inbox', () => {
  it('returns 401 when unauthenticated', async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const res = await GET(getReq());

    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('Unauthorized');
    expect(mockMessageThread.findMany).not.toHaveBeenCalled();
  });

  it('short-circuits to an empty list when the caller has no groups', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([]);
    mockMeetupAttendee.findMany.mockResolvedValueOnce([]);

    const res = await GET(getReq());

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ threads: [] });
    // No thread scan and no message scan when there is nothing to anchor to.
    expect(mockMessageThread.findMany).not.toHaveBeenCalled();
    expect(mockMessage.findMany).not.toHaveBeenCalled();
  });

  it('derives membership from live rows, omitting a left SubCrew and a DECLINED Meetup', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    // The database applies the caller/status filters: the SubCrew the user left
    // and the Meetup they declined never come back.
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ subCrewId: SUBCREW_LIVE }]);
    mockMeetupAttendee.findMany.mockResolvedValueOnce([{ meetupId: MEETUP_GOING }]);

    // Seed every thread that exists and let the mock honour the OR filter, so a
    // thread anchored to a group the caller lost access to cannot slip through.
    const allThreads = [
      {
        id: THREAD_SUBCREW,
        scope: 'SUBCREW',
        subCrewId: SUBCREW_LIVE,
        meetupId: null,
        createdAt: new Date('2026-07-20T00:00:00Z'),
        subCrew: { topic: { displayName: 'Bouldering' } },
        meetup: null,
      },
      {
        id: THREAD_LEFT,
        scope: 'SUBCREW',
        subCrewId: SUBCREW_LEFT,
        meetupId: null,
        createdAt: new Date('2026-07-19T00:00:00Z'),
        subCrew: { topic: { displayName: 'Old Crew' } },
        meetup: null,
      },
      {
        id: THREAD_MEETUP,
        scope: 'MEETUP',
        subCrewId: null,
        meetupId: MEETUP_GOING,
        createdAt: new Date('2026-07-21T00:00:00Z'),
        subCrew: null,
        meetup: { title: 'Sunset Hike' },
      },
      {
        id: THREAD_DECLINED,
        scope: 'MEETUP',
        subCrewId: null,
        meetupId: MEETUP_DECLINED,
        createdAt: new Date('2026-07-22T00:00:00Z'),
        subCrew: null,
        meetup: { title: 'Karaoke I Declined' },
      },
    ];
    mockMessageThread.findMany.mockImplementationOnce(
      async (args: {
        where: { OR: Array<{ subCrewId?: { in: string[] }; meetupId?: { in: string[] } }> };
      }) =>
        allThreads.filter((thread) =>
          args.where.OR.some(
            (clause) =>
              (clause.subCrewId && thread.subCrewId && clause.subCrewId.in.includes(thread.subCrewId)) ||
              (clause.meetupId && thread.meetupId && clause.meetupId.in.includes(thread.meetupId))
          )
        )
    );
    mockMessage.findMany.mockResolvedValueOnce([]);

    const res = await GET(getReq());

    expect(res.status).toBe(200);
    const body = await res.json();
    const ids = body.data.threads.map((t: { threadId: string }) => t.threadId);
    expect(ids).toContain(THREAD_SUBCREW);
    expect(ids).toContain(THREAD_MEETUP);
    expect(ids).not.toContain(THREAD_LEFT);
    expect(ids).not.toContain(THREAD_DECLINED);

    // The membership queries carry the filters that make the omissions happen.
    expect(mockSubCrewMember.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      select: { subCrewId: true },
    });
    expect(mockMeetupAttendee.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, status: { not: 'DECLINED' } },
      select: { meetupId: true },
    });
    expect(mockMessageThread.findMany.mock.calls[0][0].where).toEqual({
      OR: [{ subCrewId: { in: [SUBCREW_LIVE] } }, { meetupId: { in: [MEETUP_GOING] } }],
    });
  });

  it('titles a SUBCREW thread from subCrew.topic.displayName and a MEETUP thread from meetup.title', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ subCrewId: SUBCREW_LIVE }]);
    mockMeetupAttendee.findMany.mockResolvedValueOnce([{ meetupId: MEETUP_GOING }]);
    mockMessageThread.findMany.mockResolvedValueOnce([
      {
        id: THREAD_SUBCREW,
        scope: 'SUBCREW',
        subCrewId: SUBCREW_LIVE,
        meetupId: null,
        createdAt: new Date('2026-07-20T00:00:00Z'),
        subCrew: { topic: { displayName: 'Bouldering' } },
        meetup: null,
      },
      {
        id: THREAD_MEETUP,
        scope: 'MEETUP',
        subCrewId: null,
        meetupId: MEETUP_GOING,
        createdAt: new Date('2026-07-21T00:00:00Z'),
        subCrew: null,
        meetup: { title: 'Sunset Hike' },
      },
    ]);
    mockMessage.findMany.mockResolvedValueOnce([]);

    const res = await GET(getReq());

    const { threads } = (await res.json()).data;
    const byId = Object.fromEntries(
      threads.map((t: { threadId: string }) => [t.threadId, t])
    ) as Record<string, { title: string; scope: string; scopeId: string }>;

    expect(byId[THREAD_SUBCREW].title).toBe('Bouldering');
    expect(byId[THREAD_SUBCREW].scopeId).toBe(SUBCREW_LIVE);
    expect(byId[THREAD_MEETUP].title).toBe('Sunset Hike');
    expect(byId[THREAD_MEETUP].scopeId).toBe(MEETUP_GOING);
  });

  it('returns lastMessage null for a thread with no messages and the newest row otherwise', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ subCrewId: SUBCREW_LIVE }]);
    mockMeetupAttendee.findMany.mockResolvedValueOnce([{ meetupId: MEETUP_GOING }]);
    mockMessageThread.findMany.mockResolvedValueOnce([
      {
        id: THREAD_SUBCREW,
        scope: 'SUBCREW',
        subCrewId: SUBCREW_LIVE,
        meetupId: null,
        createdAt: new Date('2026-07-20T00:00:00Z'),
        subCrew: { topic: { displayName: 'Bouldering' } },
        meetup: null,
      },
      {
        id: THREAD_MEETUP,
        scope: 'MEETUP',
        subCrewId: null,
        meetupId: MEETUP_GOING,
        createdAt: new Date('2026-07-21T00:00:00Z'),
        subCrew: null,
        meetup: { title: 'Sunset Hike' },
      },
    ]);
    // Only the SubCrew thread has any messages.
    mockMessage.findMany.mockResolvedValueOnce([
      {
        id: 'clmsg00000000000000000001',
        threadId: THREAD_SUBCREW,
        authorId: USER_ID,
        body: 'see you there',
        createdAt: new Date('2026-07-27T09:00:00Z'),
        updatedAt: new Date('2026-07-27T09:00:00Z'),
        author: { id: USER_ID, name: 'Tester', image: null },
      },
    ]);

    const res = await GET(getReq());

    const { threads } = (await res.json()).data;
    const byId = Object.fromEntries(
      threads.map((t: { threadId: string }) => [t.threadId, t])
    ) as Record<string, { lastMessage: { body: string } | null }>;

    expect(byId[THREAD_SUBCREW].lastMessage?.body).toBe('see you there');
    expect(byId[THREAD_MEETUP].lastMessage).toBeNull();
    // Newest-message-per-thread is fetched in ONE batched, distinct query.
    expect(mockMessage.findMany).toHaveBeenCalledTimes(1);
    const args = mockMessage.findMany.mock.calls[0][0];
    expect(args.distinct).toEqual(['threadId']);
    expect(args.where).toEqual({ threadId: { in: [THREAD_SUBCREW, THREAD_MEETUP] } });
    // Most recent activity first: the thread with a 07-27 message outranks the
    // message-less thread that falls back to its 07-21 creation time.
    expect(threads[0].threadId).toBe(THREAD_SUBCREW);
  });

  it('never selects or returns an author email', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ subCrewId: SUBCREW_LIVE }]);
    mockMeetupAttendee.findMany.mockResolvedValueOnce([]);
    mockMessageThread.findMany.mockResolvedValueOnce([
      {
        id: THREAD_SUBCREW,
        scope: 'SUBCREW',
        subCrewId: SUBCREW_LIVE,
        meetupId: null,
        createdAt: new Date('2026-07-20T00:00:00Z'),
        subCrew: { topic: { displayName: 'Bouldering' } },
        meetup: null,
      },
    ]);
    mockMessage.findMany.mockResolvedValueOnce([
      {
        id: 'clmsg00000000000000000001',
        threadId: THREAD_SUBCREW,
        authorId: USER_ID,
        body: 'hi',
        createdAt: new Date('2026-07-27T09:00:00Z'),
        updatedAt: new Date('2026-07-27T09:00:00Z'),
        author: { id: USER_ID, name: 'Tester', image: null },
      },
    ]);

    const res = await GET(getReq());

    const select = mockMessage.findMany.mock.calls[0][0].select;
    expect(select.author.select).toEqual({ id: true, name: true, image: true });
    expect(select.author.select).not.toHaveProperty('email');

    const body = await res.json();
    expect(body.data.threads[0].lastMessage.author).not.toHaveProperty('email');
    expect(JSON.stringify(body)).not.toContain('@example.com');
  });

  it('returns an empty list when the caller has groups but none has a thread yet', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ subCrewId: SUBCREW_LIVE }]);
    mockMeetupAttendee.findMany.mockResolvedValueOnce([]);
    mockMessageThread.findMany.mockResolvedValueOnce([]);

    const res = await GET(getReq());

    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ threads: [] });
    expect(mockMessage.findMany).not.toHaveBeenCalled();
  });

  it('returns 500 when the thread scan fails', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor());
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ subCrewId: SUBCREW_LIVE }]);
    mockMeetupAttendee.findMany.mockResolvedValueOnce([]);
    mockMessageThread.findMany.mockRejectedValueOnce(new Error('db down'));

    const res = await GET(getReq());

    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('Failed to load threads');
  });
});
