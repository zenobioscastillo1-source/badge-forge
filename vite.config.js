import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true },
  build: {
    // The only large chunk is offsetPaths.json, which is deliberately
    // code-split (dynamic import) and lazy-loaded — not part of the initial
    // bundle. Raise the warning ceiling so the build stays quiet.
    chunkSizeWarningLimit: 900,
  },
});
