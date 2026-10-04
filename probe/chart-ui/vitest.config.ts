import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["probe/chart-ui/**/*.test.ts"],
  },
});
