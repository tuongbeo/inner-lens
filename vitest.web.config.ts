import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type ViteUserConfig } from "vitest/config";

type VitestPlugin = NonNullable<ViteUserConfig["plugins"]>[number];

export default defineConfig({
  // Vitest 3 exposes Vite 7 types while the locked React plugin exposes Vite 8 types.
  plugins: [react() as unknown as VitestPlugin],
  esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "web/src") } },
  test: {
    environment: "jsdom",
    include: ["web/test/**/*.test.{ts,tsx}"],
    setupFiles: ["web/test/setup.ts"],
  },
});
