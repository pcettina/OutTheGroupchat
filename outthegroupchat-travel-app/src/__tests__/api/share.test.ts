/**
 * Unit tests for the Feed Share API route handler.
 *
 * Route: POST /api/feed/share
 *
 * Strategy
 * --------
 * - All external dependencies (Prisma, NextAuth, logger) are mocked.
 * - Handlers are invoked directly with a minimal Request object.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';

// ---------------------------------------------------------------------------
// Mock: @/lib/prisma — extend global setup
// ---------------------------------------------------------------------------
vi.mock('@/lib/prisma', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/prisma')>();
  return {
    ...original,
    prisma: {
      ...original.prisma,
      trip: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      activity: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
      },
      notification: {
        create: vi.fn(),
      },
    },
  };
});

// ---------------------------------------------------------------------------
// Mock: @/lib/rate-limit
// The real module builds an Upstash Ratelimit client from the live credentials
// in .env/.env.local (which vitest auto-loads), so every post-auth handler call
// would perform a real HTTPS round-trip with retry/backoff and intermittently
// exceed the 5s default test timeout. Mocking the network boundary here matches
// the convention already used by the other API test files.
// ---------------------------------------------------------------------------
vi.mock('@/lib/rate-limit', () => ({
  apiRateLimiter: null,
  aiRateLimiter: null,
  authRateLimiter: null,
  creationQuotaLimiter: null,
  checkRateLimit: vi
    .fn()
    .mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: 0 }),
  getRateLimitHeaders: vi.fn().mockReturnValue({}),
}));

import { checkRateLimit } from '@/lib/rate-limit';

const mockCheckRateLimit = vi.mocked(checkRateLimit);

/** Rate-limit verdicts used by the rate-limit coverage tests below. */
const RATE_LIMIT_OK = { success: true, limit: 100, remaining: 99, reset: 0 };
const RATE_LIMIT_BLOCKED = { success: false, limit: 100, remaining: 0, reset: 0 };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makeRequest(body: unknown): Request {
  return new Request('http://localhost/api/feed/share', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

const mockSession = { user: { id: 'user-1', name: 'Tester', email: 'test@test.com' } };

const mockPublicTrip = {
  id: 'trip-1',
  title: 'Paris Trip',
  isPublic: true,
  ownerId: 'user-2',
};

const mockActivity = {
  id: 'activity-1',
  name: 'Eiffel Tower Visit',
};

// ---------------------------------------------------------------------------
// POST /api/feed/share
// ---------------------------------------------------------------------------
describe('POST /api/feed/share', () => {
  let POST: (req: Request) => Promise<Response>;

  beforeEach(async () => {
    vi.clearAllMocks();
    // Re-arm the rate-limit mock: clearing/resetting mocks drops queued return
    // values and a bare checkRateLimit would resolve `undefined`, making every
    // post-auth test 500 on `rl.success`.
    mockCheckRateLimit.mockResolvedValue(RATE_LIMIT_OK);
    const mod = await import('@/app/api/feed/share/route');
    POST = mod.POST;
  });

  it('returns 401 when unauthenticated', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip' }));
    expect(res.status).toBe(401);
  });

  it('returns 400 when itemId is missing', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    const res = await POST(makeRequest({ itemType: 'trip' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('Invalid request');
  });

  it('returns 400 when itemType is missing', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    const res = await POST(makeRequest({ itemId: 'trip-1' }));
    expect(res.status).toBe(400);
  });

  it('returns 400 when itemType is invalid', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'post' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.issues).toBeDefined();
  });

  it('returns 400 when message exceeds 500 characters', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip', message: 'x'.repeat(501) }));
    expect(res.status).toBe(400);
  });

  it('returns 404 when trip is not found or not accessible', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.trip.findFirst).mockResolvedValue(null);

    const res = await POST(makeRequest({ itemId: 'nonexistent', itemType: 'trip' }));
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.error).toMatch(/not found/i);
  });

  it('returns 200 and share URL when trip share succeeds', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.trip.findFirst).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findFirst>>);
    vi.mocked(prisma.trip.findUnique).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findUnique>>);
    vi.mocked(prisma.notification.create).mockResolvedValue({} as Awaited<ReturnType<typeof prisma.notification.create>>);

    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.shared).toBe(true);
    expect(json.data.shareUrl).toBe('/trips/trip-1');
  });

  it('sends a notification when sharing a trip owned by another user', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.trip.findFirst).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findFirst>>);
    vi.mocked(prisma.trip.findUnique).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findUnique>>);
    vi.mocked(prisma.notification.create).mockResolvedValue({} as Awaited<ReturnType<typeof prisma.notification.create>>);

    await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip', message: 'Check this out!' }));

    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-2',
          type: 'SYSTEM',
        }),
      })
    );
  });

  it('does not send a notification when sharing own trip', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    const ownTrip = { ...mockPublicTrip, ownerId: 'user-1' };
    vi.mocked(prisma.trip.findFirst).mockResolvedValue(ownTrip as Awaited<ReturnType<typeof prisma.trip.findFirst>>);
    vi.mocked(prisma.trip.findUnique).mockResolvedValue(ownTrip as Awaited<ReturnType<typeof prisma.trip.findUnique>>);

    await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip' }));

    expect(prisma.notification.create).not.toHaveBeenCalled();
  });

  it('returns 404 when activity is not found or not public', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.activity.findFirst).mockResolvedValue(null);

    const res = await POST(makeRequest({ itemId: 'nonexistent', itemType: 'activity' }));
    expect(res.status).toBe(404);
  });

  it('returns 200 and share URL when activity share succeeds', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.activity.findFirst).mockResolvedValue(mockActivity as Awaited<ReturnType<typeof prisma.activity.findFirst>>);

    const res = await POST(makeRequest({ itemId: 'activity-1', itemType: 'activity' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.shareUrl).toBe('/activities/activity-1');
  });

  it('returns 500 on unexpected internal error', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.trip.findFirst).mockRejectedValue(new Error('DB failure'));

    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip' }));
    expect(res.status).toBe(500);
  });

  it('accepts optional message field', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.trip.findFirst).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findFirst>>);
    vi.mocked(prisma.trip.findUnique).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findUnique>>);
    vi.mocked(prisma.notification.create).mockResolvedValue({} as Awaited<ReturnType<typeof prisma.notification.create>>);

    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip', message: 'Amazing destination!' }));
    expect(res.status).toBe(200);
  });

  // -------------------------------------------------------------------------
  // Rate limiting. This route returns a bare { error } body on 429.
  // -------------------------------------------------------------------------
  it('returns 429 when the rate limit is exceeded', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    mockCheckRateLimit.mockResolvedValueOnce(RATE_LIMIT_BLOCKED);

    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip' }));
    const json = await res.json();

    expect(res.status).toBe(429);
    expect(json.error).toBe('Rate limit exceeded');
    expect(prisma.trip.findFirst).not.toHaveBeenCalled();
  });

  it('succeeds when under the rate limit', async () => {
    vi.mocked(getServerSession).mockResolvedValue(mockSession);
    vi.mocked(prisma.trip.findFirst).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findFirst>>);
    vi.mocked(prisma.trip.findUnique).mockResolvedValue(mockPublicTrip as Awaited<ReturnType<typeof prisma.trip.findUnique>>);
    vi.mocked(prisma.notification.create).mockResolvedValue({} as Awaited<ReturnType<typeof prisma.notification.create>>);

    const res = await POST(makeRequest({ itemId: 'trip-1', itemType: 'trip' }));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(mockCheckRateLimit).toHaveBeenCalledOnce();
  });
});
