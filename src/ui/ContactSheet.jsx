import { useMemo } from "react";
import { SHAPES } from "../shapes/index.js";
import {
  TOP_OPTIONS,
  SIDE_OPTIONS,
  BOTTOM_OPTIONS,
} from "../shapes/configurable-shield.js";
import { formatPath } from "../badge/formatPath.js";
import { FIXED_PADDING } from "../badge/renderBadgeSvg.js";

const PREVIEW_SIZE = 300;

export default function ContactSheet({ config, setConfig, onPick }) {
  const def = SHAPES["configurable-shield"];

  const combos = useMemo(() => {
    const list = [];
    for (const top of TOP_OPTIONS) {
      for (const side of SIDE_OPTIONS) {
        for (const bottom of BOTTOM_OPTIONS) {
          const opts = {
            cornerRadius: config.cornerRadius,
            padding: FIXED_PADDING,
            shieldTop: top.value,
            shieldSide: side.value,
            shieldBottom: bottom.value,
          };
          list.push({
            top, side, bottom,
            d: formatPath(def.generate(PREVIEW_SIZE, opts)),
          });
        }
      }
    }
    return list;
  }, [def, config.cornerRadius]);

  const pick = (top, side, bottom) => {
    setConfig((c) => ({
      ...c,
      shape: "configurable-shield",
      shieldTop: top,
      shieldSide: side,
      shieldBottom: bottom,
    }));
    if (onPick) onPick();
  };

  return (
    <section className="contact-sheet" aria-label="Configurable shield contact sheet">
      <div className="contact-sheet__head">
        <div>
          <h2 className="preview__title">Configurable Shield · all combinations</h2>
          <p style={{
            margin: "var(--s-1) 0 0",
            fontSize: "var(--text-xs)",
            color: "var(--on-surface-soft)",
          }}>
            {combos.length} variations · click any cell to send it back to the Design view
          </p>
        </div>
      </div>

      <div className="contact-sheet__grid">
        {combos.map((c) => {
          const id = `${c.top.value}-${c.side.value}-${c.bottom.value}`;
          return (
            <button
              key={id}
              type="button"
              className="contact-cell"
              onClick={() => pick(c.top.value, c.side.value, c.bottom.value)}
              aria-label={`${c.top.label}, ${c.side.label}, ${c.bottom.label}`}
            >
              <div className="contact-cell__thumb">
                <svg viewBox={`0 0 ${PREVIEW_SIZE} ${PREVIEW_SIZE}`}>
                  <path
                    d={c.d}
                    fill={config.fillColor}
                    stroke={config.strokeWidth > 0 ? config.strokeColor : "none"}
                    strokeWidth={config.strokeWidth}
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="contact-cell__caption">
                {c.top.label}<br />
                <span style={{ color: "var(--on-surface-faint)" }}>
                  {c.side.label} · {c.bottom.label}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
