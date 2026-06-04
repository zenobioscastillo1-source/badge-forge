/**
 * Round all decimal coordinates in an SVG path "d" string to a given precision
 * and strip trailing zeros. Keeps the path semantically identical, just cleaner.
 *
 * Inspired by svg-precision's "round to 3-4 decimals, no NaN" rule.
 * Default is 2 decimals — sufficient for a 300px viewBox where sub-pixel
 * precision below 0.01 is invisible.
 */
export function formatPath(d, precision = 2) {
  if (!d) return d;
  return d.replace(/-?\d+\.\d+/g, (m) => {
    const n = parseFloat(m);
    if (!Number.isFinite(n)) return m;
    return n.toFixed(precision).replace(/\.?0+$/, "");
  });
}
