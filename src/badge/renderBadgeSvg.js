// Single source of truth for badge SVG output.
//
// Used by:
//   - the live preview (via dangerouslySetInnerHTML)
//   - scripts/generate-svgs.js (Node, headless)
//   - scripts/render-pngs.js → puppeteer (eventually)
//   - browser PNG export (canvas)
//
// Produces only the badge itself — no grid, no Bezier handles. Those are
// design-time overlays and live in a separate UI layer so exports stay clean
// without any post-hoc DOM scrubbing.

import { getShape } from "../shapes/index.js";
import { bboxOffsetTransform } from "./pathOffset.js";
import { insetPathData } from "./offsetPath.js";
import { formatPath } from "./formatPath.js";
import { XmlElement } from "./svg-builder.js";
import { validateBadgeConfig } from "./validateConfig.js";

export const DEFAULT_SIZE = 300;
// Padding is no longer a user control — every silhouette is inset by this fixed
// amount inside the viewBox. Shape generators still read opts.padding, so it's
// supplied here as a constant.
export const FIXED_PADDING = 22;
const OFFSET_SNAP_TOLERANCE = 2;

// Precomputed Shapely insets are a progressive enhancement — they give pixel-
// perfect borders on the shapes/paddings in the table, but the runtime offsetter
// (insetPathData) is correct on its own. So the ~780KB JSON is lazy-loaded as a
// separate chunk rather than bundled. Until it resolves (or in Node, where the
// JSON import attribute differs and the import rejects), lookups return null and
// the runtime offset is used — the synchronous render path never awaits.
let PATH_TO_OFFSETS = new Map();
(async () => {
  try {
    const mod = await import("../data/offsetPaths.json");
    const data = mod.default ?? mod;
    const map = new Map();
    for (const entry of Object.values(data)) {
      if (entry && entry.outer) map.set(entry.outer, entry.offsets);
    }
    PATH_TO_OFFSETS = map;
  } catch {
    // JSON unavailable — the runtime offsetter covers correctness, so non-fatal.
  }
})();

function lookupOffsetPath(pathData, requestedOffset) {
  const offsets = PATH_TO_OFFSETS.get(pathData);
  if (!offsets) return null;
  const available = Object.keys(offsets).map(Number).sort((a, b) => a - b);
  if (!available.length) return null;
  let best = available[0];
  for (const o of available) {
    if (Math.abs(o - requestedOffset) < Math.abs(best - requestedOffset)) best = o;
  }
  if (Math.abs(best - requestedOffset) > OFFSET_SNAP_TOLERANCE) return null;
  return offsets[String(best)];
}

export function buildBadgeNodes(config, { size = DEFAULT_SIZE } = {}) {
  validateBadgeConfig(config);
  const {
    shape,
    cornerRadius, scallops, starPoints,
    shieldTop, shieldSide, shieldBottom,
    fillColor, strokeColor, strokeWidth,
    borderCount, borderOffset, borderStep, borderWidth,
  } = config;

  const def = getShape(shape);
  if (!def) throw new Error(`Unknown shape: '${shape}'`);

  const opts = {
    cornerRadius, padding: FIXED_PADDING, scallops, starPoints,
    shieldTop, shieldSide, shieldBottom,
  };
  const pathData = formatPath(def.generate(size, opts));
  const bb = def.bbox(size, opts);

  // Some shapes opt out of inner borders (def.noBorders) — their silhouettes
  // read poorly with a concentric line.
  const layerCount = def.noBorders ? 0 : borderCount;

  // Inner border layers. Each is a true parallel inset of the silhouette so the
  // gap to the edge stays uniform at any padding:
  //   1. precomputed Shapely offset when the path matches (exact, every shape);
  //   2. runtime true offset otherwise (insetPathData);
  //   3. bbox-scaling only if the offset collapses the shape (last resort).
  const layers = [];
  for (let i = 0; i < layerCount; i++) {
    const requestedOffset = borderOffset + borderStep * i;
    let d = lookupOffsetPath(pathData, requestedOffset) || insetPathData(pathData, requestedOffset);
    let transform;
    if (!d) {
      d = pathData;
      transform = bboxOffsetTransform(bb, requestedOffset);
    }
    layers.push({ d, transform });
  }

  const outer = new XmlElement({
    name: "path",
    attrs: {
      d: pathData,
      fill: fillColor,
      stroke: strokeWidth > 0 ? strokeColor : "none",
      "stroke-width": strokeWidth > 0 ? strokeWidth : undefined,
      "stroke-linejoin": "round",
      "shape-rendering": def.renderHint,
    },
  });

  // If a user picks the same color for stroke and fill, an exactly-on-top
  // border vanishes. Fall back to a light cream so the design intent is
  // visible — matches the original BadgeRenderer behavior.
  const borderStroke = strokeColor === fillColor ? "#F4EAD5" : strokeColor;

  const borderNodes = layers.map((layer) =>
    new XmlElement({
      name: "path",
      attrs: {
        d: layer.d,
        transform: layer.transform,
        fill: "none",
        stroke: borderStroke,
        "stroke-width": borderWidth,
        "stroke-linejoin": "round",
        "vector-effect": "non-scaling-stroke",
      },
    }),
  );

  return { outer, borderNodes, pathData, layers };
}

export function renderBadgeSvgString(
  config,
  { size = DEFAULT_SIZE, background = null, pixelSize = null } = {},
) {
  const { outer, borderNodes } = buildBadgeNodes(config, { size });
  const bg = background
    ? [new XmlElement({ name: "rect", attrs: { width: size, height: size, fill: background } })]
    : [];
  const content = [...bg, outer, ...borderNodes];
  return new XmlElement({
    name: "svg",
    attrs: {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: `0 0 ${size} ${size}`,
      width: pixelSize ?? undefined,
      height: pixelSize ?? undefined,
    },
    content,
  }).render();
}
