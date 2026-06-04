import { defaultBbox } from "./bbox.js";

// Horned shield — traced from the police-badge reference:
// two angular peaks at the top with a smooth curved dip between them, angular
// shoulder cuts down to the body's widest x at h*0.08, then a 3-cubic S-curve
// side (subtle waist around h*0.45 + slight lower-body bulge, never wider than
// the shoulder) tapering to a bottom point.
function horned(size, opts) {
  const p = opts.padding;
  const w = size - p * 2;
  const h = size - p * 2;
  const x = p, y = p;
  const cx = x + w / 2;

  const peakInset = w * 0.12;         // top peaks sit this far in from the bbox edge
  const dipDepth = h * 0.1;           // Q control y-offset — actual rendered dip is half this
  const sideCornerY = y + h * 0.1;    // shoulder corner — widest x of the entire shape
  const bodyStartY = y + h * 0.18;    // where the curved body sides begin

  return [
    `M ${x + peakInset} ${y}`,                                                                    // top-left peak
    `Q ${cx} ${y + dipDepth} ${x + w - peakInset} ${y}`,                                          // shallow curved dip to top-right peak
    `L ${x + w} ${sideCornerY}`,                                                                  // angular cut to right shoulder corner
    `L ${x + w} ${bodyStartY}`,                                                                   // straight down to body curve start
    // Single clean concave cubic right side: shoulder → bottom point in one smooth taper
    `C ${x + w} ${y + h * 0.5} ${cx + w * 0.3} ${y + h * 0.93} ${cx} ${y + h}`,
    `C ${cx - w * 0.3} ${y + h * 0.93} ${x} ${y + h * 0.5} ${x} ${bodyStartY}`,
    `L ${x} ${sideCornerY}`,                                                                      // up to left shoulder corner
    `L ${x + peakInset} ${y}`,                                                                    // angular cut up to top-left peak
    "Z",
  ].join(" ");
}

// Eared badge — vertical shield with small tab protrusions on each side at ~25% height.
// Echoes the old police-badge silhouette in row 5 col 1 of the reference sheet.
// Ear width is capped to the available padding so the protrusions can't extend
// past the viewBox at low padding values.
function earedBadge(size, opts) {
  const p = opts.padding;
  const w = size - p * 2;
  const h = size - p * 2;
  const x = p, y = p;
  const cx = x + w / 2;
  const r = Math.min(opts.cornerRadius * 0.4, w * 0.12);
  const earW = Math.min(w * 0.06, p);
  const earY1 = y + h * 0.18;
  const earY2 = y + h * 0.34;
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${earY1}`,
    `Q ${x + w + earW} ${earY1} ${x + w + earW} ${earY1 + h * 0.04}`,
    `L ${x + w + earW} ${earY2 - h * 0.04}`,
    `Q ${x + w + earW} ${earY2} ${x + w} ${earY2}`,
    `L ${x + w} ${y + h * 0.55}`,
    `Q ${x + w} ${y + h * 0.86} ${cx} ${y + h}`,
    `Q ${x} ${y + h * 0.86} ${x} ${y + h * 0.55}`,
    `L ${x} ${earY2}`,
    `Q ${x - earW} ${earY2} ${x - earW} ${earY2 - h * 0.04}`,
    `L ${x - earW} ${earY1 + h * 0.04}`,
    `Q ${x - earW} ${earY1} ${x} ${earY1}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

export const specialtyShields = [
  {
    id: "horned",
    label: "Horned",
    category: "specialty",
    icon: "♆",
    generate: horned,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 6, padding: 28 },
    params: ["padding"],
  },
  {
    id: "eared-badge",
    label: "Eared Badge",
    category: "specialty",
    icon: "✦",
    generate: earedBadge,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 10, padding: 28 },
    params: ["cornerRadius", "padding"],
  },
];
