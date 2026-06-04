// Browser-side image → shape pipeline.
//
// User uploads a raster image; we binarize it on a canvas, hand the ImageData
// to imagetracerjs in two-color mode, then extract the dark-region path so the
// result behaves like any other Badge Forge shape.
//
// imagetracerjs is browser-only (uses Canvas + ImageData); the CLI counterpart
// for batch tracing is scripts/trace-grid.js using node potrace.

import ImageTracer from "imagetracerjs";
import { defaultBbox } from "../shapes/bbox.js";
import { makeNormalizedShape } from "./normalizePath.js";

const TRACE_OPTIONS = {
  numberofcolors: 2,
  colorsampling: 0,
  pathomit: 24,       // drop tiny isolated regions (anti-alias noise)
  ltres: 1,
  qtres: 1,
  blurradius: 0,
  strokewidth: 0,
  linefilter: false,
  scale: 1,
};

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("FileReader failed"));
    r.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image decode failed"));
    img.src = src;
  });
}

function imageToBinaryData(img, threshold = 128) {
  // Downscale extreme images to keep tracing time reasonable.
  const MAX_DIM = 600;
  const ratio = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
  const w = Math.max(8, Math.round(img.width * ratio));
  const h = Math.max(8, Math.round(img.height * ratio));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  // Paint white first so transparent PNGs behave as light background.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    const v = lum < threshold ? 0 : 255;
    px[i] = v;
    px[i + 1] = v;
    px[i + 2] = v;
    px[i + 3] = 255;
  }
  return data;
}

function extractDarkPath(svgString) {
  // imagetracerjs emits <path d="..." fill="rgb(R,G,B)"/>. The dark region is
  // whichever path has the lowest summed RGB. Grab all paths, score them.
  const re = /<path[^>]*\bd="([^"]+)"[^>]*\bfill="([^"]+)"/g;
  let bestD = null;
  let bestLum = Infinity;
  let m;
  while ((m = re.exec(svgString))) {
    const d = m[1];
    const fill = m[2];
    const rgb = fill.match(/(\d+),\s*(\d+),\s*(\d+)/);
    if (!rgb) continue;
    const lum = +rgb[1] + +rgb[2] + +rgb[3];
    if (lum < bestLum) {
      bestLum = lum;
      bestD = d;
    }
  }
  return bestD;
}

/**
 * Trace `file` (a browser File from <input type=file>) and return a shape
 * definition ready to drop into the imports registry.
 *
 * Resolves with { id, label, category, icon, generate, bbox, defaultOpts, params }
 * — the same shape contract as static shape entries.
 */
export async function traceImageToShape(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Pick an image file (PNG, JPG, etc.)");
  }
  const dataUrl = await fileToDataUrl(file);
  const img = await loadImage(dataUrl);
  const imageData = imageToBinaryData(img);
  const svgString = ImageTracer.imagedataToSVG(imageData, TRACE_OPTIONS);
  const rawD = extractDarkPath(svgString);
  if (!rawD) throw new Error("Couldn't find a traceable region. Try a clearer high-contrast image.");

  const id = `imported-${Date.now().toString(36)}`;
  const label = file.name.replace(/\.[^.]+$/, "").slice(0, 20) || "Imported";
  return {
    id,
    label,
    category: "imports",
    icon: "⤓",
    generate: makeNormalizedShape(rawD),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  };
}
