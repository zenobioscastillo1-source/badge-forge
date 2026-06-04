import { useState, useCallback } from "react";
import BadgeRenderer from "../badge/BadgeRenderer.jsx";
import DesignOverlay from "../badge/DesignOverlay.jsx";
import { renderBadgeSvgString } from "../badge/renderBadgeSvg.js";
import { downloadSvg, downloadPng } from "../badge/exportBadge.js";

const PNG_SIZES = [256, 512, 1024, 2048];

export default function PreviewPanel({ config, setConfig }) {
  const [showGrid, setShowGrid] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pngSize, setPngSize] = useState(1024);
  const [exportingPng, setExportingPng] = useState(false);

  const handleExport = useCallback(() => {
    downloadSvg(
      renderBadgeSvgString(config),
      `badge-${config.shape}-${Date.now()}.svg`,
    );
  }, [config]);

  const handleExportPng = useCallback(async () => {
    setExportingPng(true);
    try {
      // Re-render with the target raster size baked into the SVG so the
      // browser decodes it at the exact intrinsic resolution we want to draw.
      const svgString = renderBadgeSvgString(config, { pixelSize: pngSize });
      await downloadPng(
        svgString,
        `badge-${config.shape}-${pngSize}px-${Date.now()}.png`,
        { pixelSize: pngSize },
      );
    } finally {
      setExportingPng(false);
    }
  }, [config, pngSize]);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(renderBadgeSvgString(config));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }, [config]);

  const toggleBezier = useCallback(() => {
    setConfig((c) => ({ ...c, showBezier: !c.showBezier }));
  }, [setConfig]);

  return (
    <section className="preview" aria-label="Badge preview">
      <header className="preview__header">
        <h2 className="preview__title">Preview</h2>
        <div style={{ display: "flex", gap: "var(--s-1)" }}>
          <button
            type="button"
            className="toggle-btn"
            aria-pressed={showGrid}
            onClick={() => setShowGrid((v) => !v)}
          >
            Grid
          </button>
          <button
            type="button"
            className="toggle-btn"
            aria-pressed={!!config.showBezier}
            onClick={toggleBezier}
            title="Show Bezier control points"
          >
            Bezier
          </button>
        </div>
      </header>

      <div className="canvas-wrap">
        <div className="canvas">
          <BadgeRenderer config={config} />
          <DesignOverlay
            config={config}
            showGrid={showGrid}
            showBezier={config.showBezier}
          />
        </div>

        <div className="mini-row" aria-label="Size previews">
          {[48, 32, 16].map((s) => (
            <div key={s} className="mini">
              <div style={{ width: s, height: s }} aria-hidden="true">
                <BadgeRenderer config={config} />
              </div>
              <span className="mini__label">{s}px</span>
            </div>
          ))}
        </div>
      </div>

      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={handleExport}>
          ↓ Export SVG
        </button>
        <div className="png-export">
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleExportPng}
            disabled={exportingPng}
          >
            {exportingPng ? "Rendering…" : "↓ Export PNG"}
          </button>
          <select
            className="select select--compact"
            value={pngSize}
            onChange={(e) => setPngSize(+e.target.value)}
            aria-label="PNG export size"
            disabled={exportingPng}
          >
            {PNG_SIZES.map((s) => (
              <option key={s} value={s}>{s}px</option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn--secondary" onClick={handleCopy}>
          {copied ? "✓ Copied" : "Copy SVG"}
        </button>
      </div>
    </section>
  );
}
