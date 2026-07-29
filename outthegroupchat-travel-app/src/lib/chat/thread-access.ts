/**
 * @module lib/chat/thread-access
 * @description Single source of truth for group-chat access control (Day 15).
 *
 * A `MessageThread` never stores its own membership. Access is always derived
 * from the anchor group the thread hangs off:
 *
 *   - `SUBCREW` scope → every `SubCrewMember` of the SubCrew.
 *   - `MEETUP`  scope → every `MeetupAttendee` of the Meetup whose
 *     `AttendeeStatus` is not `DECLINED` (i.e. `GOING` or `MAYBE`).
 *
 * Deriving membership rather than duplicating it means a member who leaves a
 * SubCrew, or an attendee who flips their RSVP to `DECLINED`, immediately loses
 * chat access with no extra bookkeeping.
 *
 * The scope branch lives in exactly one place — {@link resolveGroupMembership}.
 * {@link resolveThreadMembership} resolves the thread's anchor and delegates to
 * it, so a thread-scoped check and a pre-thread bootstrap check can never
 * disagree.
 */

import type { MessageThreadScope } from '@prisma/client';

/**
 * A `{ userId }` projection row, as returned by the membership queries for both
 * `SubCrewMember` and `MeetupAttendee`.
 */
type MemberRow = { userId: string };

/**
 * The `MessageThread` projection this module reads: the thread's id, its scope,
 * and both nullable anchor foreign keys (exactly one of which is populated).
 */
type ThreadAnchorRow = {
  id: string;
  scope: MessageThreadScope;
  subCrewId: string | null;
  meetupId: string | null;
};

/**
 * The narrow slice of the Prisma client this module depends on.
 *
 * Deliberately structural and minimal rather than `PrismaClient`, so unit tests
 * can inject a partial mock exposing only these three delegates. Return types
 * are `PromiseLike` so both real Prisma fluent clients and plain
 * `Promise`-returning mocks satisfy the contract.
 */
export interface ChatPrismaClient {
  /** `MessageThread` delegate — used to resolve a thread's scope and anchor. */
  messageThread: {
    findUnique(args: {
      where: { id: string };
      select: { id: true; scope: true; subCrewId: true; meetupId: true };
    }): PromiseLike<ThreadAnchorRow | null>;
  };
  /** `SubCrewMember` delegate — membership source for `SUBCREW` threads. */
  subCrewMember: {
    findMany(args: {
      where: { subCrewId: string };
      select: { userId: true };
    }): PromiseLike<MemberRow[]>;
  };
  /** `MeetupAttendee` delegate — membership source for `MEETUP` threads. */
  meetupAttendee: {
    findMany(args: {
      where: { meetupId: string; status: { not: 'DECLINED' } };
      select: { userId: true };
    }): PromiseLike<MemberRow[]>;
  };
}

/**
 * The membership of the group backing a thread, from the perspective of a
 * caller who has already been confirmed to belong to it.
 */
export interface GroupMembership {
  /** Every user id with access to the group (includes the resolving caller). */
  memberIds: string[];
}

/**
 * A resolved thread membership: the thread, the group it is anchored to, and
 * that group's full member list.
 */
export interface ThreadMembership extends GroupMembership {
  /** The `MessageThread.id` that was resolved. */
  threadId: string;
  /** Which kind of group the thread hangs off. */
  scope: MessageThreadScope;
  /** The anchor group's id — a `SubCrew.id` or a `Meetup.id` per `scope`. */
  scopeId: string;
}

/**
 * Resolves the member list of a SubCrew or Meetup and confirms the caller
 * belongs to it. This is the only place the SUBCREW-vs-MEETUP branch lives.
 *
 * Use this for a group whose thread does not exist yet (the `POST /api/threads`
 * bootstrap path): it answers "may this user open a chat for this group?"
 * without requiring a `MessageThread` row.
 *
 * @param client  - Narrow Prisma client slice (see {@link ChatPrismaClient}).
 * @param userId  - The calling user's id.
 * @param scope   - `'SUBCREW'` or `'MEETUP'`.
 * @param scopeId - The `SubCrew.id` or `Meetup.id` to resolve.
 * @returns The group's `memberIds`, or `null` when the group has no members
 *          (missing/empty) or the caller is not one of them. Callers must treat
 *          `null` as "not found or forbidden" and must not leak which.
 */
export async function resolveGroupMembership(
  client: ChatPrismaClient,
  userId: string,
  scope: MessageThreadScope,
  scopeId: string
): Promise<GroupMembership | null> {
  const rows: MemberRow[] =
    scope === 'SUBCREW'
      ? await client.subCrewMember.findMany({
          where: { subCrewId: scopeId },
          select: { userId: true },
        })
      : await client.meetupAttendee.findMany({
          // A DECLINED RSVP revokes chat access.
          where: { meetupId: scopeId, status: { not: 'DECLINED' } },
          select: { userId: true },
        });

  const memberIds = rows.map((row) => row.userId);
  if (!memberIds.includes(userId)) {
    return null;
  }

  return { memberIds };
}

/**
 * Resolves an existing thread's anchor group and confirms the caller is a
 * member of it. Wraps {@link resolveGroupMembership} so thread-scoped access and
 * bootstrap access share identical semantics.
 *
 * @param client   - Narrow Prisma client slice (see {@link ChatPrismaClient}).
 * @param userId   - The calling user's id.
 * @param threadId - The `MessageThread.id` being accessed.
 * @returns The resolved {@link ThreadMembership}, or `null` when the thread does
 *          not exist, its anchor foreign key is missing, or the caller is not a
 *          member of the anchor group. Route handlers should answer `null` with
 *          a single 403 so a non-member cannot probe which threads exist.
 */
export async function resolveThreadMembership(
  client: ChatPrismaClient,
  userId: string,
  threadId: string
): Promise<ThreadMembership | null> {
  const thread = await client.messageThread.findUnique({
    where: { id: threadId },
    select: { id: true, scope: true, subCrewId: true, meetupId: true },
  });

  if (!thread) {
    return null;
  }

  const scopeId = thread.scope === 'SUBCREW' ? thread.subCrewId : thread.meetupId;
  if (!scopeId) {
    // Defensive: a thread whose anchor column is null cannot resolve members.
    return null;
  }

  const membership = await resolveGroupMembership(client, userId, thread.scope, scopeId);
  if (!membership) {
    return null;
  }

  return {
    threadId: thread.id,
    scope: thread.scope,
    scopeId,
    memberIds: membership.memberIds,
  };
}

/**
 * Pure predicate: may this user post into a thread whose membership has already
 * been resolved? Performs no I/O, so it is safe to call in hot paths and easy to
 * unit test.
 *
 * @param membership - Result of {@link resolveThreadMembership} or
 *                     {@link resolveGroupMembership}; `null` means unresolved.
 * @param userId     - The calling user's id.
 * @returns `true` only when `membership` is non-null and lists `userId`.
 */
export function canPostToThread(
  membership: { memberIds: string[] } | null,
  userId: string
): boolean {
  if (!membership) {
    return false;
  }
  return membership.memberIds.includes(userId);
}
