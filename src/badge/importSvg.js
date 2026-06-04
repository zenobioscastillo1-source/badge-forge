// Browser-side SVG → shape pipeline.
//
// User uploads an .svg file (or pastes markup later). We DOMParser it, walk
// every <path>, flatten ancestor + own transforms into the path's `d`, score
// by bounding-box area, pick the biggest one as the silhouette, and hand it
// to the shared normalizer.
//
// This is the lossless complement to image-trace: when the user already has
// the design as vector, there's no reason to rasterize → trace → lose detail.

import svgpath from "svgpath";
import { svgPathBbox } from "svg-path-bbox";
import { defaultBbox } from "../shapes/bbox.js";
import { makeNormalizedShape } from "./normalizePath.js";

// Collect every transform="…" attribute from `el` up through its ancestors.
// Ancestor transforms apply outside-in, so the outermost goes first in the
// concatenation (SVG transform composition is left-to-right).
function collectTransforms(el) {
  const transforms = [];
  let cur = el;
  while (cur && cur.getAttribute) {
    const t = cur.getAttribute("transform");
    if (t) transforms.unshift(t);
    cur = cur.parentElement;
  }
  return transforms.join(" ");
}

function flattenPath(pathEl) {
  const d = pathEl.getAttribute("d");
  if (!d) return null;
  const transform = collectTransforms(pathEl);
  try {
    const flat = transform
      ? svgpath(d).transform(transform).abs().toString()
      : svgpath(d).abs().toString();
    return flat;
  } catch {
    return null;
  }
}

// Largest by bbox area wins. For shields/badges this reliably picks the main
// silhouette over decoration (small inner ornaments, drop shadows, etc.).
function pickPrimaryPath(svgDoc) {
  const paths = Array.from(svgDoc.querySelectorAll("path"));
  if (!paths.length) {
    throw new Error(
      "No <path> elements found. SVGs using only <rect>, <polygon>, or " +
        "<circle> aren't supported yet — re-save with paths flattened.",
    );
  }
  let bestD = null;
  let bestArea = -1;
  for (const p of paths) {
    const d = flattenPath(p);
    if (!d) continue;
    try {
      const [x0, y0, x1, y1] = svgPathBbox(d);
      const area = Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
      if (area > bestArea) {
        bestArea = area;
        bestD = d;
      }
    } catch {
      // Skip paths svg-path-bbox can't measure.
    }
  }
  if (!bestD) throw new Error("Couldn't extract a usable path from this SVG");
  return bestD;
}

async function readSource(input) {
  if (typeof input === "string") return input;
  if (input && typeof input.text === "function") return await input.text();
  throw new Error("Provide an .svg file or markup string");
}

/**
 * Parse an SVG, extract the primary path, and return a shape def ready for
 * the imports registry.
 *
 * @param {File|Blob|string} input  .svg file/blob, or SVG markup string
 * @param {{ label?: string }} [opts]
 */
export async function importSvgToShape(input, { label } = {}) {
  const text = await readSource(input);
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  if (doc.querySelector("parsererror")) {
    throw new Error("Couldn't parse this SVG markup");
  }

  const rawD = pickPrimaryPath(doc);

  // Label: filename if it's a File, otherwise the caller-provided label or
  // a generic fallback. Trim long names so the picker chip stays readable.
  let derivedLabel = label;
  if (!derivedLabel && input && typeof input.name === "string") {
    derivedLabel = input.name.replace(/\.[^.]+$/, "");
  }
  derivedLabel = (derivedLabel || "Imported SVG").slice(0, 20);

  const id = `imported-svg-${Date.now().toString(36)}`;

  return {
    id,
    label: derivedLabel,
    category: "imports",
    icon: "◈",
    generate: makeNormalizedShape(rawD),
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 22 },
    params: ["padding"],
  };
}
