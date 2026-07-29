/**
 * Unit tests for `@/lib/chat/thread-access` (Day 15 group chat).
 *
 * This module is the single source of truth for chat access control. It takes a
 * narrow, structural `ChatPrismaClient`, so these tests inject a hand-rolled
 * fake client that actually honours the `where` clauses the module passes. That
 * matters for the `DECLINED` case: the RSVP filter lives in the query, so a fake
 * that ignored `where` would make the test pass for the wrong reason.
 *
 * No route, no HTTP, no prisma singleton — pure resolver semantics.
 */

import { describe, it, expect } from 'vitest';
import type { MessageThreadScope } from '@prisma/client';
import {
  resolveGroupMembership,
  resolveThreadMembership,
  canPostToThread,
  type ChatPrismaClient,
} from '@/lib/chat/thread-access';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
const ALICE = 'cluseralice000000000000001';
const BOB = 'cluserbob00000000000000002';
const CAROL = 'clusercarol000000000000003';
const STRANGER = 'cluserstranger00000000004';

const SUBCREW_ID = 'clsubcrew0000000000000001';
const MEETUP_ID = 'clmeetup00000000000000001';
const SUBCREW_THREAD = 'clthreadsubcrew0000000001';
const MEETUP_THREAD = 'clthreadmeetup00000000001';
const ORPHAN_THREAD = 'clthreadorphan00000000001';

type AttendeeStatusLike = 'GOING' | 'MAYBE' | 'DECLINED';

type ThreadRow = {
  id: string;
  scope: MessageThreadScope;
  subCrewId: string | null;
  meetupId: string | null;
};

type SubCrewMemberSeed = { subCrewId: string; userId: string };
type AttendeeSeed = { meetupId: string; userId: string; status: AttendeeStatusLike };

/**
 * A fake `ChatPrismaClient` backed by in-memory rows that applies the same
 * filters a real database would, including the `status: { not: 'DECLINED' }`
 * predicate on meetup attendees.
 */
function makeClient(seed: {
  threads?: ThreadRow[];
  subCrewMembers?: SubCrewMemberSeed[];
  attendees?: AttendeeSeed[];
}): ChatPrismaClient {
  const threads = seed.threads ?? [];
  const subCrewMembers = seed.subCrewMembers ?? [];
  const attendees = seed.attendees ?? [];

  return {
    messageThread: {
      findUnique: async ({ where }) =>
        threads.find((thread) => thread.id === where.id) ?? null,
    },
    subCrewMember: {
      findMany: async ({ where }) =>
        subCrewMembers
          .filter((row) => row.subCrewId === where.subCrewId)
          .map((row) => ({ userId: row.userId })),
    },
    meetupAttendee: {
      findMany: async ({ where }) =>
        attendees
          .filter(
            (row) => row.meetupId === where.meetupId && row.status !== where.status.not
          )
          .map((row) => ({ userId: row.userId })),
    },
  };
}

/** A client seeded with one SubCrew thread and one Meetup thread. */
function defaultClient(): ChatPrismaClient {
  return makeClient({
    threads: [
      {
        id: SUBCREW_THREAD,
        scope: 'SUBCREW' as MessageThreadScope,
        subCrewId: SUBCREW_ID,
        meetupId: null,
      },
      {
        id: MEETUP_THREAD,
        scope: 'MEETUP' as MessageThreadScope,
        subCrewId: null,
        meetupId: MEETUP_ID,
      },
      {
        // Defensive fixture: scope says SUBCREW but the anchor column is null.
        id: ORPHAN_THREAD,
        scope: 'SUBCREW' as MessageThreadScope,
        subCrewId: null,
        meetupId: null,
      },
    ],
    subCrewMembers: [
      { subCrewId: SUBCREW_ID, userId: ALICE },
      { subCrewId: SUBCREW_ID, userId: BOB },
    ],
    attendees: [
      { meetupId: MEETUP_ID, userId: ALICE, status: 'GOING' },
      { meetupId: MEETUP_ID, userId: BOB, status: 'MAYBE' },
      { meetupId: MEETUP_ID, userId: CAROL, status: 'DECLINED' },
    ],
  });
}

// ---------------------------------------------------------------------------
// resolveThreadMembership
// ---------------------------------------------------------------------------
describe('resolveThreadMembership', () => {
  it('resolves a SubCrew thread for a SubCrew member', async () => {
    const membership = await resolveThreadMembership(defaultClient(), ALICE, SUBCREW_THREAD);

    expect(membership).not.toBeNull();
    expect(membership).toEqual({
      threadId: SUBCREW_THREAD,
      scope: 'SUBCREW',
      scopeId: SUBCREW_ID,
      memberIds: [ALICE, BOB],
    });
  });

  it('resolves a Meetup thread for a non-DECLINED attendee', async () => {
    const membership = await resolveThreadMembership(defaultClient(), BOB, MEETUP_THREAD);

    expect(membership).not.toBeNull();
    expect(membership?.scope).toBe('MEETUP');
    expect(membership?.scopeId).toBe(MEETUP_ID);
    // CAROL declined, so she is not part of the derived member list at all.
    expect(membership?.memberIds).toEqual([ALICE, BOB]);
    expect(membership?.memberIds).not.toContain(CAROL);
  });

  it('returns null for an attendee whose RSVP is DECLINED', async () => {
    const membership = await resolveThreadMembership(defaultClient(), CAROL, MEETUP_THREAD);

    expect(membership).toBeNull();
  });

  it('returns null for a stranger who belongs to neither group', async () => {
    const client = defaultClient();

    await expect(resolveThreadMembership(client, STRANGER, SUBCREW_THREAD)).resolves.toBeNull();
    await expect(resolveThreadMembership(client, STRANGER, MEETUP_THREAD)).resolves.toBeNull();
  });

  it('returns null for an unknown thread id (never throws, never leaks existence)', async () => {
    const membership = await resolveThreadMembership(
      defaultClient(),
      ALICE,
      'clthreadnope00000000000001'
    );

    expect(membership).toBeNull();
  });

  it('returns null when the thread exists but its anchor column is null', async () => {
    const membership = await resolveThreadMembership(defaultClient(), ALICE, ORPHAN_THREAD);

    expect(membership).toBeNull();
  });

  it('passes the DECLINED-exclusion filter through to the attendee query', async () => {
    const seen: Array<Record<string, unknown>> = [];
    const client = makeClient({
      threads: [
        {
          id: MEETUP_THREAD,
          scope: 'MEETUP' as MessageThreadScope,
          subCrewId: null,
          meetupId: MEETUP_ID,
        },
      ],
      attendees: [{ meetupId: MEETUP_ID, userId: ALICE, status: 'GOING' }],
    });
    const spied: ChatPrismaClient = {
      ...client,
      meetupAttendee: {
        findMany: (args) => {
          seen.push(args.where as unknown as Record<string, unknown>);
          return client.meetupAttendee.findMany(args);
        },
      },
    };

    await resolveThreadMembership(spied, ALICE, MEETUP_THREAD);

    expect(seen).toEqual([{ meetupId: MEETUP_ID, status: { not: 'DECLINED' } }]);
  });
});

// ---------------------------------------------------------------------------
// resolveGroupMembership (bootstrap path — no thread row required)
// ---------------------------------------------------------------------------
describe('resolveGroupMembership', () => {
  it('resolves SUBCREW scope from SubCrewMember rows', async () => {
    const membership = await resolveGroupMembership(
      defaultClient(),
      BOB,
      'SUBCREW' as MessageThreadScope,
      SUBCREW_ID
    );

    expect(membership).toEqual({ memberIds: [ALICE, BOB] });
  });

  it('resolves MEETUP scope from non-DECLINED MeetupAttendee rows', async () => {
    const membership = await resolveGroupMembership(
      defaultClient(),
      ALICE,
      'MEETUP' as MessageThreadScope,
      MEETUP_ID
    );

    expect(membership).toEqual({ memberIds: [ALICE, BOB] });
  });

  it('returns null for a DECLINED attendee in MEETUP scope', async () => {
    const membership = await resolveGroupMembership(
      defaultClient(),
      CAROL,
      'MEETUP' as MessageThreadScope,
      MEETUP_ID
    );

    expect(membership).toBeNull();
  });

  it('returns null for a non-member in SUBCREW scope', async () => {
    const membership = await resolveGroupMembership(
      defaultClient(),
      STRANGER,
      'SUBCREW' as MessageThreadScope,
      SUBCREW_ID
    );

    expect(membership).toBeNull();
  });

  it('returns null for a group with no members at all (missing/empty group)', async () => {
    const membership = await resolveGroupMembership(
      makeClient({}),
      ALICE,
      'SUBCREW' as MessageThreadScope,
      'clsubcrewghost0000000001'
    );

    expect(membership).toBeNull();
  });

  it('does not consult the SubCrew table when resolving MEETUP scope', async () => {
    let subCrewCalls = 0;
    const base = defaultClient();
    const client: ChatPrismaClient = {
      ...base,
      subCrewMember: {
        findMany: (args) => {
          subCrewCalls += 1;
          return base.subCrewMember.findMany(args);
        },
      },
    };

    await resolveGroupMembership(client, ALICE, 'MEETUP' as MessageThreadScope, MEETUP_ID);

    expect(subCrewCalls).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// canPostToThread (pure predicate)
// ---------------------------------------------------------------------------
describe('canPostToThread', () => {
  it('is true for a user listed in the resolved membership', () => {
    expect(canPostToThread({ memberIds: [ALICE, BOB] }, ALICE)).toBe(true);
    expect(canPostToThread({ memberIds: [ALICE, BOB] }, BOB)).toBe(true);
  });

  it('is false for a user absent from the resolved membership', () => {
    expect(canPostToThread({ memberIds: [ALICE, BOB] }, STRANGER)).toBe(false);
  });

  it('is false when the membership is null (unresolved thread or group)', () => {
    expect(canPostToThread(null, ALICE)).toBe(false);
  });

  it('is false for an empty member list', () => {
    expect(canPostToThread({ memberIds: [] }, ALICE)).toBe(false);
  });

  it('accepts the output of resolveThreadMembership directly', async () => {
    const membership = await resolveThreadMembership(defaultClient(), ALICE, SUBCREW_THREAD);

    expect(canPostToThread(membership, ALICE)).toBe(true);
    expect(canPostToThread(membership, STRANGER)).toBe(false);
  });
});
