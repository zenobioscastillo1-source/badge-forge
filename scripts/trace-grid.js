// Vectorize a reference image that contains a regular grid of silhouettes
// (one shape per cell). Splits the image into rows × cols, crops each cell
// with a small inset to avoid grid lines, traces each via potrace, and writes
// one SVG per cell into reference/traced/<input-stem>/.
//
// Usage:
//   node scripts/trace-grid.js <input.png> [rows] [cols] [inset]
//   node scripts/trace-grid.js reference/ref-10_msg49.png 10 5 6

import { mkdirSync, writeFileSync } from "node:fs";
import { basename, extname, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Jimp } from "jimp";
import potrace from "potrace";

const trace = promisify(potrace.trace);
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

const [, , inputArg, rowsArg = "10", colsArg = "5", insetArg = "6"] = process.argv;
if (!inputArg) {
  console.error("usage: node scripts/trace-grid.js <input.png> [rows] [cols] [inset]");
  process.exit(1);
}

const inputPath = resolve(ROOT, inputArg);
const rows = parseInt(rowsArg, 10);
const cols = parseInt(colsArg, 10);
const inset = parseInt(insetArg, 10);
const stem = basename(inputPath, extname(inputPath));
const outDir = resolve(ROOT, "reference", "traced", stem);
mkdirSync(outDir, { recursive: true });

const TRACE_OPTS = {
  // Silhouettes are very high contrast; let Otsu's method pick the threshold.
  threshold: -1,
  // Speckle suppression — drop anti-alias dust and tiny isolated regions.
  turdSize: 100,
  // Corner smoothness — 1.3334 is the documented maximum; rounder curves
  // win out over angular fidelity at this value.
  alphaMax: 1.3,
  // Curve simplification — higher merges segments more aggressively, removing
  // the per-pixel wobble that comes through from PNG anti-aliasing.
  optTolerance: 0.6,
  optCurve: true,
  background: "transparent",
  color: "#000000",
};

// Light pre-blur softens the bitmap's anti-aliased edges so potrace doesn't
// pick up every alias-pixel as a kink in the silhouette. Tuned by eye: too
// much blur and crisp features like battlement teeth dissolve.
const PRE_BLUR_PX = 1;

const img = await Jimp.read(inputPath);
const W = img.bitmap.width;
const H = img.bitmap.height;
const cellW = W / cols;
const cellH = H / rows;

console.log(`Splitting ${stem}: ${rows} rows × ${cols} cols, cell ≈ ${cellW.toFixed(1)} × ${cellH.toFixed(1)} px, inset ${inset}px`);

let written = 0;
for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
    const x = Math.round(c * cellW + inset);
    const y = Math.round(r * cellH + inset);
    const w = Math.round(cellW - inset * 2);
    const h = Math.round(cellH - inset * 2);

    const cell = img.clone().crop({ x, y, w, h });
    if (PRE_BLUR_PX > 0) cell.blur(PRE_BLUR_PX);
    const buf = await cell.getBuffer("image/png");

    let svg;
    try {
      svg = await trace(buf, TRACE_OPTS);
    } catch (e) {
      console.warn(`  r${r}c${c}: trace failed — ${e.message}`);
      continue;
    }

    const rr = String(r).padStart(2, "0");
    const cc = String(c).padStart(2, "0");
    writeFileSync(join(outDir, `r${rr}c${cc}.svg`), svg);
    written++;
  }
}

console.log(`Wrote ${written} SVGs to ${outDir}`);
