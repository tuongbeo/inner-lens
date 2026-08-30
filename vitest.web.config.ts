import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "web/src") } },
  test: {
    environment: "jsdom",
    include: ["web/test/**/*.test.{ts,tsx}"],
    setupFiles: ["web/test/setup.ts"],
  },
});
