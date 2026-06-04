import { describe, it, expect } from "vitest";
import { svgPathBbox } from "svg-path-bbox";
import { insetPathData, flattenPathToPolygons } from "./offsetPath.js";

const square = "M50 50 L250 50 L250 250 L50 250 Z";

describe("flattenPathToPolygons", () => {
  it("flattens a closed path into at least one polygon", () => {
    const polys = flattenPathToPolygons(square);
    expect(polys.length).toBe(1);
    expect(polys[0].length).toBeGreaterThanOrEqual(3);
  });
});

describe("insetPathData", () => {
  it("insets each edge of a square by the offset distance", () => {
    const inset = insetPathData(square, 20);
    expect(inset).toBeTruthy();
    const [x0, y0, x1, y1] = svgPathBbox(inset);
    expect(x0).toBeCloseTo(70, 0);
    expect(y0).toBeCloseTo(70, 0);
    expect(x1).toBeCloseTo(230, 0);
    expect(y1).toBeCloseTo(230, 0);
  });

  it("returns the original path for a non-positive offset", () => {
    expect(insetPathData(square, 0)).toBe(square);
  });

  it("returns null when the offset collapses the shape", () => {
    expect(insetPathData(square, 200)).toBeNull();
  });
});
