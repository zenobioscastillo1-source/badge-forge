import { defaultBbox } from "./bbox.js";

/**
 * Configurable shield — composes a silhouette from three orthogonal enums:
 *   shieldTop:    flat | curved-up | dipped | bracketed | spiked | crenellated | scalloped
 *   shieldSide:   straight | concave | convex
 *   shieldBottom: point | rounded | flat | tulip | flame
 *
 * Path is built in 4 segments with strict handoff points:
 *   1. Top edge — opens with M at the top-left start, ends at (x+w, sideY)
 *   2. Right side — from (x+w, sideY) to (x+w, shoulderY)
 *   3. Bottom — from (x+w, shoulderY) via tip back to (x, shoulderY)
 *   4. Left side — from (x, shoulderY) to (x, sideY)
 *   5. Top close — owned by the top edge function (typically rounds the top-left corner)
 *
 * sideY is determined by the top edge (most return y+r; crenellated returns y + merlonH).
 * shoulderY is determined by the bottom (point=0.5h, rounded=0.45h, flat=0.98h, tulip=0.6h, flame=0.65h).
 */

export const TOP_OPTIONS = [
  { value: "flat", label: "Flat" },
  { value: "curved-up", label: "Curved Up" },
  { value: "dipped", label: "Dipped" },
  { value: "bracketed", label: "Bracketed (twin domes)" },
  { value: "spiked", label: "Spiked (kite)" },
  { value: "crenellated", label: "Crenellated" },
  { value: "scalloped", label: "Scalloped" },
];

export const SIDE_OPTIONS = [
  { value: "straight", label: "Straight" },
  { value: "concave", label: "Concave (waist)" },
  { value: "convex", label: "Convex (barrel)" },
];

export const BOTTOM_OPTIONS = [
  { value: "point", label: "Point" },
  { value: "rounded", label: "Rounded" },
  { value: "flat", label: "Flat" },
  { value: "tulip", label: "Tulip (3-lobe)" },
  { value: "flame", label: "Flame" },
];

function shoulderRatio(bottom) {
  switch (bottom) {
    case "rounded": return 0.45;
    case "flat": return 0.98;
    case "tulip": return 0.6;
    case "flame": return 0.65;
    default: return 0.5;
  }
}

function buildTop(g, opts) {
  const { x, y, w, h, cx, r } = g;
  switch (opts.shieldTop) {
    case "curved-up": {
      // Arch peaks at the bbox top (y), corners sit below by archH so the curve
      // stays inside the viewBox regardless of padding. Control Y can sit above
      // the viewBox — that's fine, the curve itself peaks at y.
      const archH = h * 0.06;
      const cornerY = y + archH;
      return {
        open: [
          `M ${x + r} ${cornerY}`,
          `Q ${cx} ${cornerY - archH * 2} ${x + w - r} ${cornerY}`,
          `Q ${x + w} ${cornerY} ${x + w} ${cornerY + r}`,
        ],
        close: [`Q ${x} ${cornerY} ${x + r} ${cornerY}`],
        sideY: cornerY + r,
      };
    }
    case "dipped":
      return {
        open: [
          `M ${x + r} ${y}`,
          `Q ${cx} ${y + h * 0.08} ${x + w - r} ${y}`,
          `Q ${x + w} ${y} ${x + w} ${y + r}`,
        ],
        close: [`Q ${x} ${y} ${x + r} ${y}`],
        sideY: y + r,
      };
    case "bracketed": {
      // Two cubic-Bezier dome bumps at the corners. Controls at (y - earH/3)
      // place the dome peak exactly at y (the bbox top) rather than 25% short.
      const earH = h * 0.07;
      const earW = w * 0.22;
      const flatY = y + earH;
      const ctrlY = y - earH / 3;
      return {
        open: [
          `M ${x} ${flatY}`,
          `C ${x} ${ctrlY} ${x + earW} ${ctrlY} ${x + earW} ${flatY}`,
          `L ${x + w - earW} ${flatY}`,
          `C ${x + w - earW} ${ctrlY} ${x + w} ${ctrlY} ${x + w} ${flatY}`,
        ],
        close: [],
        sideY: flatY,
      };
    }
    case "spiked": {
      // Spike tips at y (bbox top), bases at y + spikeH. Lives entirely within
      // the viewBox so the silhouette isn't clipped at low padding values.
      const spikeH = h * 0.12;
      const baseY = y + spikeH;
      return {
        open: [
          `M ${x} ${baseY}`,
          `L ${x + w * 0.08} ${y}`,
          `L ${x + w * 0.2} ${baseY}`,
          `Q ${cx} ${baseY + h * 0.04} ${x + w * 0.8} ${baseY}`,
          `L ${x + w * 0.92} ${y}`,
          `L ${x + w} ${baseY}`,
        ],
        close: [],
        sideY: baseY,
      };
    }
    case "crenellated": {
      const merlonH = h * 0.1;
      const sideY = y + merlonH;
      const segs = 9; // 5 merlons + 4 gaps, starts and ends on a merlon
      const segW = w / segs;
      const open = [`M ${x} ${sideY}`, `L ${x} ${y}`];
      for (let i = 1; i <= segs; i++) {
        const xs = x + i * segW;
        const isMerlonEnd = i % 2 === 1;
        if (isMerlonEnd) {
          open.push(`L ${xs} ${y}`);
          if (i < segs) open.push(`L ${xs} ${sideY}`);
        } else {
          open.push(`L ${xs} ${sideY}`);
          open.push(`L ${xs} ${y}`);
        }
      }
      open.push(`L ${x + w} ${sideY}`);
      // Left side returns to (x, sideY), which is the M point. Z closes; no extra close needed.
      return { open, close: [], sideY };
    }
    case "scalloped": {
      const n = 6;
      const segW = (w - 2 * r) / n;
      const bumpH = h * 0.035;
      const open = [`M ${x + r} ${y}`];
      for (let i = 0; i < n; i++) {
        const x1 = x + r + i * segW;
        const x2 = x + r + (i + 1) * segW;
        open.push(`Q ${(x1 + x2) / 2} ${y - bumpH} ${x2} ${y}`);
      }
      open.push(`Q ${x + w} ${y} ${x + w} ${y + r}`);
      return { open, close: [`Q ${x} ${y} ${x + r} ${y}`], sideY: y + r };
    }
    case "flat":
    default:
      return {
        open: [
          `M ${x + r} ${y}`,
          `L ${x + w - r} ${y}`,
          `Q ${x + w} ${y} ${x + w} ${y + r}`,
        ],
        close: [`Q ${x} ${y} ${x + r} ${y}`],
        sideY: y + r,
      };
  }
}

function buildSide(g, opts, sideY, shoulderY, which) {
  const { x, w } = g;
  const isRight = which === "right";
  const fromY = isRight ? sideY : shoulderY;
  const toY = isRight ? shoulderY : sideY;
  const sideX = isRight ? x + w : x;
  const midY = (fromY + toY) / 2;

  switch (opts.shieldSide) {
    case "concave": {
      const inward = isRight ? -w * 0.09 : w * 0.09;
      return [`Q ${sideX + inward} ${midY} ${sideX} ${toY}`];
    }
    case "convex": {
      const outward = isRight ? w * 0.05 : -w * 0.05;
      return [`Q ${sideX + outward} ${midY} ${sideX} ${toY}`];
    }
    case "straight":
    default:
      return [`L ${sideX} ${toY}`];
  }
}

function buildBottom(g, opts, shoulderY) {
  const { x, y, w, h, cx } = g;
  switch (opts.shieldBottom) {
    case "rounded":
      return [
        `Q ${x + w} ${y + h * 0.95} ${cx} ${y + h}`,
        `Q ${x} ${y + h * 0.95} ${x} ${shoulderY}`,
      ];
    case "flat":
      return [`L ${x} ${shoulderY}`];
    case "tulip":
      return [
        `Q ${x + w} ${y + h * 0.78} ${x + w * 0.72} ${y + h * 0.86}`,
        `Q ${x + w * 0.58} ${y + h * 1.0} ${cx} ${y + h * 0.92}`,
        `Q ${x + w * 0.42} ${y + h * 1.0} ${x + w * 0.28} ${y + h * 0.86}`,
        `Q ${x} ${y + h * 0.78} ${x} ${shoulderY}`,
      ];
    case "flame":
      return [
        `Q ${x + w * 0.95} ${y + h * 0.8} ${x + w * 0.8} ${y + h * 0.86}`,
        `L ${x + w * 0.86} ${y + h * 0.95}`,
        `L ${x + w * 0.64} ${y + h * 0.88}`,
        `L ${cx} ${y + h}`,
        `L ${x + w * 0.36} ${y + h * 0.88}`,
        `L ${x + w * 0.14} ${y + h * 0.95}`,
        `L ${x + w * 0.2} ${y + h * 0.86}`,
        `Q ${x + w * 0.05} ${y + h * 0.8} ${x} ${shoulderY}`,
      ];
    case "point":
    default:
      return [
        `Q ${x + w} ${y + h * 0.85} ${cx} ${y + h}`,
        `Q ${x} ${y + h * 0.85} ${x} ${shoulderY}`,
      ];
  }
}

function configurableShield(size, opts) {
  const p = opts.padding;
  const w = size - p * 2;
  const h = size - p * 2;
  const x = p, y = p;
  const r = Math.min(opts.cornerRadius * 0.4, w * 0.15);
  const g = { x, y, w, h, cx: x + w / 2, r };

  const top = buildTop(g, opts);
  const shoulderY = y + h * shoulderRatio(opts.shieldBottom);
  const right = buildSide(g, opts, top.sideY, shoulderY, "right");
  const bottom = buildBottom(g, opts, shoulderY);
  const left = buildSide(g, opts, top.sideY, shoulderY, "left");

  return [...top.open, ...right, ...bottom, ...left, ...top.close, "Z"].join(" ");
}

export const configurableShields = [
  {
    id: "configurable-shield",
    label: "Configurable",
    category: "classic-shields",
    icon: "◈",
    generate: configurableShield,
    bbox: defaultBbox,
    defaultOpts: {
      cornerRadius: 10,
      padding: 22,
      shieldTop: "flat",
      shieldSide: "straight",
      shieldBottom: "point",
    },
    params: [
      "cornerRadius",
      "padding",
      { id: "shieldTop", label: "Top Edge", type: "select", options: TOP_OPTIONS },
      { id: "shieldSide", label: "Side Profile", type: "select", options: SIDE_OPTIONS },
      { id: "shieldBottom", label: "Bottom Tip", type: "select", options: BOTTOM_OPTIONS },
    ],
  },
];
