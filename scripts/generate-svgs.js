// Runs the actual shape generators (the ones the React app uses) in Node and
// writes a representative SVG per shape into test-renders/svg/ for offline
// inspection. Configurable-shield gets one file per representative top/side/bottom
// combo so we can eyeball every top edge in isolation.
//
// Uses renderBadgeSvgString — the same code path as the live editor — so the
// QA renders cannot drift from what users see in the browser.

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SHAPES } from "../src/shapes/index.js";
import { renderBadgeSvgString } from "../src/badge/renderBadgeSvg.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "..", "test-renders", "svg");
const SIZE = 300;

// Inspection-only config: cream backdrop, no borders, no stroke — silhouette
// is the only thing under review here.
const BASE_CONFIG = {
  cornerRadius: 10,
  padding: 22,
  scallops: 12,
  starPoints: 5,
  fillColor: "#1B2A41",
  strokeColor: "#F4EAD5",
  strokeWidth: 0,
  borderCount: 0,
  borderOffset: 10,
  borderStep: 6,
  borderWidth: 1.5,
};
const RENDER_OPTS = { size: SIZE, background: "#F4EAD5", pixelSize: SIZE };

mkdirSync(OUT, { recursive: true });

let count = 0;
for (const [id, shape] of Object.entries(SHAPES)) {
  if (id === "configurable-shield") continue;
  const config = { shape: id, ...BASE_CONFIG, ...shape.defaultOpts };
  writeFileSync(join(OUT, `${id}.svg`), renderBadgeSvgString(config, RENDER_OPTS));
  count++;
}

// All configurable-shield combos — precompute-offsets.py consumes these for
// Shapely-buffered insets across every top × side × bottom permutation.
const topVals = ["flat", "curved-up", "dipped", "bracketed", "spiked", "crenellated", "scalloped"];
const sideVals = ["straight", "concave", "convex"];
const bottomVals = ["point", "rounded", "flat", "tulip", "flame"];
for (const top of topVals) {
  for (const side of sideVals) {
    for (const bottom of bottomVals) {
      const config = {
        shape: "configurable-shield",
        ...BASE_CONFIG,
        ...SHAPES["configurable-shield"].defaultOpts,
        shieldTop: top,
        shieldSide: side,
        shieldBottom: bottom,
      };
      writeFileSync(
        join(OUT, `configurable-${top}-${side}-${bottom}.svg`),
        renderBadgeSvgString(config, RENDER_OPTS),
      );
      count++;
    }
  }
}

console.log(`Wrote ${count} SVGs to ${OUT}`);
