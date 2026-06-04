// Builds a single PNG contact sheet from the traced SVGs in
// reference/traced/<stem>/ so all 50 cells can be reviewed at once.
//
// Usage:
//   node scripts/contact-sheet-traces.js <stem> [cols]
//   node scripts/contact-sheet-traces.js ref-10_msg49 5

import puppeteer from "puppeteer-core";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, resolve, join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const [, , stemArg, colsArg = "5"] = process.argv;
if (!stemArg) {
  console.error("usage: node scripts/contact-sheet-traces.js <stem> [cols]");
  process.exit(1);
}

const traceDir = resolve(ROOT, "reference", "traced", stemArg);
const cols = parseInt(colsArg, 10);
const outPath = join(traceDir, `_contact-sheet.png`);

const files = readdirSync(traceDir).filter((f) => f.endsWith(".svg")).sort();
const cells = files.map((f) => {
  const svg = readFileSync(join(traceDir, f), "utf8");
  return { name: basename(f, ".svg"), svg };
});

const cellSize = 160;
const html = `<!doctype html>
<html><head><style>
  html, body { margin: 0; padding: 16px; background: #F4EAD5; font: 11px ui-monospace, monospace; color: #1A1A1A; }
  .grid { display: grid; grid-template-columns: repeat(${cols}, ${cellSize}px); gap: 8px; }
  .cell { background: #fff; border: 1px solid rgba(0,0,0,0.1); border-radius: 4px; padding: 6px; display: flex; flex-direction: column; align-items: center; }
  .cell svg { width: 100%; height: ${cellSize - 28}px; display: block; }
  .cell svg path { fill: #1B2A41 !important; }
  .label { margin-top: 4px; font-weight: 600; letter-spacing: 0.04em; }
</style></head>
<body>
  <div class="grid">
    ${cells
      .map(
        (c) => `<div class="cell">${c.svg}<div class="label">${c.name}</div></div>`,
      )
      .join("\n")}
  </div>
</body></html>`;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});
const page = await browser.newPage();
const sheetW = cols * (cellSize + 8) + 24;
const rows = Math.ceil(cells.length / cols);
const sheetH = rows * (cellSize + 8) + 24;
await page.setViewport({ width: sheetW, height: sheetH, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: "domcontentloaded" });
await page.screenshot({ path: outPath, omitBackground: false });
await browser.close();

console.log(`Wrote contact sheet: ${outPath.replace(ROOT, ".")}`);
