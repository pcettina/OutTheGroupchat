import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { prisma } from '@/lib/prisma';
import { buildProfileOgMetadata } from '@/lib/og/build-metadata';

/**
 * Server layout wrapper emitting Open Graph / Twitter metadata for a member's
 * public profile share link. Exposes only display-level identity (name, bio,
 * city, avatar) — the same fields the public profile GET route projects.
 */
export async function generateMetadata({
  params,
}: {
  params: { userId: string };
}): Promise<Metadata> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: params.userId },
      select: {
        name: true,
        bio: true,
        city: true,
        crewLabel: true,
        image: true,
      },
    });
    return buildProfileOgMetadata(user);
  } catch {
    return buildProfileOgMetadata(null);
  }
}

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
