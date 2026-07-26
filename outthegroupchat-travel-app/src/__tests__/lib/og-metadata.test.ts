/**
 * Tests for the pure Open Graph / Twitter metadata builders used by the
 * dynamic-page share previews (BUILD_PLAN Day 14 S1).
 *
 * NOTE: vitest only collects *.test.ts here (not .tsx). These assert the pure
 * builders directly — the `generateMetadata` layout wrappers are thin fetch
 * shells around them and are not render-tested.
 */
import { describe, it, expect } from 'vitest';
import {
  buildMeetupOgMetadata,
  buildProfileOgMetadata,
  buildSubCrewOgMetadata,
  clampDescription,
  SITE_NAME,
  type MeetupOgInput,
  type ProfileOgInput,
  type SubCrewOgInput,
} from '@/lib/og/build-metadata';

function meetup(overrides: Partial<MeetupOgInput> = {}): MeetupOgInput {
  return {
    title: 'Rooftop hang',
    description: 'Sunset drinks and good company.',
    visibility: 'PUBLIC',
    venueName: 'The Skylark',
    cityName: 'New York',
    scheduledAt: new Date('2026-08-01T23:00:00.000Z'),
    cancelled: false,
    ...overrides,
  };
}

function profile(overrides: Partial<ProfileOgInput> = {}): ProfileOgInput {
  return {
    name: 'Alex Rivera',
    bio: 'Always down for a late-night taco run.',
    city: 'Brooklyn',
    crewLabel: 'Crew',
    image: null,
    ...overrides,
  };
}

function subcrew(overrides: Partial<SubCrewOgInput> = {}): SubCrewOgInput {
  return { topicDisplayName: 'Live Music', memberCount: 4, ...overrides };
}

describe('clampDescription', () => {
  it('leaves short text untouched (only whitespace-normalized)', () => {
    expect(clampDescription('hello   world')).toBe('hello world');
  });

  it('truncates long text on a word boundary with an ellipsis', () => {
    const long = 'word '.repeat(60).trim(); // 300+ chars
    const out = clampDescription(long, 40);
    expect(out.length).toBeLessThanOrEqual(40);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toContain('  ');
  });
});

describe('buildMeetupOgMetadata', () => {
  it('exposes real title + when/where for PUBLIC meetups', () => {
    const meta = buildMeetupOgMetadata(meetup());
    expect(meta.title).toBe('Rooftop hang');
    expect(meta.description).toContain('The Skylark');
    expect(meta.description).toContain('New York');
    expect(meta.description).toContain('Sunset drinks');
    expect(meta.openGraph?.siteName).toBe(SITE_NAME);
    expect((meta.twitter as { card?: string } | undefined)?.card).toBe(
      'summary_large_image'
    );
  });

  it('prefixes cancelled meetups', () => {
    const meta = buildMeetupOgMetadata(meetup({ cancelled: true }));
    expect(meta.title).toBe('Cancelled: Rooftop hang');
  });

  it.each(['CREW', 'INVITE_ONLY', 'PRIVATE'] as const)(
    'returns a generic identity-free card for %s visibility',
    (visibility) => {
      const meta = buildMeetupOgMetadata(meetup({ visibility }));
      expect(meta.title).toBe('A meetup on OutTheGroupchat');
      expect(meta.description).not.toContain('Rooftop hang');
      expect(meta.description).not.toContain('The Skylark');
    }
  );

  it('returns a generic card for null input', () => {
    const meta = buildMeetupOgMetadata(null);
    expect(meta.title).toBe('A meetup on OutTheGroupchat');
  });
});

describe('buildProfileOgMetadata', () => {
  it('uses name + bio', () => {
    const meta = buildProfileOgMetadata(profile());
    expect(meta.title).toBe('Alex Rivera on OutTheGroupchat');
    expect(meta.description).toContain('taco run');
  });

  it('falls back to city when bio is absent', () => {
    const meta = buildProfileOgMetadata(profile({ bio: null }));
    expect(meta.description).toContain('Brooklyn');
  });

  it('attaches the avatar image when present', () => {
    const meta = buildProfileOgMetadata(profile({ image: 'https://cdn.example/a.png' }));
    expect(meta.openGraph?.images).toEqual([{ url: 'https://cdn.example/a.png' }]);
    expect(meta.twitter?.images).toEqual(['https://cdn.example/a.png']);
  });

  it('omits images when no avatar', () => {
    const meta = buildProfileOgMetadata(profile({ image: null }));
    expect(meta.openGraph?.images).toBeUndefined();
  });

  it('returns a generic card for null input', () => {
    const meta = buildProfileOgMetadata(null);
    expect(meta.title).toBe('A member of OutTheGroupchat');
  });
});

describe('buildSubCrewOgMetadata', () => {
  it('names the topic but never member identities', () => {
    const meta = buildSubCrewOgMetadata(subcrew());
    expect(meta.title).toBe('A Crew is forming around Live Music');
    expect(meta.description).toContain('4 people are in');
  });

  it('uses singular grammar for one member', () => {
    const meta = buildSubCrewOgMetadata(subcrew({ memberCount: 1 }));
    expect(meta.description).toContain('1 person is in');
  });

  it('falls back to generic title when topic missing', () => {
    const meta = buildSubCrewOgMetadata(subcrew({ topicDisplayName: null }));
    expect(meta.title).toBe('A Crew is forming on OutTheGroupchat');
  });

  it('returns a generic card for null input', () => {
    const meta = buildSubCrewOgMetadata(null);
    expect(meta.title).toBe('A Crew is forming on OutTheGroupchat');
  });
});
