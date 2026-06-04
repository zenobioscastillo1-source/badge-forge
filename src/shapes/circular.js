import { defaultBbox } from "./bbox.js";

function circle(size, opts) {
  const cx = size / 2, cy = size / 2;
  const r = size / 2 - opts.padding;
  return `M ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} Z`;
}

function scalloped(size, opts) {
  const cx = size / 2, cy = size / 2;
  const r = size / 2 - opts.padding;
  const n = opts.scallops || 12;
  const depth = 1 + opts.cornerRadius * 0.02;
  const d = [];
  for (let i = 0; i < n; i++) {
    const a1 = (2 * Math.PI / n) * i - Math.PI / 2;
    const a2 = (2 * Math.PI / n) * (i + 1) - Math.PI / 2;
    const mid = (a1 + a2) / 2;
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const cpx = cx + r * depth * Math.cos(mid), cpy = cy + r * depth * Math.sin(mid);
    const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    if (i === 0) d.push(`M ${x1} ${y1}`);
    d.push(`Q ${cpx} ${cpy} ${x2} ${y2}`);
  }
  return d.join(" ") + " Z";
}

function oval(size, opts) {
  const cx = size / 2, cy = size / 2;
  const rx = size / 2 - opts.padding;
  const ry = rx * 0.68;
  return `M ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} Z`;
}

function ovalBbox(size, opts) {
  const rx = size / 2 - opts.padding;
  const ry = rx * 0.68;
  return { x: size / 2 - rx, y: size / 2 - ry, w: rx * 2, h: ry * 2 };
}

export const circular = [
  {
    id: "circle",
    label: "Circle",
    category: "circular",
    icon: "○",
    generate: circle,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 0, padding: 20 },
    params: ["padding"],
  },
  {
    id: "scalloped",
    label: "Scalloped",
    category: "circular",
    icon: "✿",
    generate: scalloped,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 12, padding: 24, scallops: 12 },
    params: ["cornerRadius", "padding", "scallops"],
  },
  {
    id: "oval",
    label: "Oval",
    category: "circular",
    icon: "⬭",
    generate: oval,
    bbox: ovalBbox,
    defaultOpts: { cornerRadius: 0, padding: 24 },
    params: ["padding"],
  },
];
