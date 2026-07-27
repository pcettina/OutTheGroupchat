/**
 * @module heatmap/aggregate
 * @description V1 Phase 4 — read-side aggregation for `GET /api/heatmap`.
 *
 * Two tiers share the same response shape:
 *   - Crew tier: viewer's accepted Crew partners. Per-relationship
 *     `CrewRelationshipSetting` (HIDDEN drops contributor) applies.
 *   - FoF tier (4b): users 1-hop via Crew with mutual-Crew >= threshold.
 *     Each cell carries an `anchorSummary` like "via Alex" derived from
 *     `pickAnchor` per R24.
 *
 * Both tiers enforce the R14 N>=3 anonymous floor — applied per-cell to the
 * ANONYMOUS bucket only. KNOWN / CREW_ANCHORED contributions surface
 * independently.
 */

import {
  HeatmapContributionType,
  HeatmapGranularityMode,
  HeatmapIdentityMode,
  HeatmapSocialScope,
  type WindowPreset,
} from '@prisma/client';
import { prisma as defaultPrisma } from '@/lib/prisma';
import type { HeatmapCell, HeatmapType, HeatmapVenueMarker } from '@/types/heatmap';
import { getFofSet, type FofEntry } from '@/lib/heatmap/fof-graph';
import { buildAnchorSummary, pickAnchor, type AnchorPick } from '@/lib/heatmap/anchor-select';
// Single source of truth for the R14 floor, shared with the contributor-count
// probe and the client-side privacy picker so they can never drift apart.
import { ANONYMOUS_FLOOR } from '@/lib/heatmap/anonymous-floor';

type PrismaLike = Pick<
  typeof defaultPrisma,
  'crew' | 'heatmapContribution' | 'crewRelationshipSetting' | 'intent' | 'checkIn' | 'venue' | 'user' | 'subCrewMember' | 'userBlock' | 'meetupAttendee'
>;

/** R24 priority-2 window: how far back a viewer↔anchor interaction still counts
 *  as "recent" (matches the anchor-select docstring's 90-day window). */
const INTERACTION_WINDOW_DAYS = 90;

export interface AggregateInput {
  viewerId: string;
  type: HeatmapType;
  tier: 'crew' | 'fof';
  cityArea?: string;
  topicId?: string;
  windowPreset?: WindowPreset;
  /** FoF only — minimum mutual-Crew count to include a FoF user (R5). */
  mutualThreshold?: number;
  /** FoF only — when set, R24 priority 1 (SubCrew-anchor) activates. */
  subCrewId?: string;
  prismaClient?: PrismaLike;
}

export interface AggregateOutput {
  cells: HeatmapCell[];
  venueMarkers: HeatmapVenueMarker[];
}

interface ContributionRow {
  id: string;
  userId: string;
  type: HeatmapContributionType;
  sourceId: string;
  cellLat: number;
  cellLng: number;
  cellPrecision: HeatmapGranularityMode;
  identityMode: HeatmapIdentityMode;
  socialScope: HeatmapSocialScope;
  windowPreset: WindowPreset | null;
  topicId: string | null;
}

interface CellBucket {
  lat: number;
  lng: number;
  knownLike: ContributionRow[];
  anonymous: ContributionRow[];
  anchorNames: string[];
}

function cellKey(lat: number, lng: number): string {
  return `${lat.toFixed(6)},${lng.toFixed(6)}`;
}

async function getCrewPartnerIds(
  client: PrismaLike,
  viewerId: string,
): Promise<string[]> {
  const rows = await client.crew.findMany({
    where: {
      status: 'ACCEPTED',
      OR: [{ userAId: viewerId }, { userBId: viewerId }],
    },
    select: { userAId: true, userBId: true },
  });
  return rows.map((r) => (r.userAId === viewerId ? r.userBId : r.userAId));
}

/**
 * Resolve the set of user ids the viewer must never see on the heatmap due to a
 * block relationship — mutual, in either direction. If the viewer blocked user
 * X, or X blocked the viewer, X's presence/interest must be excluded (and the
 * viewer is likewise excluded from X's view by the symmetric query run for X).
 * Presence is a location signal, so this is a hard safety filter: no partial
 * leak. Returns [] when there are no blocks (identical downstream behavior).
 */
async function getBlockedUserIds(
  client: PrismaLike,
  viewerId: string,
): Promise<string[]> {
  const blocks = await client.userBlock.findMany({
    where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] },
    select: { blockerId: true, blockedId: true },
  });
  return Array.from(
    new Set((blocks ?? []).flatMap((b) => [b.blockerId, b.blockedId])),
  ).filter((id) => id !== viewerId);
}

/**
 * R24 priority-2 support: build `anchorId → most-recent viewer↔anchor
 * interaction timestamp`, windowed to the last {@link INTERACTION_WINDOW_DAYS}
 * days, for `pickAnchor` to prefer a recently-interacted mutual-Crew anchor.
 *
 * "Interaction" is defined as a Meetup that BOTH the viewer and the anchor
 * attended (co-attendance via {@link MeetupAttendee}); the interaction time is
 * that Meetup's `scheduledAt`. Only the most recent per anchor is kept.
 *
 * Purely additive + fail-soft: every query result is coalesced to `[]`, so an
 * empty attendance history (or a missing/undefined mock in tests) yields an
 * empty map — `pickAnchor` then skips priority 2 and behaves exactly as before
 * this tier was wired. Keys are limited to the `anchorIds` the caller already
 * scoped to the viewer's mutual Crew, so this can never widen disclosure.
 */
async function getLastInteractionByAnchor(
  client: PrismaLike,
  viewerId: string,
  anchorIds: string[],
  now: Date,
): Promise<Map<string, Date>> {
  const byAnchor = new Map<string, Date>();
  if (anchorIds.length === 0) return byAnchor;

  const viewerAttendance =
    (await client.meetupAttendee.findMany({
      where: { userId: viewerId },
      select: { meetupId: true },
    })) ?? [];
  const viewerMeetupIds = Array.from(
    new Set(viewerAttendance.map((a) => a.meetupId)),
  );
  if (viewerMeetupIds.length === 0) return byAnchor;

  const windowStart = new Date(
    now.getTime() - INTERACTION_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  );
  const coAttendance =
    (await client.meetupAttendee.findMany({
      where: {
        userId: { in: anchorIds },
        meetupId: { in: viewerMeetupIds },
        meetup: { scheduledAt: { gte: windowStart } },
      },
      select: { userId: true, meetup: { select: { scheduledAt: true } } },
    })) ?? [];

  for (const row of coAttendance) {
    const ts = row.meetup?.scheduledAt;
    if (!ts) continue;
    const prev = byAnchor.get(row.userId);
    if (!prev || ts.getTime() > prev.getTime()) byAnchor.set(row.userId, ts);
  }
  return byAnchor;
}

function bucketContributions(
  contributions: ReadonlyArray<ContributionRow>,
  anchorByContributor?: Map<string, AnchorPick | null>,
): Map<string, CellBucket> {
  const groups = new Map<string, CellBucket>();
  for (const c of contributions) {
    const key = cellKey(c.cellLat, c.cellLng);
    let entry = groups.get(key);
    if (!entry) {
      entry = { lat: c.cellLat, lng: c.cellLng, knownLike: [], anonymous: [], anchorNames: [] };
      groups.set(key, entry);
    }
    if (c.identityMode === HeatmapIdentityMode.ANONYMOUS) {
      entry.anonymous.push(c);
    } else {
      entry.knownLike.push(c);
    }
    if (anchorByContributor) {
      const pick = anchorByContributor.get(c.userId);
      if (pick?.anchorName) entry.anchorNames.push(pick.anchorName);
    }
  }
  return groups;
}

function bucketsToCells(groups: Map<string, CellBucket>): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  for (const entry of Array.from(groups.values())) {
    const anonCount = entry.anonymous.length >= ANONYMOUS_FLOOR ? entry.anonymous.length : 0;
    const total = entry.knownLike.length + anonCount;
    if (total === 0) continue;
    const uniqueNames = Array.from(new Set(entry.anchorNames));
    const anchorSummary = buildAnchorSummary(uniqueNames);
    cells.push({
      lat: entry.lat,
      lng: entry.lng,
      count: total,
      ...(anchorSummary ? { anchorSummary } : {}),
    });
  }
  cells.sort((a, b) => b.count - a.count);
  return cells;
}

/**
 * Read-side entry point for `GET /api/heatmap`. Resolves the viewer's social
 * graph for the requested tier, fetches the matching HeatmapContributions,
 * applies the privacy filters, and folds everything into anonymized cells plus
 * venue markers. Dispatches to the Crew or FoF branch based on `input.tier`.
 *
 * @param input Query descriptor:
 *   - `viewerId` — the requesting user (graph is always computed relative to them).
 *   - `type` — `'interest'` or `'presence'`, mapped to the matching
 *     HeatmapContributionType.
 *   - `tier` — `'crew'` (direct accepted-Crew partners) or `'fof'`
 *     (friend-of-friend, 1-hop via Crew).
 *   - `cityArea`, `topicId`, `windowPreset` — optional contribution filters.
 *   - `mutualThreshold` — FoF only; minimum mutual-Crew count to include a FoF
 *     user (R5). Defaults to 1.
 *   - `subCrewId` — FoF only; when set, R24 priority-1 SubCrew anchoring activates.
 *   - `prismaClient` — optional Prisma stub for tests.
 * @returns `{ cells, venueMarkers }`. `cells` are anonymized grid cells with a
 *   `count` and optional `anchorSummary` ("via Alex"), sorted by count desc;
 *   `venueMarkers` are per-venue tallies sorted by count desc. Returns empty
 *   arrays when the viewer has no relevant graph or no live contributions.
 *
 * Privacy invariants upheld here (via the helpers it calls): the R14 N>=3
 * anonymous floor is applied per-cell to the ANONYMOUS bucket only; Crew-tier
 * results drop any contributor the viewer has set to HIDDEN
 * (CrewRelationshipSetting); FoF-tier results only ever surface FULL_CREW-scoped
 * contributions (never a FoF user's SUBGROUP_ONLY data, which the viewer is not
 * party to). Raw coordinates are never read — only the pre-anonymized
 * `cellLat`/`cellLng` from the contribution rows.
 */
export async function aggregateContributions(
  input: AggregateInput,
): Promise<AggregateOutput> {
  const client = input.prismaClient ?? defaultPrisma;
  const contributionType =
    input.type === 'interest'
      ? HeatmapContributionType.INTEREST
      : HeatmapContributionType.PRESENCE;
  const now = new Date();

  if (input.tier === 'fof') {
    return aggregateFoF({ ...input, contributionType, client, now });
  }
  return aggregateCrew({ ...input, contributionType, client, now });
}

interface BranchInput extends AggregateInput {
  contributionType: HeatmapContributionType;
  client: PrismaLike;
  now: Date;
}

async function aggregateCrew(input: BranchInput): Promise<AggregateOutput> {
  const [crewIds, blockedIds] = await Promise.all([
    getCrewPartnerIds(input.client, input.viewerId),
    getBlockedUserIds(input.client, input.viewerId),
  ]);
  if (crewIds.length === 0) return { cells: [], venueMarkers: [] };

  const contributions = await fetchContributions(input.client, {
    userIds: crewIds,
    type: input.contributionType,
    now: input.now,
    topicId: input.topicId,
    windowPreset: input.windowPreset,
    socialScopes: [HeatmapSocialScope.FULL_CREW, HeatmapSocialScope.SUBGROUP_ONLY],
    excludeUserIds: blockedIds,
  });
  if (contributions.length === 0) return { cells: [], venueMarkers: [] };

  const settings = await input.client.crewRelationshipSetting.findMany({
    where: { viewerId: input.viewerId, targetId: { in: crewIds } },
    select: { targetId: true, granularityMode: true },
  });
  const hiddenTargetIds = new Set(
    settings
      .filter((s) => s.granularityMode === HeatmapGranularityMode.HIDDEN)
      .map((s) => s.targetId),
  );
  const visible = contributions.filter((c) => !hiddenTargetIds.has(c.userId));

  const cells = bucketsToCells(bucketContributions(visible));
  const venueMarkers = await deriveVenueMarkers(
    input.client,
    input.contributionType,
    visible,
    input.cityArea,
  );

  return { cells, venueMarkers };
}

async function aggregateFoF(input: BranchInput): Promise<AggregateOutput> {
  const fofSet: FofEntry[] = await getFofSet({
    viewerId: input.viewerId,
    mutualThreshold: input.mutualThreshold ?? 1,
    prismaClient: input.client,
  });
  if (fofSet.length === 0) return { cells: [], venueMarkers: [] };

  const fofUserIds = fofSet.map((f) => f.userId);
  const allAnchorIds = Array.from(new Set(fofSet.flatMap((f) => f.anchorIds)));

  // Pre-fetch the data pickAnchor needs for each FoF user, plus the viewer's
  // block set (blocked pairs must never surface on the heatmap — R-safety).
  // `lastInteractedByAnchor` activates R24 priority 2 (most-recently-interacted
  // mutual Crew member); it is additive + fail-soft (empty map → tier no-ops).
  const [anchorUsers, crewEdges, subCrewMembers, blockedIds, lastInteractedByAnchor] = await Promise.all([
    input.client.user.findMany({
      where: { id: { in: allAnchorIds } },
      select: { id: true, name: true },
    }),
    input.client.crew.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [
          { userAId: input.viewerId, userBId: { in: allAnchorIds } },
          { userBId: input.viewerId, userAId: { in: allAnchorIds } },
        ],
      },
      select: { userAId: true, userBId: true, createdAt: true },
    }),
    input.subCrewId
      ? input.client.subCrewMember.findMany({
          where: { subCrewId: input.subCrewId },
          select: { userId: true },
        })
      : Promise.resolve([] as Array<{ userId: string }>),
    getBlockedUserIds(input.client, input.viewerId),
    getLastInteractionByAnchor(input.client, input.viewerId, allAnchorIds, input.now),
  ]);

  const nameById = new Map<string, string | null>(
    anchorUsers.map((u) => [u.id, u.name]),
  );
  const createdAtByAnchor = new Map<string, Date>();
  for (const e of crewEdges) {
    const anchorId = e.userAId === input.viewerId ? e.userBId : e.userAId;
    createdAtByAnchor.set(anchorId, e.createdAt);
  }
  const subCrewMemberIdSet = new Set(subCrewMembers.map((m) => m.userId));

  const anchorByFofUser = new Map<string, AnchorPick | null>();
  for (const f of fofSet) {
    const subCrewAnchors = new Set(f.anchorIds.filter((a) => subCrewMemberIdSet.has(a)));
    const pick = pickAnchor({
      anchorIds: f.anchorIds,
      subCrewMemberAnchorIds: subCrewAnchors,
      lastInteractedByAnchor,
      crewEdgeCreatedByAnchor: createdAtByAnchor,
      anchorNameById: nameById,
    });
    anchorByFofUser.set(f.userId, pick);
  }

  // FoF excludes SUBGROUP_ONLY (the viewer isn't in the FoF user's SubCrew
  // by definition). FULL_CREW is the only relevant scope.
  const contributions = await fetchContributions(input.client, {
    userIds: fofUserIds,
    type: input.contributionType,
    now: input.now,
    topicId: input.topicId,
    windowPreset: input.windowPreset,
    socialScopes: [HeatmapSocialScope.FULL_CREW],
    excludeUserIds: blockedIds,
  });
  if (contributions.length === 0) return { cells: [], venueMarkers: [] };

  const cells = bucketsToCells(bucketContributions(contributions, anchorByFofUser));
  const venueMarkers = await deriveVenueMarkers(
    input.client,
    input.contributionType,
    contributions,
    input.cityArea,
  );

  return { cells, venueMarkers };
}

async function fetchContributions(
  client: PrismaLike,
  opts: {
    userIds: string[];
    type: HeatmapContributionType;
    now: Date;
    topicId?: string;
    windowPreset?: WindowPreset;
    socialScopes: HeatmapSocialScope[];
    /** User ids to hard-exclude (blocked pairs — R-safety). Empty → no filter. */
    excludeUserIds?: string[];
  },
): Promise<ContributionRow[]> {
  const rows = await client.heatmapContribution.findMany({
    where: {
      userId: {
        in: opts.userIds,
        ...(opts.excludeUserIds && opts.excludeUserIds.length > 0
          ? { notIn: opts.excludeUserIds }
          : {}),
      },
      type: opts.type,
      expiresAt: { gt: opts.now },
      socialScope: { in: opts.socialScopes },
      ...(opts.topicId ? { topicId: opts.topicId } : {}),
      ...(opts.windowPreset ? { windowPreset: opts.windowPreset } : {}),
    },
    select: {
      id: true,
      userId: true,
      type: true,
      sourceId: true,
      cellLat: true,
      cellLng: true,
      cellPrecision: true,
      identityMode: true,
      socialScope: true,
      windowPreset: true,
      topicId: true,
    },
  });
  return rows;
}

async function deriveVenueMarkers(
  client: PrismaLike,
  type: HeatmapContributionType,
  contributions: ReadonlyArray<{ id: string; sourceId: string; userId: string }>,
  cityAreaFilter: string | undefined,
): Promise<HeatmapVenueMarker[]> {
  if (contributions.length === 0) return [];
  const sourceIds = contributions.map((c) => c.sourceId);

  const sourceVenueMap = new Map<string, string>();

  if (type === HeatmapContributionType.INTEREST) {
    const intents = await client.intent.findMany({
      where: {
        id: { in: sourceIds },
        venueId: { not: null },
        ...(cityAreaFilter ? { cityArea: cityAreaFilter } : {}),
      },
      select: { id: true, venueId: true },
    });
    for (const i of intents) {
      if (i.venueId) sourceVenueMap.set(i.id, i.venueId);
    }
  } else {
    const checkIns = await client.checkIn.findMany({
      where: { id: { in: sourceIds }, venueId: { not: null } },
      select: { id: true, venueId: true },
    });
    for (const c of checkIns) {
      if (c.venueId) sourceVenueMap.set(c.id, c.venueId);
    }
  }

  if (sourceVenueMap.size === 0) return [];

  const venueCounts = new Map<string, number>();
  for (const c of contributions) {
    const venueId = sourceVenueMap.get(c.sourceId);
    if (!venueId) continue;
    venueCounts.set(venueId, (venueCounts.get(venueId) ?? 0) + 1);
  }
  if (venueCounts.size === 0) return [];

  const venues = await client.venue.findMany({
    where: { id: { in: Array.from(venueCounts.keys()) } },
    select: { id: true, name: true, latitude: true, longitude: true },
  });

  const markers: HeatmapVenueMarker[] = [];
  for (const v of venues) {
    if (v.latitude === null || v.longitude === null) continue;
    const count = venueCounts.get(v.id) ?? 0;
    if (count === 0) continue;
    markers.push({ venueId: v.id, lat: v.latitude, lng: v.longitude, count, venueName: v.name });
  }
  markers.sort((a, b) => b.count - a.count);
  return markers;
}
