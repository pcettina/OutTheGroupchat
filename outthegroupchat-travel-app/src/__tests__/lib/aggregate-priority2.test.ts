/**
 * Unit tests for the WIRED R24 priority-2 anchor tier in
 * src/lib/heatmap/aggregate.ts (FoF branch).
 *
 * Day 13 added an opt-in priority-2 tier to `pickAnchor` that consumes a
 * `lastInteractedByAnchor` map, but `aggregate.ts` never built or passed it, so
 * the tier was inert in production. These tests assert the now-wired path:
 *   - aggregate actually pre-fetches meetup co-attendance and builds a
 *     non-empty `lastInteractedByAnchor` map, then
 *   - a priority-2 anchor (most-recently-interacted mutual Crew member) is
 *     selected over the priority-3 most-recent Crew edge when data is present,
 *   - and the change is fail-soft: no attendance / empty co-attendance leaves
 *     the pre-wiring 1 → 3 → 4 fallback exactly as before.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { aggregateContributions } from '@/lib/heatmap/aggregate';
import { __resetFofCacheForTests } from '@/lib/heatmap/fof-graph';
import { prisma } from '@/lib/prisma';

type MockFn = ReturnType<typeof vi.fn>;
const mockCrew = prisma.crew as unknown as { findMany: MockFn };
const mockHeatmap = prisma.heatmapContribution as unknown as { findMany: MockFn };
const mockUser = prisma.user as unknown as { findMany: MockFn };
const mockSubCrewMember = prisma.subCrewMember as unknown as { findMany: MockFn };
const mockMeetupAttendee = prisma.meetupAttendee as unknown as { findMany: MockFn };
const mockIntent = prisma.intent as unknown as { findMany: MockFn };
const mockCheckIn = prisma.checkIn as unknown as { findMany: MockFn };
const mockVenue = prisma.venue as unknown as { findMany: MockFn };

/**
 * FoF fixture with TWO anchors (p1 = Pat, p2 = Sam) for a single FoF user
 * (fof1). The Crew edge for p2 is the freshest, so priority 3 would pick "Sam".
 * Priority 2 (interaction recency) will instead pick whichever anchor the
 * co-attendance mock reports. Callers override the meetupAttendee mock per test.
 */
function seedTwoAnchorFof(): void {
  mockCrew.findMany
    // fof-graph: viewer's accepted Crew (p1, p2)
    .mockResolvedValueOnce([
      { userAId: 'v1', userBId: 'p1' },
      { userAId: 'v1', userBId: 'p2' },
    ])
    // fof-graph: edges from p1/p2 → fof1 (mutual count 2)
    .mockResolvedValueOnce([
      { userAId: 'p1', userBId: 'fof1' },
      { userAId: 'p2', userBId: 'fof1' },
    ])
    // aggregateFoF crewEdges pre-fetch — p2 is the MOST-RECENT edge
    .mockResolvedValueOnce([
      { userAId: 'v1', userBId: 'p1', createdAt: new Date('2026-04-01T00:00:00Z') },
      { userAId: 'v1', userBId: 'p2', createdAt: new Date('2026-04-28T00:00:00Z') },
    ]);
  mockUser.findMany.mockResolvedValueOnce([
    { id: 'p1', name: 'Pat' },
    { id: 'p2', name: 'Sam' },
  ]);
  mockHeatmap.findMany.mockResolvedValueOnce([
    {
      id: 'h1', userId: 'fof1', sourceId: 's1', cellLat: 40.728, cellLng: -73.984,
      cellPrecision: 'BLOCK', identityMode: 'CREW_ANCHORED', socialScope: 'FULL_CREW',
      windowPreset: 'EVENING', topicId: 't1', type: 'INTEREST',
    },
  ]);
}

beforeEach(() => {
  vi.resetAllMocks();
  __resetFofCacheForTests();
  mockHeatmap.findMany.mockResolvedValue([]);
  mockUser.findMany.mockResolvedValue([]);
  mockSubCrewMember.findMany.mockResolvedValue([]);
  mockMeetupAttendee.findMany.mockResolvedValue([]);
  mockIntent.findMany.mockResolvedValue([]);
  mockCheckIn.findMany.mockResolvedValue([]);
  mockVenue.findMany.mockResolvedValue([]);
});

describe('aggregateContributions — R24 priority-2 wiring', () => {
  it('pre-fetches co-attendance and selects the recently-interacted anchor over the fresher Crew edge', async () => {
    seedTwoAnchorFof();
    // Viewer attended meetup m1; the anchor p1 co-attended it recently.
    mockMeetupAttendee.findMany
      .mockResolvedValueOnce([{ meetupId: 'm1' }]) // viewer's attendance
      .mockResolvedValueOnce([
        { userId: 'p1', meetup: { scheduledAt: new Date('2026-07-20T00:00:00Z') } },
      ]); // anchor co-attendance

    const result = await aggregateContributions({
      viewerId: 'v1',
      type: 'interest',
      tier: 'fof',
      mutualThreshold: 1,
    });

    // Priority 2 (p1 = Pat, interacted) beats priority 3 (p2 = Sam, fresher edge).
    expect(result.cells).toHaveLength(1);
    expect(result.cells[0].anchorSummary).toBe('via Pat');

    // The wiring actually issued the viewer-attendance query and then the
    // anchor co-attendance query scoped to the mutual anchors.
    expect(mockMeetupAttendee.findMany).toHaveBeenCalledWith({
      where: { userId: 'v1' },
      select: { meetupId: true },
    });
    const coAttendanceCall = mockMeetupAttendee.findMany.mock.calls[1][0];
    expect(coAttendanceCall.where.meetupId).toEqual({ in: ['m1'] });
    expect(coAttendanceCall.where.userId.in).toEqual(expect.arrayContaining(['p1', 'p2']));
    expect(coAttendanceCall.where.meetup.scheduledAt.gte).toBeInstanceOf(Date);
  });

  it('keeps the most-recent interaction per anchor when several co-attended meetups exist', async () => {
    seedTwoAnchorFof();
    mockMeetupAttendee.findMany
      .mockResolvedValueOnce([{ meetupId: 'm1' }, { meetupId: 'm2' }])
      .mockResolvedValueOnce([
        // p2 has two co-attended meetups; the later one (m2) makes p2 the most
        // recently interacted, beating p1's single older interaction.
        { userId: 'p1', meetup: { scheduledAt: new Date('2026-07-10T00:00:00Z') } },
        { userId: 'p2', meetup: { scheduledAt: new Date('2026-06-01T00:00:00Z') } },
        { userId: 'p2', meetup: { scheduledAt: new Date('2026-07-24T00:00:00Z') } },
      ]);

    const result = await aggregateContributions({
      viewerId: 'v1',
      type: 'interest',
      tier: 'fof',
      mutualThreshold: 1,
    });

    expect(result.cells[0].anchorSummary).toBe('via Sam');
  });

  it('fail-soft: no viewer attendance skips the co-attendance query and falls back to priority 3', async () => {
    seedTwoAnchorFof();
    // Viewer attended nothing → short-circuit, second query never fires.
    mockMeetupAttendee.findMany.mockResolvedValueOnce([]);

    const result = await aggregateContributions({
      viewerId: 'v1',
      type: 'interest',
      tier: 'fof',
      mutualThreshold: 1,
    });

    // Priority 3 (most-recent Crew edge) picks p2 = Sam, exactly as before wiring.
    expect(result.cells[0].anchorSummary).toBe('via Sam');
    expect(mockMeetupAttendee.findMany).toHaveBeenCalledTimes(1);
  });

  it('fail-soft: empty co-attendance yields an empty map and the priority-3 fallback', async () => {
    seedTwoAnchorFof();
    mockMeetupAttendee.findMany
      .mockResolvedValueOnce([{ meetupId: 'm1' }])
      .mockResolvedValueOnce([]); // no anchor co-attended

    const result = await aggregateContributions({
      viewerId: 'v1',
      type: 'interest',
      tier: 'fof',
      mutualThreshold: 1,
    });

    expect(result.cells[0].anchorSummary).toBe('via Sam');
  });

  it('priority 1 (SubCrew) still wins over a present priority-2 interaction', async () => {
    seedTwoAnchorFof();
    mockSubCrewMember.findMany.mockResolvedValueOnce([{ userId: 'p2' }]); // p2 in SubCrew
    mockMeetupAttendee.findMany
      .mockResolvedValueOnce([{ meetupId: 'm1' }])
      .mockResolvedValueOnce([
        { userId: 'p1', meetup: { scheduledAt: new Date('2026-07-25T00:00:00Z') } },
      ]); // p1 recently interacted

    const result = await aggregateContributions({
      viewerId: 'v1',
      type: 'interest',
      tier: 'fof',
      mutualThreshold: 1,
      subCrewId: 'sc-1',
    });

    // SubCrew context (p2 = Sam) outranks the priority-2 interaction (p1 = Pat).
    expect(result.cells[0].anchorSummary).toBe('via Sam');
  });
});
