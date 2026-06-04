import { useState, useEffect } from "react";
import ControlsPanel from "./ControlsPanel.jsx";
import PreviewPanel from "./PreviewPanel.jsx";
import ContactSheet from "./ContactSheet.jsx";
import markUrl from "../../project-assets/BadgeForge_Logo.svg";
import wordmarkSvg from "../../project-assets/Wordmark.svg?raw";

const THEME_KEY = "badge-forge:theme";
function readInitialTheme() {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  // Always default to light — dark mode is opt-in via the ☾ toggle, even if
  // the user's system prefers dark.
  return "light";
}

const INITIAL_CONFIG = {
  shape: "configurable-shield",
  cornerRadius: 10,
  padding: 22,
  scallops: 12,
  starPoints: 5,
  shieldTop: "flat",
  shieldSide: "straight",
  shieldBottom: "point",
  fillColor: "#000000",
  strokeColor: "#F4EAD5",
  strokeWidth: 0,
  borderCount: 1,
  borderOffset: 10,
  borderStep: 6,
  borderWidth: 1.5,
  showBezier: false,
};

export default function App() {
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [view, setView] = useState("design"); // "design" | "sheet"
  const [theme, setTheme] = useState(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage blocked (private mode / Safari ITP). Theme still applies for
      // the session via the dataset write above.
    }
  }, [theme]);

  return (
    <div className="app">
      <header className="app__header">
        <div className="brand-block">
          <h1 className="sr-only">Badge Forge</h1>
          <div className="brand" aria-hidden="true">
            <img className="brand__mark" src={markUrl} alt="" />
            <span
              className="brand__wordmark"
              dangerouslySetInnerHTML={{ __html: wordmarkSvg }}
            />
          </div>
          <p className="app__subtitle">Shape Generator for Designers</p>
        </div>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <div className="app__view-toggle" role="tablist" aria-label="View mode">
            <button
              role="tab"
              aria-pressed={view === "design"}
              aria-selected={view === "design"}
              onClick={() => setView("design")}
            >
              Design
            </button>
            <button
              role="tab"
              aria-pressed={view === "sheet"}
              aria-selected={view === "sheet"}
              onClick={() => setView("sheet")}
            >
              Contact Sheet
            </button>
          </div>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? "☀" : "☾"}
          </button>
          <span className="app__version" aria-label="Version 0.2">v0.2</span>
        </div>
      </header>

      <main className="app__body">
        {view === "design" ? (
          <>
            <ControlsPanel config={config} setConfig={setConfig} />
            <PreviewPanel config={config} setConfig={setConfig} />
          </>
        ) : (
          <ContactSheet config={config} setConfig={setConfig} onPick={() => setView("design")} />
        )}
      </main>
    </div>
  );
}
