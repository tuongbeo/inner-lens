import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "web",
  plugins: [react(), tailwindcss()],
  publicDir: "public",
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "web/src") } },
  build: {
    outDir: "../dist-site",
    emptyOutDir: true,
    manifest: true,
    assetsDir: "assets",
    rollupOptions: { input: path.resolve(import.meta.dirname, "web/src/app/entry-client.tsx") },
  },
});
