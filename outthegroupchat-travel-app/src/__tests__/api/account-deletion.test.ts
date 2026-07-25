/**
 * Unit tests for DELETE /api/users/me/delete (Day 13 — GDPR account deletion).
 *
 * The route permanently deletes the caller's account. Most data is removed by
 * DB `onDelete: Cascade` on `user.delete`; three no-cascade relations
 * (MeetupInvite.invitedBy, Trip.ownerId, Crew.requestedById) are cleared first
 * in the same transaction. Prisma/NextAuth/logger/sentry are mocked in
 * setup.ts; rate-limit is mocked locally to avoid Upstash calls.
 *
 * Because prisma is mocked, DB cascade does not run — these tests assert that
 * the explicit pre-clear deleteMany calls and the final user.delete fire with
 * the correct scoping (cascade coverage), plus the auth/confirm/limit guards.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';

vi.mock('@/lib/rate-limit', () => ({
  apiRateLimiter: null,
  aiRateLimiter: null,
  authRateLimiter: null,
  checkRateLimit: vi
    .fn()
    .mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: 0 }),
  getRateLimitHeaders: vi.fn().mockReturnValue({}),
}));

import { DELETE } from '@/app/api/users/me/delete/route';
import { checkRateLimit } from '@/lib/rate-limit';

const mockCheckRateLimit = vi.mocked(checkRateLimit);
const mockGetServerSession = vi.mocked(getServerSession);

const mockPrisma = prisma as unknown as {
  meetupInvite: { deleteMany: ReturnType<typeof vi.fn> };
  trip: { deleteMany: ReturnType<typeof vi.fn> };
  crew: { deleteMany: ReturnType<typeof vi.fn> };
  user: { delete: ReturnType<typeof vi.fn> };
  $transaction: ReturnType<typeof vi.fn>;
};

const USER_ID = 'user-del-1';
const sessionFor = (id: string) => ({
  user: { id, name: 'Tester', email: `${id}@example.com` },
  expires: '2099-01-01',
});

function makeRequest(body?: unknown): NextRequest {
  const init: { method: string; headers: Record<string, string>; body?: string } = {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) init.body = JSON.stringify(body);
  return new NextRequest('http://localhost/api/users/me/delete', init);
}

beforeEach(() => {
  vi.clearAllMocks();
  // clearAllMocks keeps implementations, so the local rate-limit pass-through
  // and the setup.ts $transaction array impl persist. Re-arm defensively.
  mockCheckRateLimit.mockResolvedValue({ success: true, limit: 100, remaining: 99, reset: 0 });
  mockPrisma.$transaction.mockImplementation((ops: unknown) =>
    Array.isArray(ops) ? Promise.all(ops) : Promise.resolve(ops)
  );
});

describe('DELETE /api/users/me/delete', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetServerSession.mockResolvedValueOnce(null);

    const res = await DELETE(makeRequest({ confirm: 'DELETE' }));
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error).toBe('Unauthorized');
    expect(mockPrisma.user.delete).not.toHaveBeenCalled();
  });

  it('returns 429 when rate-limited', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor(USER_ID));
    mockCheckRateLimit.mockResolvedValueOnce({ success: false, limit: 100, remaining: 0, reset: 0 });

    const res = await DELETE(makeRequest({ confirm: 'DELETE' }));
    expect(res.status).toBe(429);
    expect(mockPrisma.user.delete).not.toHaveBeenCalled();
  });

  it('returns 400 when the body is missing / unparseable', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor(USER_ID));

    const res = await DELETE(makeRequest()); // no body
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(mockPrisma.user.delete).not.toHaveBeenCalled();
  });

  it('returns 400 when confirmation string is wrong', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor(USER_ID));

    const res = await DELETE(makeRequest({ confirm: 'nope' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(mockPrisma.user.delete).not.toHaveBeenCalled();
  });

  it('returns 200 and clears all no-cascade relations + deletes the user (cascade coverage)', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor(USER_ID));
    mockPrisma.meetupInvite.deleteMany.mockResolvedValueOnce({ count: 1 });
    mockPrisma.trip.deleteMany.mockResolvedValueOnce({ count: 0 });
    mockPrisma.crew.deleteMany.mockResolvedValueOnce({ count: 2 });
    mockPrisma.user.delete.mockResolvedValueOnce({ id: USER_ID });

    const res = await DELETE(makeRequest({ confirm: 'DELETE' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);

    // No-cascade pre-clears, each scoped to the caller.
    expect(mockPrisma.meetupInvite.deleteMany).toHaveBeenCalledWith({
      where: { invitedBy: USER_ID },
    });
    expect(mockPrisma.trip.deleteMany).toHaveBeenCalledWith({ where: { ownerId: USER_ID } });
    expect(mockPrisma.crew.deleteMany).toHaveBeenCalledWith({
      where: { requestedById: USER_ID },
    });
    // Final cascade-triggering delete, scoped to the caller only.
    expect(mockPrisma.user.delete).toHaveBeenCalledWith({ where: { id: USER_ID } });
    // All done atomically.
    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('treats an already-deleted account (P2025) as idempotent success', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor(USER_ID));
    mockPrisma.$transaction.mockImplementationOnce(() => {
      const err = Object.assign(new Error('Record to delete does not exist'), { code: 'P2025' });
      return Promise.reject(err);
    });

    const res = await DELETE(makeRequest({ confirm: 'DELETE' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
  });

  it('returns 500 on an unexpected database error', async () => {
    mockGetServerSession.mockResolvedValueOnce(sessionFor(USER_ID));
    mockPrisma.$transaction.mockImplementationOnce(() =>
      Promise.reject(new Error('DB connection lost'))
    );

    const res = await DELETE(makeRequest({ confirm: 'DELETE' }));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error).toBe('Failed to delete account');
  });
});
