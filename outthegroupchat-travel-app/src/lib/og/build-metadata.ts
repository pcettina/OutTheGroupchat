import type { Metadata } from 'next';

/**
 * Pure builders that turn fetched entity data into Next.js `Metadata` for
 * Open Graph / Twitter share previews on dynamic pages.
 *
 * Privacy is the load-bearing concern here: a share preview is served to
 * unauthenticated crawlers, so anything these functions put in the card is
 * effectively public. The rules below are deliberately conservative —
 * non-public entities fall back to a generic, identity-free card.
 *
 * These are pure and side-effect-free so they can be unit-tested directly;
 * the `generateMetadata` layout wrappers do the fetching.
 */

export const SITE_NAME = 'OutTheGroupchat';

const GENERIC_DESCRIPTION =
  'The social media app that wants to get you off your phone. Real plans with real people — tonight.';

/** Truncate to a sensible OG-description length on a word boundary. */
export function clampDescription(text: string, max = 160): string {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  if (trimmed.length <= max) return trimmed;
  const slice = trimmed.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 40 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
}

// ── Meetup ─────────────────────────────────────────────────────────────────

export type MeetupVisibility = 'PUBLIC' | 'CREW' | 'INVITE_ONLY' | 'PRIVATE';

export interface MeetupOgInput {
  title: string;
  description: string | null;
  visibility: MeetupVisibility;
  venueName: string | null;
  cityName: string | null;
  scheduledAt: Date | string;
  cancelled: boolean;
}

/**
 * Only PUBLIC meetups expose their real title/description in a share preview.
 * CREW / INVITE_ONLY / PRIVATE meetups get a generic card so a leaked link
 * never reveals who/what/where to a non-member.
 */
export function buildMeetupOgMetadata(input: MeetupOgInput | null): Metadata {
  if (!input || input.visibility !== 'PUBLIC') {
    return genericCard('A meetup on OutTheGroupchat');
  }

  const whenWhere = [
    formatWhen(input.scheduledAt),
    input.venueName ?? undefined,
    input.cityName ?? undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  const base = input.description?.trim() || 'Join this meetup on OutTheGroupchat.';
  const description = clampDescription(whenWhere ? `${whenWhere} — ${base}` : base);
  const title = input.cancelled ? `Cancelled: ${input.title}` : input.title;

  return card(title, description);
}

// ── Profile ────────────────────────────────────────────────────────────────

export interface ProfileOgInput {
  name: string | null;
  bio: string | null;
  city: string | null;
  crewLabel: string | null;
  image: string | null;
}

export function buildProfileOgMetadata(input: ProfileOgInput | null): Metadata {
  if (!input) return genericCard('A member of OutTheGroupchat');

  const name = input.name?.trim() || 'A member';
  const title = `${name} on OutTheGroupchat`;
  const descBase =
    input.bio?.trim() ||
    (input.city?.trim() ? `Meeting up in ${input.city.trim()}.` : GENERIC_DESCRIPTION);

  const meta = card(title, clampDescription(descBase));
  if (input.image) {
    meta.openGraph = { ...meta.openGraph, images: [{ url: input.image }] };
    meta.twitter = { ...meta.twitter, images: [input.image] };
  }
  return meta;
}

// ── SubCrew ──────────────────────────────────────────────────────────────────

export interface SubCrewOgInput {
  topicDisplayName: string | null;
  memberCount: number;
}

/**
 * SubCrews are always member-gated (no public visibility). The card names the
 * Topic (non-sensitive) but never member identities.
 */
export function buildSubCrewOgMetadata(input: SubCrewOgInput | null): Metadata {
  if (!input) return genericCard('A Crew is forming on OutTheGroupchat');

  const topic = input.topicDisplayName?.trim();
  const title = topic
    ? `A Crew is forming around ${topic}`
    : 'A Crew is forming on OutTheGroupchat';
  const description = clampDescription(
    `${input.memberCount} ${input.memberCount === 1 ? 'person is' : 'people are'} in. Real plans with real people — tonight.`
  );
  return card(title, description);
}

// ── helpers ──────────────────────────────────────────────────────────────────

function formatWhen(when: Date | string): string {
  const d = when instanceof Date ? when : new Date(when);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function card(title: string, description: string): Metadata {
  return {
    title,
    description,
    openGraph: { type: 'website', siteName: SITE_NAME, title, description },
    twitter: { card: 'summary_large_image', title, description },
  };
}

function genericCard(title: string): Metadata {
  return card(title, GENERIC_DESCRIPTION);
}
