"""
Take a traced silhouette SVG and produce a perfectly-symmetric version by
mirroring its right half across the bbox centerline.

Why: potrace output of hand-drawn line-art is rarely pixel-symmetric — the
shoulders, horns, and curls drift a few pixels left vs right. Splitting at
the bbox centerline, keeping only the right half, then mirroring gives a
clean axis-aligned silhouette ready to bake.

Usage:
  python scripts/symmetrize-trace.py <input.svg> [output.svg]

If output is omitted, overwrites input.
"""

from __future__ import annotations
import sys
from pathlib import Path
from xml.etree import ElementTree as ET

from svgpathtools import parse_path
from shapely.geometry import Polygon, box
from shapely.affinity import scale as shapely_scale
from shapely.validation import make_valid

SAMPLES_PER_SEG = 96
SIMPLIFY_TOLERANCE = 0.5  # px; coarser pre-fit simplification — Catmull-Rom
                          # will re-smooth, so we can drop more polygon vertices
                          # safely here.
PRECISION = 2

ET.register_namespace("", "http://www.w3.org/2000/svg")


def sample_to_polygon(d: str) -> Polygon | None:
    path = parse_path(d)
    points: list[tuple[float, float]] = []
    for seg in path:
        for i in range(SAMPLES_PER_SEG):
            t = i / SAMPLES_PER_SEG
            pt = seg.point(t)
            points.append((pt.real, pt.imag))
    if not points:
        return None
    if points[0] != points[-1]:
        points.append(points[0])
    poly = Polygon(points)
    if not poly.is_valid:
        poly = make_valid(poly)
        if poly.geom_type == "MultiPolygon":
            poly = max(poly.geoms, key=lambda p: p.area)
        if poly.geom_type != "Polygon":
            return None
    return poly


def polygon_to_path_d(poly: Polygon) -> str:
    coords = list(poly.exterior.coords)
    if len(coords) < 3:
        return ""
    parts = [f"M {round(coords[0][0], PRECISION)} {round(coords[0][1], PRECISION)}"]
    for x, y in coords[1:]:
        parts.append(f"L {round(x, PRECISION)} {round(y, PRECISION)}")
    parts.append("Z")
    return " ".join(parts)


def polygon_to_bezier_d(poly: Polygon, tension: float = 1.0) -> str:
    """Convert a polygon to a closed cubic Bezier path using Catmull-Rom
    spline interpolation. Each polygon edge becomes a cubic that passes through
    the two endpoint vertices smoothly, using its neighbors to derive tangents.

    Result reads as a series of smooth curves instead of straight line segments
    — eliminates the tiny faceting that's visible at the symmetrized polygon's
    join vertices along the mirror axis.

    `tension` controls how tightly the curve hugs the polygon (0 = flat lines,
    1 = standard Catmull-Rom). Values >1 overshoot.
    """
    coords = list(poly.exterior.coords)
    if len(coords) < 4:
        return polygon_to_path_d(poly)
    # Shapely's exterior.coords closes the ring with a duplicated final point;
    # drop it so neighbor math is clean.
    if coords[0] == coords[-1]:
        coords = coords[:-1]
    n = len(coords)
    if n < 3:
        return polygon_to_path_d(poly)

    def fmt(v: float) -> str:
        return f"{round(v, PRECISION):g}"

    parts = [f"M {fmt(coords[0][0])} {fmt(coords[0][1])}"]
    for i in range(n):
        p0 = coords[(i - 1) % n]
        p1 = coords[i]
        p2 = coords[(i + 1) % n]
        p3 = coords[(i + 2) % n]
        # Catmull-Rom → cubic Bezier conversion. Each segment from p1 → p2
        # uses tangents derived from p0 and p3.
        c1x = p1[0] + tension * (p2[0] - p0[0]) / 6.0
        c1y = p1[1] + tension * (p2[1] - p0[1]) / 6.0
        c2x = p2[0] - tension * (p3[0] - p1[0]) / 6.0
        c2y = p2[1] - tension * (p3[1] - p1[1]) / 6.0
        parts.append(
            f"C {fmt(c1x)} {fmt(c1y)} {fmt(c2x)} {fmt(c2y)} {fmt(p2[0])} {fmt(p2[1])}"
        )
    parts.append("Z")
    return " ".join(parts)


def symmetrize(d: str) -> str:
    poly = sample_to_polygon(d)
    if poly is None or poly.is_empty:
        raise RuntimeError("path sampled to an empty polygon")

    minx, miny, maxx, maxy = poly.bounds
    cx = (minx + maxx) / 2

    # Clip to the strict right half. The 1px overshoot on the right + top +
    # bottom ensures we capture the full boundary; the left edge sits exactly
    # at the centerline.
    pad = 1.0
    right_box = box(cx, miny - pad, maxx + pad, maxy + pad)
    right_half = poly.intersection(right_box)
    if right_half.is_empty:
        raise RuntimeError("right-half intersection produced no geometry")
    if right_half.geom_type == "MultiPolygon":
        right_half = max(right_half.geoms, key=lambda p: p.area)
    if right_half.geom_type != "Polygon":
        raise RuntimeError(f"right-half is not a polygon ({right_half.geom_type})")

    # Mirror across x = cx. shapely_scale with xfact=-1 reflects horizontally
    # about the given origin's x — y stays put.
    left_half = shapely_scale(right_half, xfact=-1, yfact=1, origin=(cx, 0))

    # Union into one symmetric polygon. unary_union via .union() works fine
    # for two pieces.
    symmetric = right_half.union(left_half)
    if not symmetric.is_valid:
        symmetric = make_valid(symmetric)
    if symmetric.geom_type == "MultiPolygon":
        symmetric = max(symmetric.geoms, key=lambda p: p.area)
    if symmetric.geom_type != "Polygon":
        raise RuntimeError(f"union is not a polygon ({symmetric.geom_type})")

    # Drop redundant vertices on the centerline join + near-collinear runs.
    symmetric = symmetric.simplify(SIMPLIFY_TOLERANCE, preserve_topology=True)
    if symmetric.geom_type != "Polygon":
        raise RuntimeError("simplify changed geometry type")

    # Smooth the polygon back into cubic Bezier curves — looks better at any
    # zoom level than the M+L polygon and reads as an intentional silhouette.
    return polygon_to_bezier_d(symmetric)


def main() -> int:
    if len(sys.argv) < 2:
        print("usage: python scripts/symmetrize-trace.py <input.svg> [output.svg]", file=sys.stderr)
        return 1
    in_path = Path(sys.argv[1])
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else in_path

    tree = ET.parse(in_path)
    root = tree.getroot()
    ns = "{http://www.w3.org/2000/svg}"
    path_el = next(iter(root.iter(f"{ns}path")), None)
    if path_el is None:
        print(f"no <path> in {in_path}", file=sys.stderr)
        return 1
    d = path_el.get("d")
    if not d:
        print(f"<path> has no d attribute in {in_path}", file=sys.stderr)
        return 1

    try:
        new_d = symmetrize(d)
    except RuntimeError as e:
        print(f"symmetrize failed for {in_path}: {e}", file=sys.stderr)
        return 1

    path_el.set("d", new_d)
    tree.write(out_path, xml_declaration=False, encoding="utf-8")
    print(f"  {in_path.name} -> {out_path.name}: {len(d)} chars -> {len(new_d)} chars")
    return 0


if __name__ == "__main__":
    sys.exit(main())
