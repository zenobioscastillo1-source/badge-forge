// Runtime registry for shapes the user imports during a session — currently
// just image-traced silhouettes. Session-only: not persisted to localStorage,
// gone on page reload. (Users who want permanent shapes can use the CLI trace
// scripts and bake them into traced-shields.js.)
//
// Plain Map + listener set so the validator/renderer (framework-agnostic) can
// read the same store React subscribes to via useSyncExternalStore.

const _imports = new Map();
const _listeners = new Set();
// Cached array snapshot — React's useSyncExternalStore requires that
// getSnapshot return the same reference until something actually changes.
// We rebuild this array only on add/remove, never per-read.
let _snapshot = [];

export function addImport(def) {
  _imports.set(def.id, def);
  emit();
}

export function removeImport(id) {
  _imports.delete(id);
  emit();
}

export function getImport(id) {
  return _imports.get(id);
}

export function listImports() {
  return _snapshot;
}

export function subscribeImports(listener) {
  _listeners.add(listener);
  return () => _listeners.delete(listener);
}

function emit() {
  _snapshot = Array.from(_imports.values());
  for (const l of _listeners) l();
}
