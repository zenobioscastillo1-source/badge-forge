// True parallel-curve inner offset, computed at runtime in pure JS.
//
// Replaces the old bbox-center scaling for inner borders. bbox-scaling produced
// a *non-uniform* inset (the gap to the edge changed shape as the silhouette's
// aspect ratio shifted), which is why the inner border visibly "jumped" the
// moment padding moved it off a precomputed value. This offsets every edge
// inward by the same perpendicular distance, so the border stays parallel to
// the silhouette at any padding.
//
// Approach: flatten the path to a dense polygon, shift each edge inward along
// its normal by `offset`, and re-intersect consecutive shifted edges to recover
// the vertices (exact miters; straight edges stay straight). A miter clamp keeps
// sharp corners from spiking. Works for every shape the app generates without a
// polygon-clipping dependency.

import svgpath from "svgpath";

const MITER_LIMIT = 6; // clamp miter spikes to offset * this

function cubicPoint(x0, y0, x1, y1, x2, y2, x3, y3, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * x0 + b * x1 + c * x2 + d * x3, y: a * y0 + b * y1 + c * y2 + d * y3 };
}

function quadPoint(x0, y0, x1, y1, x2, y2, t) {
  const u = 1 - t;
  const a = u * u, b = 2 * u * t, c = t * t;
  return { x: a * x0 + b * x1 + c * x2, y: a * y0 + b * y1 + c * y2 };
}

/** Flatten an SVG path `d` into one or more closed polygons (arrays of points). */
export function flattenPathToPolygons(d, seg = 28) {
  const polys = [];
  let cur = null;
  svgpath(d)
    .abs()
    .unarc()
    .unshort()
    .iterate((s, _i, x, y) => {
      const cmd = s[0];
      if (cmd === "M") {
        if (cur && cur.length > 1) polys.push(cur);
        cur = [{ x: s[1], y: s[2] }];
      } else if (cmd === "L") {
        cur.push({ x: s[1], y: s[2] });
      } else if (cmd === "H") {
        cur.push({ x: s[1], y });
      } else if (cmd === "V") {
        cur.push({ x, y: s[1] });
      } else if (cmd === "C") {
        for (let t = 1; t <= seg; t++) {
          cur.push(cubicPoint(x, y, s[1], s[2], s[3], s[4], s[5], s[6], t / seg));
        }
      } else if (cmd === "Q") {
        for (let t = 1; t <= seg; t++) {
          cur.push(quadPoint(x, y, s[1], s[2], s[3], s[4], t / seg));
        }
      } else if (cmd === "Z" || cmd === "z") {
        if (cur && cur.length > 1) polys.push(cur);
        cur = null;
      }
    });
  if (cur && cur.length > 1) polys.push(cur);
  return polys.map(cleanPolygon).filter((p) => p.length >= 3);
}

/** Drop the duplicate closing point and any consecutive coincident points. */
function cleanPolygon(pts) {
  const out = [];
  for (const p of pts) {
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) out.push(p);
  }
  if (out.length > 1) {
    const a = out[0], b = out[out.length - 1];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 1e-4) out.pop();
  }
  return out;
}

function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

// Strict-interior intersection of segments a-b and c-d (null if they only meet
// at a shared endpoint or don't cross).
function segIntersect(a, b, c, d) {
  const rx = b.x - a.x, ry = b.y - a.y;
  const sx = d.x - c.x, sy = d.y - c.y;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den;
  const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  if (t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6) {
    return { x: a.x + t * rx, y: a.y + t * ry };
  }
  return null;
}

function rotate(pts, k) {
  const n = pts.length;
  k = ((k % n) + n) % n;
  return k ? pts.slice(k).concat(pts.slice(0, k)) : pts;
}

// Remove the small fold-over loops an inward offset creates where it exceeds a
// local feature (sharp tips, corners tighter than the offset). Each is a short
// run of vertices that doubles back on itself; we splice it out and drop in the
// self-intersection point. We remove a loop when its winding is reversed (a
// classic fold) or when it's tiny in area (the bowtie at a sharp convex tip,
// which keeps the main winding) — the area floor stops it from eating a real
// valley between two close features. Loops are local, so a bounded look-ahead
// window keeps this cheap. The scan doesn't wrap the seam, so we run it twice
// with a half-rotation between — a loop straddling the start point in one
// orientation sits mid-array in the other.
const FOLD_AREA_FLOOR = 25; // px² — below this a local loop is a tip bowtie

function cleanFoldLoops(pts, mainSign) {
  let p = scanFoldLoops(pts, mainSign);
  p = scanFoldLoops(rotate(p, Math.floor(p.length / 2)), mainSign);
  return p;
}

function scanFoldLoops(pts, mainSign, window = 36) {
  let p = pts;
  for (let pass = 0; pass < 16; pass++) {
    const n = p.length;
    let spliced = false;
    for (let i = 0; i < n - 2 && !spliced; i++) {
      const a = p[i], b = p[i + 1];
      const lim = Math.min(i + window, n - 1);
      for (let j = i + 2; j <= lim; j++) {
        const X = segIntersect(a, b, p[j], p[j + 1] || p[0]);
        if (!X) continue;
        const loop = [X, ...p.slice(i + 1, j + 1)];
        const area = signedArea(loop);
        if (Math.sign(area) !== mainSign || Math.abs(area) < FOLD_AREA_FLOOR) {
          p = p.slice(0, i + 1).concat([X], p.slice(j + 1));
          spliced = true;
        }
        break;
      }
    }
    if (!spliced) break;
  }
  return p;
}

function lineIntersect(e0, e1, fallback) {
  const { x1, y1, x2, y2 } = e0;
  const { x1: x3, y1: y3, x2: x4, y2: y4 } = e1;
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(den) < 1e-9) return fallback; // parallel: keep the offset joint point
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
  return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
}

/** Inset a single closed polygon inward by `offset` px. Returns null if it collapses. */
function offsetPolygon(pts, offset) {
  const n = pts.length;
  if (n < 3) return null;
  // Inward normal sign: for this winding, pick the sign that shrinks the area.
  const sign = signedArea(pts) > 0 ? -1 : 1;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    let dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const nx = sign * dy, ny = -sign * dx; // inward normal
    edges.push({
      x1: a.x + nx * offset, y1: a.y + ny * offset,
      x2: b.x + nx * offset, y2: b.y + ny * offset,
      nx, ny,
    });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const e0 = edges[(i - 1 + n) % n];
    const e1 = edges[i];
    const joint = { x: e1.x1, y: e1.y1 };
    const v = lineIntersect(e0, e1, joint);
    // Inward bisector of the two edge normals points toward the interior.
    const bx = e0.nx + e1.nx, by = e0.ny + e1.ny;
    const disp = { x: v.x - pts[i].x, y: v.y - pts[i].y };
    const inward = disp.x * bx + disp.y * by;
    const dist = Math.hypot(disp.x, disp.y);
    // Convex corner (miter point on the interior side, within the miter cap):
    // keep the sharp inner corner. Otherwise bevel by connecting the two offset
    // edge ends — this covers reflex (concave) corners, where the miter would
    // spike outward, and over-sharp convex tips that exceed the cap.
    if (inward >= 0 && dist <= MITER_LIMIT * offset) {
      out.push(v);
    } else {
      out.push({ x: e0.x2, y: e0.y2 });
      out.push({ x: e1.x1, y: e1.y1 });
    }
  }
  // Splice out the small fold-over loops sharp features produce.
  const cleaned = cleanFoldLoops(out, Math.sign(signedArea(out)));
  // Sanity: offset must shrink the polygon and keep its orientation. If the
  // offset folded it (too large for the feature), bail so the caller can skip.
  const a0 = signedArea(pts), a1 = signedArea(cleaned);
  if (cleaned.length < 3 || Math.sign(a1) !== Math.sign(a0) || Math.abs(a1) >= Math.abs(a0)) return null;
  return cleaned;
}

function polyToPath(pts) {
  const r = (v) => Math.round(v * 100) / 100;
  let d = `M${r(pts[0].x)} ${r(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) d += `L${r(pts[i].x)} ${r(pts[i].y)}`;
  return d + "Z";
}

/**
 * Inset an SVG path `d` inward by `offset` px and return a new `d` string.
 * Returns null if the offset collapses the shape (caller should then skip).
 */
export function insetPathData(d, offset, seg = 28) {
  if (!(offset > 0)) return d;
  const polys = flattenPathToPolygons(d, seg);
  if (!polys.length) return null;
  const parts = [];
  for (const poly of polys) {
    const inset = offsetPolygon(poly, offset);
    if (!inset) return null;
    parts.push(polyToPath(inset));
  }
  return parts.join("");
}
