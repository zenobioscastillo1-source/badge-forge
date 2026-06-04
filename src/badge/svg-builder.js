// Lightweight, dependency-free SVG/XML builder.
// Ported from shields/badge-maker (CC0 1.0) so the same render path can be used
// in the browser, in build scripts (generate-svgs.js), and in a future npm
// package — without touching the React tree.
//
// API kept identical to shields' xml.js so future lifts from their renderers
// drop in unchanged.

export function stripXmlWhitespace(xml) {
  return xml.replace(/>\s+/g, ">").replace(/<\s+/g, "<").trim();
}

export function escapeXml(s) {
  if (typeof s === "number") return s;
  if (s === undefined || typeof s !== "string") return undefined;
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export class XmlElement {
  constructor({ name, content = [], attrs = {} }) {
    this.name = name;
    this.content = content;
    this.attrs = attrs;
  }

  render() {
    const attrsStr = Object.entries(this.attrs)
      .filter(([, v]) => v !== undefined && v !== null && v !== false)
      .map(([k, v]) => {
        const safe = typeof v === "string" || typeof v === "number" ? v : String(v);
        return ` ${k}="${escapeXml(safe)}"`;
      })
      .join("");
    if (this.content.length > 0) {
      const content = this.content
        .map((el) =>
          el && typeof el.render === "function" ? el.render() : escapeXml(el),
        )
        .join(" ");
      return stripXmlWhitespace(
        `<${this.name}${attrsStr}>${content}</${this.name}>`,
      );
    }
    return stripXmlWhitespace(`<${this.name}${attrsStr}/>`);
  }
}

// Renders multiple sibling tags without wrapping them in a <g>. Useful when a
// helper function needs to return more than one node.
export class ElementList {
  constructor({ content = [] }) {
    this.content = content;
  }

  render() {
    return this.content.reduce(
      (acc, el) =>
        el && typeof el.render === "function"
          ? acc + el.render()
          : acc + (escapeXml(el) ?? ""),
      "",
    );
  }
}
