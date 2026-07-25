import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { captureException } from '@/lib/sentry';
import { apiRateLimiter, checkRateLimit, getRateLimitHeaders } from '@/lib/rate-limit';

/**
 * DELETE /api/users/me/delete
 * Permanently delete the authenticated user's account and ALL associated data
 * (GDPR right-to-erasure).
 *
 * Requires a typed confirmation in the body (`{ "confirm": "DELETE" }`) so an
 * accidental fetch can never wipe an account. Rate-limited on the caller's id.
 *
 * Data covered:
 *  - Most User-referencing rows are removed by DB `onDelete: Cascade` when the
 *    `User` row is deleted: Account, Session, Crew (userA/userB), Meetup (host),
 *    MeetupAttendee, MeetupInvite (received), CheckIn, Intent, SubCrewMember,
 *    CrewRelationshipSetting, HeatmapContribution (all presence/location
 *    history), Notification, NotificationPreference, UserBlock, Report, Poll,
 *    PollResponse, Post, feed comments (ActivityComment/TripComment), follows.
 *  - Three relations have NO cascade FK and are cleared explicitly first, else
 *    the final delete throws a foreign-key violation:
 *      1. MeetupInvite.inviter  (invitedBy)     — invites this user SENT
 *      2. Trip.owner            (ownerId)       — archived trips this user owns
 *      3. Crew.requestedBy      (requestedById) — defensive; userA/userB cascade
 *         already removes these, but we clear them to be safe.
 *
 * Everything runs in one transaction so a partial failure rolls back and the
 * account is never left half-deleted.
 */

const bodySchema = z.object({
  // Explicit typed confirmation — the client must send the literal string.
  confirm: z.literal('DELETE'),
});

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const rl = await checkRateLimit(apiRateLimiter, `user-delete:${userId}`);
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429, headers: getRateLimitHeaders(rl) }
      );
    }

    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Missing confirmation body' },
        { status: 400 }
      );
    }

    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Confirmation required — send { "confirm": "DELETE" }',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    try {
      await prisma.$transaction([
        // No-cascade FKs — clear before deleting the User row.
        prisma.meetupInvite.deleteMany({ where: { invitedBy: userId } }),
        prisma.trip.deleteMany({ where: { ownerId: userId } }),
        prisma.crew.deleteMany({ where: { requestedById: userId } }),
        // Cascades everything else (presence/location history included).
        prisma.user.delete({ where: { id: userId } }),
      ]);
    } catch (txError) {
      // P2025 = record already gone (double-submit); treat as success so the
      // client can complete sign-out cleanly.
      if (
        typeof txError === 'object' &&
        txError !== null &&
        'code' in txError &&
        (txError as { code?: string }).code === 'P2025'
      ) {
        logger.info({ userId }, '[USER_ME_DELETE] account already deleted (idempotent)');
        return NextResponse.json({ success: true, message: 'Account deleted' });
      }
      throw txError;
    }

    logger.info({ userId }, '[USER_ME_DELETE] account and all data permanently deleted');
    return NextResponse.json({ success: true, message: 'Account deleted' });
  } catch (error) {
    captureException(error);
    logger.error({ error }, '[USER_ME_DELETE] Failed to delete account');
    return NextResponse.json(
      { success: false, error: 'Failed to delete account' },
      { status: 500 }
    );
  }
}
