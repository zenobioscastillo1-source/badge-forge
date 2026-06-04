import { describe, it, expect } from "vitest";
import { validateBadgeConfig, ValidationError } from "./validateConfig.js";

const valid = {
  shape: "configurable-shield",
  cornerRadius: 10,
  padding: 22,
  scallops: 12,
  starPoints: 5,
  shieldTop: "flat",
  shieldSide: "straight",
  shieldBottom: "point",
  fillColor: "#000000",
  strokeColor: "#F4EAD5",
  strokeWidth: 0,
  borderCount: 1,
  borderOffset: 10,
  borderStep: 6,
  borderWidth: 1.5,
};

describe("validateBadgeConfig", () => {
  it("accepts a valid config", () => {
    expect(() => validateBadgeConfig(valid)).not.toThrow();
  });

  it("rejects a non-object config", () => {
    expect(() => validateBadgeConfig(null)).toThrow(ValidationError);
  });

  it("rejects an unknown shape", () => {
    expect(() => validateBadgeConfig({ ...valid, shape: "nope" })).toThrow(
      ValidationError,
    );
  });

  it("rejects a numeric field out of range", () => {
    expect(() => validateBadgeConfig({ ...valid, padding: 999 })).toThrow(
      /padding/,
    );
  });

  it("rejects an invalid hex color", () => {
    expect(() => validateBadgeConfig({ ...valid, fillColor: "#xyz" })).toThrow(
      /fillColor/,
    );
  });

  it("rejects an invalid shield enum value", () => {
    expect(() =>
      validateBadgeConfig({ ...valid, shieldTop: "wobble" }),
    ).toThrow(/shieldTop/);
  });
});
