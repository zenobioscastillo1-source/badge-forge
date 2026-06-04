// Trace outline-only line-art shields into filled silhouettes.
//
// Input: a PNG of one or more line-art shield drawings (black outlines on
// white background, interior is also white). Standard potrace can't handle
// this because it'd trace each line as a thin black ribbon — what we want
// is the *enclosed silhouette* of each shield.
//
// Approach:
//   1. Threshold image to pure black/white.
//   2. Crop into rows×cols cells (one shield per cell).
//   3. For each cell, BFS-flood the exterior white region starting from the
//      cell's corners. Anything reachable = outside the shield.
//   4. Invert: outside → white, everything else (interior white + outline
//      black) → black. Now the silhouette is filled and traceable.
//   5. Run potrace on the filled mask.
//
// Usage:
//   node scripts/trace-outlined.js <input.png> <rows> <cols> [inset]
//   node scripts/trace-outlined.js reference/inspiration/recent-01.png 2 2 8

import { mkdirSync, writeFileSync } from "node:fs";
import { basename, extname, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { spawnSync } from "node:child_process";
import { Jimp } from "jimp";
import potrace from "potrace";
import { svgPathBbox } from "svg-path-bbox";

const trace = promisify(potrace.trace);

// Potrace can emit an outer boundary + inner contour combined into one path
// with fill-rule="evenodd" (donut effect). For badge silhouettes we only want
// the largest closed region, so extract that and drop the rest.
function keepLargestSubpath(svgText) {
  const pathMatch = svgText.match(/<path\s[^>]*\bd="([^"]+)"/);
  if (!pathMatch) return svgText;
  const d = pathMatch[1];
  const subpaths = d.match(/M[^M]+/g) || [d];
  if (subpaths.length === 1) return svgText;
  let best = null;
  for (const sp of subpaths) {
    try {
      const [x0, y0, x1, y1] = svgPathBbox(sp);
      const area = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
      if (!best || area > best.area) best = { d: sp.trim(), area };
    } catch {
      // Skip unparseable subpaths.
    }
  }
  if (!best) return svgText;
  return svgText.replace(/\bd="[^"]+"/, `d="${best.d}"`);
}
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

const args = process.argv.slice(2);
const noSymmetrize = args.includes("--no-symmetrize");
const positional = args.filter((a) => !a.startsWith("--"));
const [inputArg, rowsArg = "2", colsArg = "2", insetArg = "8"] = positional;
if (!inputArg) {
  console.error("usage: node scripts/trace-outlined.js <input.png> [rows] [cols] [inset] [--no-symmetrize]");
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
  threshold: 128,
  turdSize: 80,
  alphaMax: 1.3,
  optTolerance: 0.5,
  optCurve: true,
  background: "transparent",
  color: "#000000",
};

function threshold(img) {
  const d = img.bitmap.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const v = lum < 128 ? 0 : 255;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  return img;
}

// Thicken every black pixel by `radius` in each direction. Needed because the
// flood-fill below will leak through any single-pixel gaps in the line art —
// after dilation, those gaps are sealed.
function dilateBlack(img, radius) {
  const W = img.bitmap.width;
  const H = img.bitmap.height;
  const d = img.bitmap.data;
  const mark = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (d[(y * W + x) * 4] < 128) {
        const y0 = Math.max(0, y - radius), y1 = Math.min(H - 1, y + radius);
        const x0 = Math.max(0, x - radius), x1 = Math.min(W - 1, x + radius);
        for (let yy = y0; yy <= y1; yy++) {
          for (let xx = x0; xx <= x1; xx++) {
            mark[yy * W + xx] = 1;
          }
        }
      }
    }
  }
  for (let i = 0; i < W * H; i++) {
    if (mark[i]) {
      const di = i * 4;
      d[di] = 0; d[di + 1] = 0; d[di + 2] = 0;
    }
  }
  return img;
}

// Flip the cell so exterior (white-connected-to-the-border) becomes white and
// everything else (interior whites + outline blacks) becomes black. Uses BFS
// from every border pixel that's currently white.
function fillSilhouette(img) {
  const W = img.bitmap.width;
  const H = img.bitmap.height;
  const d = img.bitmap.data;
  const isWhite = (idx) => d[idx] > 128;

  // 1 = exterior (reachable from border through white)
  const exterior = new Uint8Array(W * H);
  const queue = [];

  // Seed from every white border pixel.
  for (let x = 0; x < W; x++) {
    for (const y of [0, H - 1]) {
      const i = (y * W + x) * 4;
      if (isWhite(i)) {
        exterior[y * W + x] = 1;
        queue.push(x, y);
      }
    }
  }
  for (let y = 0; y < H; y++) {
    for (const x of [0, W - 1]) {
      const i = (y * W + x) * 4;
      if (isWhite(i) && !exterior[y * W + x]) {
        exterior[y * W + x] = 1;
        queue.push(x, y);
      }
    }
  }

  // BFS — use index-pair queue to avoid array-of-arrays overhead.
  let head = 0;
  while (head < queue.length) {
    const x = queue[head++];
    const y = queue[head++];
    const neighbors = [
      [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const idx = ny * W + nx;
      if (exterior[idx]) continue;
      const i = idx * 4;
      if (isWhite(i)) {
        exterior[idx] = 1;
        queue.push(nx, ny);
      }
    }
  }

  // Recolor: exterior white, everything else black.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      const i = idx * 4;
      const v = exterior[idx] ? 255 : 0;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
  }
  return img;
}

const img = threshold(await Jimp.read(inputPath));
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
    dilateBlack(cell, 2);
    fillSilhouette(cell);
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
    const outPath = join(outDir, `r${rr}c${cc}.svg`);
    writeFileSync(outPath, keepLargestSubpath(svg));
    written++;

    if (!noSymmetrize) {
      // Spawn the Python symmetrize script — operates on the just-written SVG
      // and rewrites it in place with the mirrored geometry. This makes the
      // full outline pipeline (dilate → flood-fill → trace → symmetrize) a
      // single command.
      const symScript = resolve(__dirname, "symmetrize-trace.py");
      const proc = spawnSync("python", [symScript, outPath], { encoding: "utf8" });
      if (proc.status !== 0) {
        console.warn(`  r${rr}c${cc}: symmetrize failed — ${proc.stderr.trim()}`);
      } else if (proc.stdout.trim()) {
        console.log("  " + proc.stdout.trim());
      }
    }
  }
}

console.log(`Wrote ${written} SVGs to ${outDir}`);
