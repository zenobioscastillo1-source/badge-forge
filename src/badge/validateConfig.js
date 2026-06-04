// Top-of-pipeline validator. Throws ValidationError with field name + message
// before bad data reaches the shape generators. Mirrors shields.io's
// badge-maker pattern: catch garbage at the boundary, not deep in path math.

import { getShape } from "../shapes/index.js";
import {
  TOP_OPTIONS,
  SIDE_OPTIONS,
  BOTTOM_OPTIONS,
} from "../shapes/configurable-shield.js";

export class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

// Bounds match the slider ranges in ControlsPanel so the UI can't drive the
// config out of validator range. Keep these two in sync if you change either.
const NUMERIC_BOUNDS = {
  cornerRadius: [0, 50],
  padding: [5, 60],
  scallops: [5, 24],
  starPoints: [3, 12],
  strokeWidth: [0, 8],
  borderCount: [0, 4],
  borderOffset: [4, 30],
  borderStep: [3, 20],
  borderWidth: [0.5, 4],
};

const HEX_RE = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/;
const ENUM_VALUES = {
  shieldTop: TOP_OPTIONS.map((o) => o.value),
  shieldSide: SIDE_OPTIONS.map((o) => o.value),
  shieldBottom: BOTTOM_OPTIONS.map((o) => o.value),
};

function checkNumber(config, field) {
  const v = config[field];
  if (v === undefined) return;
  const [min, max] = NUMERIC_BOUNDS[field];
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new ValidationError(
      `${field} must be a finite number, got ${JSON.stringify(v)}`,
      field,
    );
  }
  if (v < min || v > max) {
    throw new ValidationError(
      `${field} must be between ${min} and ${max}, got ${v}`,
      field,
    );
  }
}

function checkColor(config, field) {
  const v = config[field];
  if (v === undefined) return;
  if (typeof v !== "string" || !v) {
    throw new ValidationError(`${field} must be a non-empty string`, field);
  }
  // Only enforce hex format when the value starts with #. Other CSS color
  // syntaxes (rgb(), hsl(), named) pass through — the SVG renderer accepts them.
  if (v.startsWith("#") && !HEX_RE.test(v)) {
    throw new ValidationError(`${field} is not a valid hex color: '${v}'`, field);
  }
}

function checkEnum(config, field) {
  const v = config[field];
  if (v === undefined) return;
  const allowed = ENUM_VALUES[field];
  if (!allowed.includes(v)) {
    throw new ValidationError(
      `${field} must be one of (${allowed.join(", ")}), got '${v}'`,
      field,
    );
  }
}

export function validateBadgeConfig(config) {
  if (!config || typeof config !== "object") {
    throw new ValidationError("config must be an object");
  }
  if (!getShape(config.shape)) {
    throw new ValidationError(
      `Unknown shape: '${config.shape}'`,
      "shape",
    );
  }
  for (const f of Object.keys(NUMERIC_BOUNDS)) checkNumber(config, f);
  checkColor(config, "fillColor");
  checkColor(config, "strokeColor");
  for (const f of Object.keys(ENUM_VALUES)) checkEnum(config, f);
  return config;
}
