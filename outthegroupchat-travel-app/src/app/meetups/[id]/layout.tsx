import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { prisma } from '@/lib/prisma';
import { buildMeetupOgMetadata } from '@/lib/og/build-metadata';

/**
 * Server layout wrapper that emits Open Graph / Twitter metadata for a meetup
 * share link. The page itself is a client component, so metadata lives here.
 * Only PUBLIC meetups expose real details (enforced in `buildMeetupOgMetadata`).
 */
export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  try {
    const meetup = await prisma.meetup.findUnique({
      where: { id: params.id },
      select: {
        title: true,
        description: true,
        visibility: true,
        venueName: true,
        scheduledAt: true,
        cancelled: true,
        city: { select: { name: true } },
      },
    });
    if (!meetup) return buildMeetupOgMetadata(null);
    return buildMeetupOgMetadata({
      title: meetup.title,
      description: meetup.description,
      visibility: meetup.visibility,
      venueName: meetup.venueName,
      cityName: meetup.city?.name ?? null,
      scheduledAt: meetup.scheduledAt,
      cancelled: meetup.cancelled,
    });
  } catch {
    return buildMeetupOgMetadata(null);
  }
}

export default function MeetupLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
