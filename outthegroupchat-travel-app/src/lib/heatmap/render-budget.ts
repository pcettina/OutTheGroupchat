/**
 * @module heatmap/render-budget
 * @description V1 Day 13 — heatmap render-budget + R22 threshold lock.
 *
 * Two pure helpers extracted from `HeatmapMap` so the zoom-driven rendering
 * rules are unit-testable (the component itself is browser-only and never
 * collected by vitest):
 *
 *   - `shouldPaintVenueMarkers` locks the **R22** density→marker zoom
 *     threshold (venue markers only paint at/above `VENUE_MARKER_MIN_ZOOM`).
 *     The map layer's `minzoom` enforces this declaratively; this predicate is
 *     the single source of truth for the number and lets callers/tests reason
 *     about it without a live map.
 *   - `applyLowZoomBudget` caps how many density cells are pushed into the map
 *     source when the viewer is zoomed far out (`zoom < LOW_ZOOM_THRESHOLD`),
 *     where thousands of overlapping circles cost render time but convey no
 *     extra detail. It keeps the highest-density cells (most signal) and is a
 *     pure, non-mutating transform.
 */

/** R22 — venue markers only paint at or above this zoom. Locked for v1. */
export const VENUE_MARKER_MIN_ZOOM = 15;

/** Below this zoom the density layer is budget-capped (see `applyLowZoomBudget`). */
export const LOW_ZOOM_THRESHOLD = 10;

/** Max density cells rendered when `zoom < LOW_ZOOM_THRESHOLD`. */
export const LOW_ZOOM_CELL_BUDGET = 150;

/**
 * R22 lock: whether venue markers should be painted at the given zoom.
 * @param zoom current map zoom.
 * @returns true iff `zoom >= VENUE_MARKER_MIN_ZOOM`.
 */
export function shouldPaintVenueMarkers(zoom: number): boolean {
  return zoom >= VENUE_MARKER_MIN_ZOOM;
}

/**
 * Cap the density-cell set at low zoom to bound render cost.
 *
 * When `zoom >= threshold` the input is returned unchanged (reference-stable).
 * When `zoom < threshold` and the set exceeds `budget`, the cells are ranked by
 * `count` descending (highest density first) and sliced to `budget`. The input
 * array is never mutated.
 *
 * Generic over `{ count: number }` so it applies to `HeatmapCell` without
 * importing browser-only types.
 *
 * @param cells density cells to render.
 * @param zoom current map zoom.
 * @param budget max cells to keep at low zoom (default `LOW_ZOOM_CELL_BUDGET`).
 * @param threshold zoom below which the budget applies (default `LOW_ZOOM_THRESHOLD`).
 */
export function applyLowZoomBudget<T extends { count: number }>(
  cells: T[],
  zoom: number,
  budget: number = LOW_ZOOM_CELL_BUDGET,
  threshold: number = LOW_ZOOM_THRESHOLD,
): T[] {
  if (zoom >= threshold) return cells;
  if (cells.length <= budget) return cells;
  return [...cells]
    .sort((a, b) => b.count - a.count)
    .slice(0, budget);
}
