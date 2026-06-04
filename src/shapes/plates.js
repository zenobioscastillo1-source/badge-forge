// Rally plate — arched top, flat bottom with chamfered corners (Monte-Carlo style).
function rallyPlate(size, opts) {
  const p = opts.padding;
  const w = size - p * 2;
  const x = p;
  const archH = w * 0.22;
  const bodyH = w * 0.45;
  const totalH = archH + bodyH;
  const y = p + (size - p * 2 - totalH) / 2;
  const chamfer = Math.min(opts.cornerRadius * 0.6, w * 0.06);
  const shoulderY = y + archH;
  const bottomY = y + totalH;
  return [
    `M ${x + chamfer} ${shoulderY}`,
    `Q ${x + w * 0.18} ${y} ${x + w / 2} ${y}`,
    `Q ${x + w * 0.82} ${y} ${x + w - chamfer} ${shoulderY}`,
    `L ${x + w} ${shoulderY + chamfer}`,
    `L ${x + w} ${bottomY - chamfer}`,
    `L ${x + w - chamfer} ${bottomY}`,
    `L ${x + chamfer} ${bottomY}`,
    `L ${x} ${bottomY - chamfer}`,
    `L ${x} ${shoulderY + chamfer}`,
    "Z",
  ].join(" ");
}

function rallyBbox(size, opts) {
  const p = opts.padding;
  const w = size - p * 2;
  const archH = w * 0.22;
  const bodyH = w * 0.45;
  const totalH = archH + bodyH;
  return { x: p, y: p + (size - p * 2 - totalH) / 2, w, h: totalH };
}

// Industrial ticket: rectangle with chamfered corners — "Linewerks Supply" style patch.
function industrialPatch(size, opts) {
  const p = opts.padding;
  const w = size - p * 2;
  const h = (size - p * 2) * 0.6;
  const x = p;
  const y = p + ((size - p * 2) - h) / 2;
  const chamfer = Math.min(opts.cornerRadius * 0.5 + 8, h * 0.3);
  return [
    `M ${x + chamfer} ${y}`,
    `L ${x + w - chamfer} ${y}`,
    `L ${x + w} ${y + chamfer}`,
    `L ${x + w} ${y + h - chamfer}`,
    `L ${x + w - chamfer} ${y + h}`,
    `L ${x + chamfer} ${y + h}`,
    `L ${x} ${y + h - chamfer}`,
    `L ${x} ${y + chamfer}`,
    "Z",
  ].join(" ");
}

function industrialBbox(size, opts) {
  const p = opts.padding;
  const w = size - p * 2;
  const h = (size - p * 2) * 0.6;
  return { x: p, y: p + ((size - p * 2) - h) / 2, w, h };
}

export const plates = [
  {
    id: "rally-plate",
    label: "Rally Plate",
    category: "plates",
    icon: "◠",
    generate: rallyPlate,
    bbox: rallyBbox,
    defaultOpts: { cornerRadius: 8, padding: 24 },
    params: ["cornerRadius", "padding"],
  },
  {
    id: "industrial-patch",
    label: "Industrial",
    category: "plates",
    icon: "▭",
    generate: industrialPatch,
    bbox: industrialBbox,
    defaultOpts: { cornerRadius: 6, padding: 24 },
    params: ["cornerRadius", "padding"],
    renderHint: "crispEdges",
  },
];
