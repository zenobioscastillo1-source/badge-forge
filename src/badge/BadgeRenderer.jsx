import { useMemo } from "react";
import { renderBadgeSvgString, DEFAULT_SIZE } from "./renderBadgeSvg.js";

/**
 * Renders the badge only — no grid, no Bezier handles. Overlays live in a
 * sibling component so exports stay clean by construction.
 *
 * The badge SVG is produced by renderBadgeSvgString (the same code path the
 * build scripts use) and injected via dangerouslySetInnerHTML. No DOM-tree
 * scrubbing on export; no two-source-of-truth between editor and exports.
 */
export default function BadgeRenderer({ config, size = DEFAULT_SIZE }) {
  const svgHtml = useMemo(
    () => renderBadgeSvgString(config, { size }),
    [config, size],
  );
  return (
    <div
      className="badge-stage"
      role="img"
      aria-label={`Preview of ${config.shape} badge`}
      dangerouslySetInnerHTML={{ __html: svgHtml }}
    />
  );
}
