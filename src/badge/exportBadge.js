// Export helpers — take a serialized SVG string (from renderBadgeSvgString)
// and trigger a browser download. No DOM-tree scrubbing, no XMLSerializer:
// the badge is generated as a string in one place, and that string is what
// ships out.

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadSvg(svgString, filename) {
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  triggerDownload(blob, filename);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode SVG"));
    img.src = src;
  });
}

/**
 * Rasterize an SVG string to PNG by drawing it onto a canvas at the requested
 * pixel size, then triggering a download. The SVG is loaded as a blob URL —
 * no inline data: URI so non-ASCII paths (rare here, but possible via user
 * input later) don't need base64 encoding.
 *
 * @param {string} svgString
 * @param {string} filename
 * @param {{ pixelSize?: number, background?: string|null }} [opts]
 */
export async function downloadPng(
  svgString,
  filename,
  { pixelSize = 1024, background = null } = {},
) {
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = pixelSize;
    canvas.height = pixelSize;
    const ctx = canvas.getContext("2d");
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, pixelSize, pixelSize);
    }
    ctx.drawImage(img, 0, 0, pixelSize, pixelSize);
    const pngBlob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
        "image/png",
      );
    });
    triggerDownload(pngBlob, filename);
  } finally {
    URL.revokeObjectURL(url);
  }
}
