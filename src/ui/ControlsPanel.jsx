import { useId, useRef, useState, useSyncExternalStore } from "react";
import { getShape, CATEGORIES, shapesByCategory } from "../shapes/index.js";
import { addImport, subscribeImports, listImports } from "../shapes/imports.js";
import { PALETTES } from "../data/palettes.js";
import { traceImageToShape } from "../badge/traceImage.js";
import { importSvgToShape } from "../badge/importSvg.js";

function Section({ title, children, id }) {
  return (
    <section className="section" aria-labelledby={id}>
      <h2 id={id} className="section__title">{title}</h2>
      {children}
    </section>
  );
}

function Slider({ label, value, min, max, step = 1, onChange, suffix }) {
  const id = useId();
  return (
    <div className="field">
      <div className="field__row">
        <label htmlFor={id} className="field__label">{label}</label>
        <span className="field__value" aria-hidden="true">
          {value}{suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
      />
    </div>
  );
}

function SelectField({ label, value, options, onChange }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field__label">{label}</label>
      <select
        id={id}
        className="select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  const id = useId();
  return (
    <div className="color-item">
      <label htmlFor={id} className="field__label">{label}</label>
      <div className="color-input-wrap">
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color`}
        />
        <span className="color-hex">{value.toUpperCase()}</span>
      </div>
    </div>
  );
}

export default function ControlsPanel({ config, setConfig }) {
  // Subscribe to the imports registry so newly-traced shapes appear in the
  // picker on the same tick the trace resolves.
  useSyncExternalStore(subscribeImports, listImports, listImports);
  const def = getShape(config.shape);
  const grouped = shapesByCategory();
  const paramId = (p) => (typeof p === "string" ? p : p.id);
  const has = (id) => def.params.some((p) => paramId(p) === id);
  const getSelect = (id) =>
    def.params.find((p) => typeof p === "object" && p.id === id);

  const update = (patch) => setConfig((c) => ({ ...c, ...patch }));

  const fileInputRef = useRef(null);
  const svgInputRef = useRef(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState(null);

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file later
    if (!file) return;
    setImportError(null);
    setImporting(true);
    try {
      const shape = await traceImageToShape(file);
      addImport(shape);
      update({ shape: shape.id });
    } catch (err) {
      setImportError(err.message);
    } finally {
      setImporting(false);
    }
  };

  const handleImportSvg = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportError(null);
    setImporting(true);
    try {
      const shape = await importSvgToShape(file);
      addImport(shape);
      update({ shape: shape.id });
    } catch (err) {
      setImportError(err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <aside className="controls" aria-label="Badge controls">
      <Section id="sec-shape" title="Shape">
        {CATEGORIES.map((cat) => {
          // Hide the Imports group until the user has actually imported something.
          if (cat.id === "imports" && grouped[cat.id].length === 0) return null;
          return (
            <div key={cat.id} style={{ marginBottom: "var(--s-4)" }}>
              <p className="section__subtitle">{cat.label}</p>
              <div className="shape-grid" role="radiogroup" aria-label={cat.label}>
                {grouped[cat.id].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={config.shape === s.id}
                    aria-pressed={config.shape === s.id}
                    onClick={() => update({ shape: s.id, ...s.defaultOpts })}
                    className="shape-btn"
                    title={s.label}
                  >
                    <span className="shape-btn__icon" aria-hidden="true">{s.icon}</span>
                    <span className="shape-btn__label">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}

        <div className="import-row">
          <div className="import-row__buttons">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
            >
              {importing ? "Working…" : "↑ Image"}
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => svgInputRef.current?.click()}
              disabled={importing}
            >
              ↑ SVG
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImportFile}
            style={{ display: "none" }}
          />
          <input
            ref={svgInputRef}
            type="file"
            accept=".svg,image/svg+xml"
            onChange={handleImportSvg}
            style={{ display: "none" }}
          />
          <p className="field__hint">
            Image: traced via potrace (best for high-contrast silhouettes).
            SVG: pixel-perfect, picks the largest path. Session-only.
          </p>
          {importError && (
            <p className="field__hint import-error">{importError}</p>
          )}
        </div>
      </Section>

      <Section id="sec-params" title="Parameters">
        {has("cornerRadius") && (
          <Slider
            label="Corner Radius"
            value={config.cornerRadius}
            min={0}
            max={50}
            onChange={(v) => update({ cornerRadius: v })}
          />
        )}
        {has("padding") && (
          <Slider
            label="Padding"
            value={config.padding}
            min={5}
            max={60}
            onChange={(v) => update({ padding: v })}
          />
        )}
        {has("scallops") && (
          <Slider
            label="Scallop Count"
            value={config.scallops}
            min={5}
            max={24}
            onChange={(v) => update({ scallops: v })}
          />
        )}
        {has("starPoints") && (
          <Slider
            label="Star Points"
            value={config.starPoints}
            min={3}
            max={12}
            onChange={(v) => update({ starPoints: v })}
          />
        )}
        {has("shieldTop") && (
          <SelectField
            label="Top Edge"
            value={config.shieldTop}
            options={getSelect("shieldTop").options}
            onChange={(v) => update({ shieldTop: v })}
          />
        )}
        {has("shieldSide") && (
          <SelectField
            label="Side Profile"
            value={config.shieldSide}
            options={getSelect("shieldSide").options}
            onChange={(v) => update({ shieldSide: v })}
          />
        )}
        {has("shieldBottom") && (
          <SelectField
            label="Bottom Tip"
            value={config.shieldBottom}
            options={getSelect("shieldBottom").options}
            onChange={(v) => update({ shieldBottom: v })}
          />
        )}
      </Section>

      <Section id="sec-stroke" title="Stroke">
        <Slider
          label="Width"
          value={config.strokeWidth}
          min={0}
          max={8}
          step={0.5}
          onChange={(v) => update({ strokeWidth: v })}
        />
      </Section>

      <Section id="sec-borders" title="Inner Borders">
        <Slider
          label="Count"
          value={config.borderCount}
          min={0}
          max={4}
          onChange={(v) => update({ borderCount: v })}
        />
        {config.borderCount > 0 && (
          <>
            <Slider
              label="First Offset"
              value={config.borderOffset}
              min={4}
              max={30}
              onChange={(v) => update({ borderOffset: v })}
            />
            <Slider
              label="Gap"
              value={config.borderStep}
              min={3}
              max={20}
              onChange={(v) => update({ borderStep: v })}
            />
            <Slider
              label="Line Weight"
              value={config.borderWidth}
              min={0.5}
              max={4}
              step={0.5}
              onChange={(v) => update({ borderWidth: v })}
            />
          </>
        )}
      </Section>

      <Section id="sec-colors" title="Colors">
        <div className="color-row">
          <ColorField
            label="Fill"
            value={config.fillColor}
            onChange={(v) => update({ fillColor: v })}
          />
          <ColorField
            label="Stroke"
            value={config.strokeColor}
            onChange={(v) => update({ strokeColor: v })}
          />
        </div>

        <div className="palette">
          {PALETTES.map((p) => (
            <div key={p.id} className="palette__group">
              <p className="section__subtitle">{p.label}</p>
              <div className="palette__swatches">
                {p.swatches.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="swatch"
                    style={{ "--swatch-bg": c }}
                    onClick={() => update({ fillColor: c })}
                    aria-label={`Set fill to ${c}`}
                    title={c}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </aside>
  );
}
