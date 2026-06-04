import { defaultBbox } from "./bbox.js";

// Classic medieval heater shield: straight top, sides go down, curves to a point at bottom.
function heater(size, opts) {
  const p = opts.padding;
  const w = size - p * 2, h = size - p * 2;
  const x = p, y = p;
  const r = Math.min(opts.cornerRadius * 0.4, w * 0.12);
  const shoulder = y + h * 0.5;
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${shoulder}`,
    `Q ${x + w} ${y + h * 0.85} ${x + w / 2} ${y + h}`,
    `Q ${x} ${y + h * 0.85} ${x} ${shoulder}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

// French shield (écu): rounded shoulders, rounder bottom point, slight upper curve.
function french(size, opts) {
  const p = opts.padding;
  const w = size - p * 2, h = size - p * 2;
  const x = p, y = p;
  const r = Math.min(opts.cornerRadius * 0.5 + 4, w * 0.18);
  const shoulder = y + h * 0.42;
  return [
    `M ${x + r} ${y}`,
    `Q ${x + w / 2} ${y - h * 0.02} ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${shoulder}`,
    `Q ${x + w} ${y + h * 0.9} ${x + w / 2} ${y + h}`,
    `Q ${x} ${y + h * 0.9} ${x} ${shoulder}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

// Pointed-tip shield: straight sides for most of the body, sharp angled point at bottom.
function pointedTip(size, opts) {
  const p = opts.padding;
  const w = size - p * 2, h = size - p * 2;
  const x = p, y = p;
  const r = Math.min(opts.cornerRadius * 0.5, w * 0.15);
  const taperStart = y + h * 0.7;
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${taperStart}`,
    `L ${x + w / 2} ${y + h}`,
    `L ${x} ${taperStart}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

export const classicShields = [
  {
    id: "heater",
    label: "Heater",
    category: "classic-shields",
    icon: "⛨",
    generate: heater,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 8, padding: 20 },
    params: ["cornerRadius", "padding"],
  },
  {
    id: "french",
    label: "French",
    category: "classic-shields",
    icon: "⛉",
    generate: french,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 12, padding: 22 },
    params: ["cornerRadius", "padding"],
  },
  {
    id: "pointed-tip",
    label: "Pointed Tip",
    category: "classic-shields",
    icon: "▽",
    generate: pointedTip,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 6, padding: 20 },
    params: ["cornerRadius", "padding"],
  },
];
