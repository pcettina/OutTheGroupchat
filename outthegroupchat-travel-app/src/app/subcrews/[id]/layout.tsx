import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { prisma } from '@/lib/prisma';
import { buildSubCrewOgMetadata } from '@/lib/og/build-metadata';

/**
 * Server layout wrapper emitting Open Graph / Twitter metadata for a SubCrew
 * share link. SubCrews are member-gated, so the card names only the Topic and
 * a member count — never member identities.
 */
export async function generateMetadata({
  params,
}: {
  params: { id: string };
}): Promise<Metadata> {
  try {
    const subCrew = await prisma.subCrew.findUnique({
      where: { id: params.id },
      select: {
        topic: { select: { displayName: true } },
        _count: { select: { members: true } },
      },
    });
    if (!subCrew) return buildSubCrewOgMetadata(null);
    return buildSubCrewOgMetadata({
      topicDisplayName: subCrew.topic?.displayName ?? null,
      memberCount: subCrew._count.members,
    });
  } catch {
    return buildSubCrewOgMetadata(null);
  }
}

export default function SubCrewLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
