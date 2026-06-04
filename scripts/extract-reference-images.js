// One-off: walk the previous session's jsonl, find every base64-encoded image
// payload the user pasted, and dump them to /reference. Numbered in order of
// appearance so the original conversation context is preserved.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const SESSION = "C:/Users/Zen/.claude/projects/d--Kaimito-Badge-Generator/efe1073a-cfa5-4b0f-9c62-e473bd2e6d0f.jsonl";
const OUT = "d:/Kaimito/Badge Generator/reference";
mkdirSync(OUT, { recursive: true });

const extByMime = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

function walk(node, hits) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walk(item, hits);
    return;
  }
  if (node.type === "image" && node.source?.type === "base64" && node.source?.data) {
    hits.push({ media: node.source.media_type, data: node.source.data });
  }
  for (const v of Object.values(node)) walk(v, hits);
}

const lines = readFileSync(SESSION, "utf8").split(/\r?\n/);
let userTurnIndex = 0;
let imgIndex = 0;
const seen = new Set();

for (const line of lines) {
  if (!line.trim()) continue;
  let rec;
  try { rec = JSON.parse(line); } catch { continue; }
  const isUser = rec.type === "user" || rec.role === "user" || rec.message?.role === "user";
  if (isUser) userTurnIndex++;
  const hits = [];
  walk(rec, hits);
  if (!hits.length) continue;
  for (const h of hits) {
    // dedupe identical images (sometimes the same paste echoes in tool inputs)
    const fp = `${h.media}:${h.data.length}:${h.data.slice(0, 64)}`;
    if (seen.has(fp)) continue;
    seen.add(fp);
    imgIndex++;
    const ext = extByMime[h.media] || "bin";
    const name = `ref-${String(imgIndex).padStart(2, "0")}_msg${String(userTurnIndex).padStart(2, "0")}.${ext}`;
    writeFileSync(join(OUT, name), Buffer.from(h.data, "base64"));
    console.log(`wrote ${name}  (${h.media}, ${Math.round(h.data.length * 0.75 / 1024)} KB)`);
  }
}

console.log(`\nExtracted ${imgIndex} unique images to ${OUT}`);
