// Loads every SVG in test-renders/svg-opt (falling back to test-renders/svg)
// into puppeteer-core driving the system Chrome, screenshots each one to PNG.
// 2x device scale for sharp inspection.

import puppeteer from "puppeteer-core";
import { readFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC_PRIMARY = join(ROOT, "test-renders", "svg-opt");
const SRC_FALLBACK = join(ROOT, "test-renders", "svg");
const OUT = join(ROOT, "test-renders", "png");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const SRC = existsSync(SRC_PRIMARY) && readdirSync(SRC_PRIMARY).some((f) => f.endsWith(".svg"))
  ? SRC_PRIMARY
  : SRC_FALLBACK;

mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

const page = await browser.newPage();
await page.setViewport({ width: 320, height: 320, deviceScaleFactor: 2 });

const files = readdirSync(SRC).filter((f) => f.endsWith(".svg")).sort();

for (const file of files) {
  const svgText = readFileSync(join(SRC, file), "utf8");
  const html = `<!doctype html>
<html><head><style>
  html, body { margin: 0; padding: 0; background: #F4EAD5; }
  svg { display: block; }
</style></head>
<body>${svgText}</body></html>`;
  await page.setContent(html, { waitUntil: "domcontentloaded" });
  const el = await page.$("svg");
  if (!el) {
    console.warn(`no <svg> found in ${file}`);
    continue;
  }
  const outFile = join(OUT, file.replace(/\.svg$/, ".png"));
  await el.screenshot({ path: outFile, omitBackground: false });
  console.log(`rendered ${file} -> ${outFile.replace(ROOT, ".")}`);
}

await browser.close();
console.log(`\nDone. ${files.length} PNGs written from ${SRC.replace(ROOT, ".")}`);
