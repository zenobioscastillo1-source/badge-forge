import { classicShields } from "./classic-shields.js";
import { configurableShields } from "./configurable-shield.js";
import { modernShields } from "./modern-shields.js";
import { plates } from "./plates.js";
import { circular } from "./circular.js";
import { polygonal } from "./polygonal.js";
import { specialty } from "./specialty.js";
import { specialtyShields } from "./specialty-shields.js";
import { tracedShields } from "./traced-shields.js";
import { getImport, listImports } from "./imports.js";

export { defaultBbox } from "./bbox.js";

/**
 * Shape contract:
 *   id          unique key
 *   label       display name
 *   category    grouping key (matches category id below)
 *   icon        single-glyph preview for the picker
 *   generate    (size, opts) => SVG path "d" string
 *   bbox        (size, opts) => { x, y, w, h }   — used for inner-border offsetting
 *   defaultOpts opts seed merged with the global controls
 *   params      array of param ids this shape responds to: "cornerRadius" | "scallops" | "starPoints" | "curvature"
 *   noBorders   (optional) true to opt the shape out of inner borders entirely
 *   renderHint  (optional) SVG `shape-rendering` value — set "crispEdges" for
 *               shapes that are purely axis-aligned (no curves), "geometricPrecision"
 *               for shapes that need sub-pixel curve accuracy. Default is browser auto.
 */

const ALL = [
  ...configurableShields,
  ...classicShields,
  ...modernShields,
  ...plates,
  ...circular,
  ...polygonal,
  ...specialty,
  ...specialtyShields,
  ...tracedShields,
];

export const SHAPES = Object.fromEntries(ALL.map((s) => [s.id, s]));

export const CATEGORIES = [
  { id: "classic-shields", label: "Classic Shields" },
  { id: "modern-shields", label: "Modern Shields" },
  { id: "plates", label: "Plates & Signs" },
  { id: "circular", label: "Circular" },
  { id: "polygonal", label: "Polygonal" },
  { id: "specialty", label: "Specialty" },
  { id: "traced", label: "Traced Originals" },
  { id: "imports", label: "Imports" },
];

// Unified lookup that checks both static shapes and session-imported shapes.
// Use this everywhere instead of SHAPES[id] so user-imported shapes resolve.
export function getShape(id) {
  return SHAPES[id] || getImport(id);
}

export function shapesByCategory() {
  const map = Object.fromEntries(CATEGORIES.map((c) => [c.id, []]));
  for (const s of ALL) map[s.category].push(s);
  for (const s of listImports()) {
    if (map[s.category]) map[s.category].push(s);
  }
  return map;
}

