// Render side-by-side comparison PNGs: bbox-scaling vs Shapely-buffered insets.
// One row per shape (showing outer fill + 3 stroked inner borders at offsets
// 4/8/12). Saves to test-renders/png/_compare-{shape}.png so the offset quality
// can be eyeballed without running through the live app.

import { readFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { SHAPES } from "../src/shapes/index.js";
import { formatPath } from "../src/badge/formatPath.js";
import { bboxOffsetTransform } from "../src/badge/pathOffset.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT = join(ROOT, "test-renders", "png");
const JSON_PATH = join(ROOT, "src", "data", "offsetPaths.json");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SIZE = 300;
const SHAPES_TO_COMPARE = ["oval", "eared-badge", "horned", "spade", "ribbon", "heater"];
const OFFSETS = [4, 8, 12];
const GLOBAL_DEFAULTS = { cornerRadius: 10, padding: 22, scallops: 12, starPoints: 5 };

mkdirSync(OUT, { recursive: true });
const offsetPaths = JSON.parse(readFileSync(JSON_PATH, "utf8"));
const pathToOffsets = new Map();
for (const entry of Object.values(offsetPaths)) {
  if (entry?.outer) pathToOffsets.set(entry.outer, entry.offsets);
}

function buildCompareSvg(shapeId) {
  const shape = SHAPES[shapeId];
  if (!shape) return null;
  const opts = { ...GLOBAL_DEFAULTS, ...shape.defaultOpts };
  const d = formatPath(shape.generate(SIZE, opts));
  const bbox = shape.bbox(SIZE, opts);
  const exact = pathToOffsets.get(d);

  const bboxBorders = OFFSETS.map((o) => {
    const t = bboxOffsetTransform(bbox, o);
    return `<path d="${d}" transform="${t}" fill="none" stroke="#C8553D" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
  }).join("\n");

  const exactBorders = exact
    ? OFFSETS.map((o) => {
        const key = String(o);
        const ed = exact[key];
        if (!ed) return "";
        return `<path d="${ed}" fill="none" stroke="#1B2A41" stroke-width="1.5"/>`;
      }).join("\n")
    : `<text x="${SIZE / 2}" y="${SIZE / 2}" text-anchor="middle" font-size="14" fill="#C8553D">no precomputed</text>`;

  return `<!doctype html><html><head><style>
    body { margin: 0; padding: 24px; background: #F4EAD5; font-family: 'DM Sans', system-ui, sans-serif; }
    h2 { margin: 0 0 8px; font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; color: #1A1A1A; opacity: 0.6; }
    .row { display: flex; gap: 24px; margin-bottom: 16px; }
    .cell { flex: 1; }
    .cap { font-size: 11px; opacity: 0.5; margin-top: 4px; }
  </style></head><body>
    <h2>${shapeId} — bbox-scaled (red) vs Shapely-buffered (navy)</h2>
    <div class="row">
      <div class="cell">
        <svg viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
          <path d="${d}" fill="#1B2A41" opacity="0.15"/>
          ${bboxBorders}
        </svg>
        <div class="cap">bbox-scaled</div>
      </div>
      <div class="cell">
        <svg viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
          <path d="${d}" fill="#1B2A41" opacity="0.15"/>
          ${exactBorders}
        </svg>
        <div class="cap">Shapely-buffered</div>
      </div>
    </div>
  </body></html>`;
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 720, height: 380, deviceScaleFactor: 2 });

for (const id of SHAPES_TO_COMPARE) {
  const html = buildCompareSvg(id);
  if (!html) {
    console.log(`skipped ${id} (no shape)`);
    continue;
  }
  await page.setContent(html, { waitUntil: "domcontentloaded" });
  await page.screenshot({ path: join(OUT, `_compare-${id}.png`), fullPage: true });
  console.log(`compared ${id}`);
}

await browser.close();
console.log(`\nWrote ${SHAPES_TO_COMPARE.length} comparison PNGs to ${OUT}`);
