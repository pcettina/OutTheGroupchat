import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { authOptions } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { captureException } from '@/lib/sentry';
import { apiRateLimiter, checkRateLimit, getRateLimitHeaders } from '@/lib/rate-limit';
import { toIcsUtc, escapeIcsText, foldLine } from '@/lib/ics';

type RouteParams = { params: { id: string } };

/**
 * GET /api/meetups/[id]/ics
 * Return a downloadable RFC 5545 VCALENDAR file for a single meetup.
 * Access mirrors the GET /api/meetups/[id] visibility gate:
 *   - Host always (including cancelled).
 *   - PUBLIC: every authenticated user.
 *   - CREW: caller must have an ACCEPTED Crew record with the host.
 *   - INVITE_ONLY: caller must have a MeetupInvite row for this meetup.
 *   - PRIVATE: host only.
 * Cancelled meetups are hidden from non-hosts (404). The exported VEVENT carries
 * STATUS:CANCELLED when the meetup is cancelled, else STATUS:CONFIRMED.
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const rl = await checkRateLimit(apiRateLimiter, `meetup-ics:${session.user.id}`);
    if (!rl.success) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429, headers: getRateLimitHeaders(rl) }
      );
    }

    const { id } = params;
    const userId = session.user.id;

    const meetup = await prisma.meetup.findUnique({
      where: { id },
      include: {
        venue: true,
        host: { select: { id: true, name: true } },
      },
    });

    if (!meetup) {
      return NextResponse.json({ success: false, error: 'Meetup not found' }, { status: 404 });
    }

    const isHost = meetup.hostId === userId;

    // Cancelled meetups are hidden from everyone except the host.
    if (meetup.cancelled && !isHost) {
      return NextResponse.json({ success: false, error: 'Meetup not found' }, { status: 404 });
    }

    // Visibility gate for non-hosts (mirrors the GET /api/meetups/[id] handler).
    if (!isHost) {
      if (meetup.visibility === 'PRIVATE') {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }

      if (meetup.visibility === 'CREW') {
        const crewRecord = await prisma.crew.findFirst({
          where: {
            status: 'ACCEPTED',
            OR: [
              { userAId: userId, userBId: meetup.hostId },
              { userAId: meetup.hostId, userBId: userId },
            ],
          },
        });
        if (!crewRecord) {
          return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
        }
      }

      if (meetup.visibility === 'INVITE_ONLY') {
        const invite = await prisma.meetupInvite.findUnique({
          where: { meetupId_userId: { meetupId: id, userId } },
        });
        if (!invite) {
          return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
        }
      }
    }

    // Resolve start/end. Fall back to a 2-hour block when endsAt is null.
    const dtStart = meetup.scheduledAt;
    const dtEnd =
      meetup.endsAt ?? new Date(meetup.scheduledAt.getTime() + 2 * 60 * 60 * 1000);

    // Compose LOCATION from venue name/override and address when present.
    const locationName = meetup.venueName ?? meetup.venue?.name ?? '';
    const locationParts = [locationName, meetup.venue?.address ?? '']
      .map((p) => p.trim())
      .filter((p) => p.length > 0);
    const location = locationParts.join(', ');

    const lines: string[] = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//OutTheGroupchat//Meetup//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${meetup.id}@outthegroupchat`,
      `DTSTAMP:${toIcsUtc(new Date())}`,
      `DTSTART:${toIcsUtc(dtStart)}`,
      `DTEND:${toIcsUtc(dtEnd)}`,
      foldLine(`SUMMARY:${escapeIcsText(meetup.title)}`),
      foldLine(`DESCRIPTION:${escapeIcsText(meetup.description ?? '')}`),
    ];

    if (location.length > 0) {
      lines.push(foldLine(`LOCATION:${escapeIcsText(location)}`));
    }

    if (meetup.venue?.latitude != null && meetup.venue?.longitude != null) {
      lines.push(`GEO:${meetup.venue.latitude};${meetup.venue.longitude}`);
    }

    lines.push(`STATUS:${meetup.cancelled ? 'CANCELLED' : 'CONFIRMED'}`);
    lines.push('END:VEVENT');
    lines.push('END:VCALENDAR');

    const ics = lines.join('\r\n');

    return new NextResponse(ics, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="meetup-${meetup.id}.ics"`,
      },
    });
  } catch (error) {
    captureException(error);
    logger.error({ error }, '[MEETUP_ICS] Failed to generate calendar');
    return NextResponse.json({ error: 'Failed to generate calendar' }, { status: 500 });
  }
}
