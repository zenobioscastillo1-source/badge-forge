/**
 * Parses an SVG path "d" string into anchor points (start/end of each segment)
 * and control points (Q/C handles), plus the lines connecting them.
 * Supports the commands actually used by our shape generators: M, L, Q, C, Z.
 * Absolute commands only — none of our generators emit relative variants.
 */
export function extractBezierPoints(pathData) {
  if (!pathData) return { anchors: [], controls: [], handles: [] };

  const anchors = [];
  const controls = [];
  const handles = [];

  const tokens = pathData.match(/[A-Za-z][^A-Za-z]*/g) || [];

  let curX = 0, curY = 0;
  let startX = 0, startY = 0;

  for (const token of tokens) {
    const cmd = token[0];
    const nums = token
      .slice(1)
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);

    if (cmd === "M") {
      [curX, curY] = nums;
      startX = curX;
      startY = curY;
      anchors.push([curX, curY]);
    } else if (cmd === "L") {
      [curX, curY] = nums;
      anchors.push([curX, curY]);
    } else if (cmd === "Q") {
      const [cx, cy, x, y] = nums;
      controls.push([cx, cy]);
      anchors.push([x, y]);
      handles.push([[curX, curY], [cx, cy]]);
      handles.push([[x, y], [cx, cy]]);
      curX = x;
      curY = y;
    } else if (cmd === "C") {
      const [cx1, cy1, cx2, cy2, x, y] = nums;
      controls.push([cx1, cy1]);
      controls.push([cx2, cy2]);
      anchors.push([x, y]);
      handles.push([[curX, curY], [cx1, cy1]]);
      handles.push([[x, y], [cx2, cy2]]);
      curX = x;
      curY = y;
    } else if (cmd === "Z" || cmd === "z") {
      curX = startX;
      curY = startY;
    }
  }

  return { anchors, controls, handles };
}
