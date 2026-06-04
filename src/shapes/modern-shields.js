import { defaultBbox } from "./bbox.js";

// Coat of arms: concave "waisted" sides — narrows in the middle, flares out, comes to a point.
function coatOfArms(size, opts) {
  const p = opts.padding;
  const w = size - p * 2, h = size - p * 2;
  const x = p, y = p;
  const r = Math.min(opts.cornerRadius * 0.4, w * 0.12);
  const waist = w * 0.08;
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${y + h * 0.25}`,
    `Q ${x + w - waist} ${y + h * 0.45} ${x + w} ${y + h * 0.6}`,
    `Q ${x + w} ${y + h * 0.85} ${x + w / 2} ${y + h}`,
    `Q ${x} ${y + h * 0.85} ${x} ${y + h * 0.6}`,
    `Q ${x + waist} ${y + h * 0.45} ${x} ${y + h * 0.25}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

// Crest: two clean dome bumps anchored at the top corners with a flat middle.
// Control points sit at (y - earH/3) so the cubic peak math
//   peak_y = 0.25 * flatY + 0.75 * controlY
// resolves to exactly y (the bbox top) — the dome reaches its full intended
// height instead of stopping 25% short.
function crest(size, opts) {
  const p = opts.padding;
  const w = size - p * 2, h = size - p * 2;
  const x = p, y = p;
  const cx = x + w / 2;
  const earH = h * 0.07;
  const earW = w * 0.22;
  const flatY = y + earH;
  const ctrlY = y - earH / 3;
  const shoulderY = y + h * 0.55;
  return [
    `M ${x} ${flatY}`,
    `C ${x} ${ctrlY} ${x + earW} ${ctrlY} ${x + earW} ${flatY}`,
    `L ${x + w - earW} ${flatY}`,
    `C ${x + w - earW} ${ctrlY} ${x + w} ${ctrlY} ${x + w} ${flatY}`,
    `L ${x + w} ${shoulderY}`,
    `Q ${x + w} ${y + h * 0.88} ${cx} ${y + h}`,
    `Q ${x} ${y + h * 0.88} ${x} ${shoulderY}`,
    "Z",
  ].join(" ");
}

export const modernShields = [
  {
    id: "coat-of-arms",
    label: "Coat of Arms",
    category: "modern-shields",
    icon: "♕",
    generate: coatOfArms,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 10, padding: 22 },
    params: ["cornerRadius", "padding"],
  },
  {
    id: "crest",
    label: "Crest",
    category: "modern-shields",
    icon: "♛",
    generate: crest,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 10, padding: 22 },
    params: ["cornerRadius", "padding"],
  },
];
