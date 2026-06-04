import { useMemo } from "react";
import { getShape } from "../shapes/index.js";
import { formatPath } from "./formatPath.js";
import { extractBezierPoints } from "./bezierOverlay.js";
import { DEFAULT_SIZE } from "./renderBadgeSvg.js";

/**
 * Design-time overlays — grid + Bezier handles. Absolutely positioned over the
 * badge stage with pointer-events: none, sharing the same viewBox so coordinates
 * line up with the badge underneath.
 *
 * Lives entirely in the React tree; never reaches export pipelines.
 */
export default function DesignOverlay({
  config,
  size = DEFAULT_SIZE,
  showGrid = false,
  showBezier = false,
}) {
  const bezier = useMemo(() => {
    if (!showBezier) return null;
    const def = getShape(config.shape);
    if (!def) return null;
    const opts = {
      cornerRadius: config.cornerRadius,
      padding: config.padding,
      scallops: config.scallops,
      starPoints: config.starPoints,
      shieldTop: config.shieldTop,
      shieldSide: config.shieldSide,
      shieldBottom: config.shieldBottom,
    };
    return extractBezierPoints(formatPath(def.generate(size, opts)));
  }, [
    showBezier, config.shape, config.cornerRadius, config.padding,
    config.scallops, config.starPoints,
    config.shieldTop, config.shieldSide, config.shieldBottom, size,
  ]);

  if (!showGrid && !bezier) return null;

  return (
    <svg
      className="overlay-layer"
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      {showGrid && (
        <g opacity="0.08">
          {Array.from({ length: 11 }, (_, i) => (
            <line key={`v${i}`} x1={i * (size / 10)} y1="0" x2={i * (size / 10)} y2={size} stroke="#000" strokeWidth="0.5" />
          ))}
          {Array.from({ length: 11 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={i * (size / 10)} x2={size} y2={i * (size / 10)} stroke="#000" strokeWidth="0.5" />
          ))}
          <line x1={size / 2} y1="0" x2={size / 2} y2={size} stroke="#C8553D" strokeWidth="0.7" />
          <line x1="0" y1={size / 2} x2={size} y2={size / 2} stroke="#C8553D" strokeWidth="0.7" />
        </g>
      )}

      {bezier && (
        <g>
          {bezier.handles.map(([[x1, y1], [x2, y2]], i) => (
            <line key={`h${i}`} x1={x1} y1={y1} x2={x2} y2={y2}
              stroke="#C8553D" strokeWidth="0.8" strokeDasharray="3 2" opacity="0.6" />
          ))}
          {bezier.controls.map(([x, y], i) => (
            <circle key={`c${i}`} cx={x} cy={y} r="3.5"
              fill="#F4EAD5" stroke="#C8553D" strokeWidth="1.4" />
          ))}
          {bezier.anchors.map(([x, y], i) => (
            <rect key={`a${i}`} x={x - 3} y={y - 3} width="6" height="6"
              fill="#1A1A1A" stroke="#F4EAD5" strokeWidth="1" />
          ))}
        </g>
      )}
    </svg>
  );
}
