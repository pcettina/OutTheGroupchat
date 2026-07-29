import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { checkRateLimit, getRateLimitHeaders } from '@/lib/rate-limit';
import { captureException } from '@/lib/sentry';

// Force dynamic rendering — this route reads request.url query params
export const dynamic = 'force-dynamic';

/**
 * Account-enumeration guard.
 *
 * The `exists` boolean this route returns IS an account-enumeration primitive:
 * an unauthenticated caller could probe arbitrary addresses and learn which
 * ones have an account. The per-IP rate limit below is only a speed bump, and
 * it fails OPEN whenever UPSTASH_REDIS_REST_* is unset (checkRateLimit returns
 * success for a null limiter), which is the case in production today.
 *
 * No first-party UI calls this endpoint — the only consumer is the server-side
 * n8n automation (see docs/N8N_BETA_NEWSLETTER_INTEGRATION.md), which already
 * holds N8N_API_KEY for the sibling POST /api/beta/signup. So the signal is now
 * gated on that same shared secret. Untrusted callers get an identical 401 for
 * every address, with no database read at all — uniform in shape and in timing.
 *
 * Fails CLOSED: if N8N_API_KEY is unset there is no way to distinguish a trusted
 * caller, so every request is rejected rather than answered. That matches the
 * behavior of /api/beta/signup and keeps a missing env var from silently
 * reopening the oracle.
 */
function isTrustedCaller(req: NextRequest): boolean {
  const expected = process.env.N8N_API_KEY?.trim();
  if (!expected) return false;

  const provided = req.headers.get('x-api-key')?.trim();
  if (!provided) return false;

  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  // timingSafeEqual throws on length mismatch; the length itself is not secret.
  if (providedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(providedBuf, expectedBuf);
}

const StatusQuerySchema = z.object({
  email: z.string().email('Invalid email format'),
});

// Beta status rate limiter — 10 requests per minute per IP, backed by Upstash Redis.
// Falls back to allow-all when Redis env vars are missing (matches the convention in
// src/lib/rate-limit.ts so local dev and tests without UPSTASH_* keys still work).
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL?.trim();
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
const isRedisConfigured = !!(REDIS_URL && REDIS_TOKEN);

const betaStatusRateLimiter: Ratelimit | null = isRedisConfigured
  ? new Ratelimit({
      redis: new Redis({ url: REDIS_URL!, token: REDIS_TOKEN! }),
      limiter: Ratelimit.slidingWindow(10, '60 s'),
      analytics: true,
      prefix: 'ratelimit:beta-status',
    })
  : null;

export async function GET(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      req.headers.get('x-real-ip') ??
      'anonymous';

    const rateLimitResult = await checkRateLimit(
      betaStatusRateLimiter,
      `beta-status:${ip}`
    );
    if (!rateLimitResult.success) {
      logger.warn({ ip, context: 'BETA_STATUS' }, 'Rate limit exceeded');
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429, headers: getRateLimitHeaders(rateLimitResult) }
      );
    }

    // Auth gate BEFORE any parsing or DB access: an untrusted caller must not be
    // able to use this route as an account oracle (or even as an email-syntax
    // validator). Same 401 body for every input, so nothing leaks.
    if (!isTrustedCaller(req)) {
      logger.warn(
        { ip, context: 'BETA_STATUS' },
        'Rejected unauthorized beta status lookup'
      );
      return NextResponse.json(
        { error: 'Unauthorized - Invalid API key' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');

    if (!email) {
      return NextResponse.json(
        { error: 'Email parameter is required' },
        { status: 400 }
      );
    }

    const parseResult = StatusQuerySchema.safeParse({ email });
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    const normalizedEmail = parseResult.data.email.toLowerCase();

    // Data minimization: omit betaSignupDate, newsletterSubscribed, newsletterSubscribedAt, and
    // email from the response. Exposing those fields to unauthenticated callers would allow
    // account enumeration and reveal account metadata. Only passwordInitialized is returned
    // because it is required by the client to decide which onboarding flow to show.
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        passwordInitialized: true,
      },
    });

    if (!user) {
      return NextResponse.json({
        exists: false,
        passwordInitialized: false,
      });
    }

    return NextResponse.json({
      exists: true,
      passwordInitialized: user.passwordInitialized,
    });
  } catch (error) {
    captureException(error, { route: 'api/beta/status', method: 'GET' });
    logger.error({ err: error, context: 'BETA_STATUS' }, 'Error checking beta status');
    return NextResponse.json(
      { error: 'Unable to check status' },
      { status: 500 }
    );
  }
}
