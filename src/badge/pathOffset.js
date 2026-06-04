/**
 * Bbox-based inner offset — last-resort fallback only.
 *
 * Inner borders now use true parallel-curve offsetting (precomputed Shapely
 * insets, then runtime offsetPath.js). This bbox-center scaling is kept only
 * for the rare case where a true offset collapses the shape entirely, so a
 * border still draws something rather than vanishing.
 *
 * Scales the original path around its bbox center to bring each edge inward by
 * `offset` px. Returns an SVG transform string; the path "d" is unchanged.
 */
export function bboxOffsetTransform(bbox, offset) {
  const sx = Math.max(0, (bbox.w - offset * 2) / bbox.w);
  const sy = Math.max(0, (bbox.h - offset * 2) / bbox.h);
  const cx = bbox.x + bbox.w / 2;
  const cy = bbox.y + bbox.h / 2;
  return `translate(${cx} ${cy}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`;
}
