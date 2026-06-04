/** Default bbox: the padded square. Shapes override when they don't fill it. */
export function defaultBbox(size, opts) {
  const p = opts.padding;
  return { x: p, y: p, w: size - p * 2, h: size - p * 2 };
}
