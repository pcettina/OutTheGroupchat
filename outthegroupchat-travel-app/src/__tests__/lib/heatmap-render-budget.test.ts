/**
 * Unit tests for src/lib/heatmap/render-budget.ts.
 *
 * Covers the two zoom-driven rendering rules extracted from HeatmapMap so they
 * are testable without a live maplibre instance:
 *   - shouldPaintVenueMarkers (R22 threshold lock)
 *   - applyLowZoomBudget (z<10 density-cell cap)
 */

import { describe, it, expect } from 'vitest';
import {
  VENUE_MARKER_MIN_ZOOM,
  LOW_ZOOM_THRESHOLD,
  LOW_ZOOM_CELL_BUDGET,
  shouldPaintVenueMarkers,
  applyLowZoomBudget,
} from '@/lib/heatmap/render-budget';

interface Cell {
  count: number;
  id?: string;
}

const makeCells = (n: number, countFn: (i: number) => number = (i) => i): Cell[] =>
  Array.from({ length: n }, (_, i) => ({ count: countFn(i), id: `c${i}` }));

describe('shouldPaintVenueMarkers (R22 lock)', () => {
  it('locks the venue-marker threshold at zoom 15', () => {
    expect(VENUE_MARKER_MIN_ZOOM).toBe(15);
  });

  it('does not paint below the threshold', () => {
    expect(shouldPaintVenueMarkers(14.99)).toBe(false);
    expect(shouldPaintVenueMarkers(0)).toBe(false);
  });

  it('paints at and above the threshold', () => {
    expect(shouldPaintVenueMarkers(15)).toBe(true);
    expect(shouldPaintVenueMarkers(18)).toBe(true);
  });
});

describe('applyLowZoomBudget (z<10 render budget)', () => {
  it('returns the input unchanged (same reference) at or above the threshold', () => {
    const cells = makeCells(500);
    expect(applyLowZoomBudget(cells, LOW_ZOOM_THRESHOLD)).toBe(cells);
    expect(applyLowZoomBudget(cells, 14)).toBe(cells);
  });

  it('returns the input unchanged when under budget even at low zoom', () => {
    const cells = makeCells(10);
    const out = applyLowZoomBudget(cells, 5);
    expect(out).toBe(cells);
  });

  it('caps to the budget at low zoom when over budget', () => {
    const cells = makeCells(LOW_ZOOM_CELL_BUDGET + 50);
    const out = applyLowZoomBudget(cells, 5);
    expect(out).toHaveLength(LOW_ZOOM_CELL_BUDGET);
  });

  it('keeps the highest-count cells when capping', () => {
    // counts 0..199; budget default 150 → the top 150 (counts 50..199) survive.
    const cells = makeCells(200, (i) => i);
    const out = applyLowZoomBudget(cells, 5);
    const minKept = Math.min(...out.map((c) => c.count));
    expect(minKept).toBe(50);
    expect(out.every((c) => c.count >= 50)).toBe(true);
  });

  it('respects a custom budget and threshold', () => {
    const cells = makeCells(20, (i) => i);
    const out = applyLowZoomBudget(cells, 8, 5, 9);
    expect(out).toHaveLength(5);
    // Top 5 counts are 15..19.
    expect(Math.min(...out.map((c) => c.count))).toBe(15);
  });

  it('does not mutate the input array', () => {
    const cells = makeCells(200, (i) => i);
    const before = cells.map((c) => c.id);
    applyLowZoomBudget(cells, 5);
    expect(cells.map((c) => c.id)).toEqual(before);
    expect(cells).toHaveLength(200);
  });
});
