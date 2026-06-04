import svgpath from "svgpath";

/**
 * Parse an SVG path "d" string into anchor points (segment endpoints), control
 * points (Q/C handles), and the handle lines connecting anchors to controls.
 *
 * The path is first normalized with svgpath — `.abs()` (absolute coords),
 * `.unarc()` (arcs → cubics), `.unshort()` (S/T → C/Q) — so we only have to
 * handle M, L, H, V, C, Q, Z. This is what makes the overlay work for the traced
 * shapes too: their baked paths use relative commands, arcs, and H/V, which the
 * old uppercase-only parser silently dropped (leaving the overlay nearly empty).
 */
export function extractBezierPoints(pathData) {
  const anchors = [];
  const controls = [];
  const handles = [];
  if (!pathData) return { anchors, controls, handles };

  svgpath(pathData)
    .abs()
    .unarc()
    .unshort()
    .iterate((seg, _i, x, y) => {
      const cmd = seg[0];
      if (cmd === "M" || cmd === "L") {
        anchors.push([seg[1], seg[2]]);
      } else if (cmd === "H") {
        anchors.push([seg[1], y]);
      } else if (cmd === "V") {
        anchors.push([x, seg[1]]);
      } else if (cmd === "Q") {
        const [, cx, cy, ex, ey] = seg;
        controls.push([cx, cy]);
        anchors.push([ex, ey]);
        handles.push([[x, y], [cx, cy]]);
        handles.push([[ex, ey], [cx, cy]]);
      } else if (cmd === "C") {
        const [, c1x, c1y, c2x, c2y, ex, ey] = seg;
        controls.push([c1x, c1y], [c2x, c2y]);
        anchors.push([ex, ey]);
        handles.push([[x, y], [c1x, c1y]]);
        handles.push([[ex, ey], [c2x, c2y]]);
      }
      // Z / z: closes the subpath, no new points to draw.
    });

  return { anchors, controls, handles };
}
