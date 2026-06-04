// Shared: turn a raw SVG path "d" string into a Badge Forge `generate(size, opts)`
// function that fits the silhouette into (size - padding*2) × (size - padding*2)
// and centers it. Used by image-trace AND SVG-import — both produce paths in
// arbitrary coordinate systems that have to be normalized into Badge Forge's
// 300px viewBox with the global padding control honored.
//
// Single source of truth so we don't accidentally drift the math between the
// two import paths.

import svgpath from "svgpath";
import { svgPathBbox } from "svg-path-bbox";

export function makeNormalizedShape(rawD) {
  const [x0, y0, x1, y1] = svgPathBbox(rawD);
  const srcW = x1 - x0;
  const srcH = y1 - y0;
  return function generate(size, opts) {
    const padding = opts.padding;
    const targetW = size - padding * 2;
    const targetH = size - padding * 2;
    const scale = Math.min(targetW / srcW, targetH / srcH);
    const tx = padding + (targetW - srcW * scale) / 2;
    const ty = padding + (targetH - srcH * scale) / 2;
    return svgpath(rawD)
      .translate(-x0, -y0)
      .scale(scale)
      .translate(tx, ty)
      .round(2)
      .toString();
  };
}
