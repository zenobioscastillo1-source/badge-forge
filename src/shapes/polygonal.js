import { defaultBbox } from "./bbox.js";

function roundedPolygon(pts, cornerRadius, maxBite) {
  const n = pts.length;
  if (cornerRadius < 1) {
    return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ") + " Z";
  }
  let d = "";
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n], curr = pts[i], next = pts[(i + 1) % n];
    const dx1 = curr[0] - prev[0], dy1 = curr[1] - prev[1];
    const dx2 = next[0] - curr[0], dy2 = next[1] - curr[1];
    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);
    const t1 = Math.min(cornerRadius / len1, maxBite);
    const t2 = Math.min(cornerRadius / len2, maxBite);
    const sx = curr[0] - dx1 * t1, sy = curr[1] - dy1 * t1;
    const ex = curr[0] + dx2 * t2, ey = curr[1] + dy2 * t2;
    d += i === 0 ? `M ${sx} ${sy}` : ` L ${sx} ${sy}`;
    d += ` Q ${curr[0]} ${curr[1]} ${ex} ${ey}`;
  }
  return d + " Z";
}

function hexagon(size, opts) {
  const cx = size / 2, cy = size / 2;
  const r = size / 2 - opts.padding;
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return roundedPolygon(pts, Math.min(opts.cornerRadius * 0.8, r * 0.3), 0.45);
}

function diamond(size, opts) {
  const cx = size / 2, cy = size / 2;
  const r = size / 2 - opts.padding;
  const pts = [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
  return roundedPolygon(pts, Math.min(opts.cornerRadius * 1.2, r * 0.4), 0.45);
}

// US Highway-style shield: rounded square top, tapered shoulders, pointed bottom.
function highwayShield(size, opts) {
  const p = opts.padding;
  const w = size - p * 2, h = size - p * 2;
  const x = p, y = p;
  const topR = Math.min(opts.cornerRadius * 0.6 + 8, w * 0.18);
  const shoulder = y + h * 0.55;
  return [
    `M ${x + topR} ${y}`,
    `L ${x + w - topR} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + topR}`,
    `L ${x + w} ${shoulder}`,
    `Q ${x + w * 0.92} ${y + h * 0.78} ${x + w * 0.7} ${y + h * 0.92}`,
    `Q ${x + w / 2} ${y + h} ${x + w * 0.3} ${y + h * 0.92}`,
    `Q ${x + w * 0.08} ${y + h * 0.78} ${x} ${shoulder}`,
    `L ${x} ${y + topR}`,
    `Q ${x} ${y} ${x + topR} ${y}`,
    "Z",
  ].join(" ");
}

export const polygonal = [
  {
    id: "hexagon",
    label: "Hexagon",
    category: "polygonal",
    icon: "⬡",
    generate: hexagon,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 8, padding: 22 },
    params: ["cornerRadius", "padding"],
  },
  {
    id: "diamond",
    label: "Diamond",
    category: "polygonal",
    icon: "◇",
    generate: diamond,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 12, padding: 22 },
    params: ["cornerRadius", "padding"],
  },
  {
    id: "highway-shield",
    label: "Highway",
    category: "polygonal",
    icon: "⛨",
    generate: highwayShield,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 14, padding: 22 },
    params: ["cornerRadius", "padding"],
  },
];
