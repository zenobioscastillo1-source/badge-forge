# Contributing to Badge Forge

Thanks for your interest! This is a small, focused tool — contributions that keep
it simple and dependency-light are most welcome.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
```

## Before opening a PR

```bash
npm run lint
npm run test
npm run build
npm run format   # apply Prettier
```

CI runs lint + test + build on every PR.

## Adding a shape

Shapes live in `src/shapes/`. Each exports objects following the contract
documented at the top of [`src/shapes/index.js`](src/shapes/index.js)
(`id`, `label`, `category`, `icon`, `generate`, `bbox`, `defaultOpts`, `params`).

- **Parametric** shapes build a path `d` string from `size` + `opts`.
- **Traced** shapes (`src/shapes/traced-shields.js`) bake a raw path from a
  vector editor and normalize it with `makeTracedShape()`.

### Verify geometry visually — don't eyeball the math

After any shape-geometry change, regenerate and inspect the renders:

```bash
npm run shapes:gen      # render every shape to test-renders/svg/
npm run shapes:render   # rasterize to PNG (needs system Chrome)
```

Then open the PNGs and confirm the silhouette before committing.

## Inner borders

Borders are **true parallel offsets** computed by `src/badge/offsetPath.js` at
runtime. The precomputed Shapely table (`src/data/offsetPaths.json`, regenerated
with `npm run shapes:offsets`, requires Python + Shapely) is an optional
exact-match enhancement, lazy-loaded as a separate chunk. If you change shape
geometry, the runtime offsetter already adapts — re-running the Python precompute
is only needed to refresh the exact-match cache.
