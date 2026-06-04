import { defaultBbox } from "./bbox.js";

// Ribbon / banner with a swallowtail bottom — clean V-notch cut into the
// bottom-middle, two pointed tails at the bottom corners. The previous design
// had a stacked inner+outer notch arrangement that read as a confused
// rectangular flag-tail; this is the classic banner silhouette designers expect.
function ribbon(size, opts) {
  const p = opts.padding;
  const w = size - p * 2, h = size - p * 2;
  const x = p, y = p;
  const cx = x + w / 2;
  const r = Math.min(opts.cornerRadius * 0.4, w * 0.1);
  const notchDepth = h * 0.22;
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${y + h}`,
    `L ${cx} ${y + h - notchDepth}`,
    `L ${x} ${y + h}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    "Z",
  ].join(" ");
}

export const specialty = [
  {
    id: "ribbon",
    label: "Ribbon",
    category: "specialty",
    icon: "⚑",
    generate: ribbon,
    bbox: defaultBbox,
    defaultOpts: { cornerRadius: 8, padding: 22 },
    params: ["cornerRadius", "padding"],
  },
];
