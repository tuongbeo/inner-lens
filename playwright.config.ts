import { defineConfig } from "@playwright/test";

// Selected via `--project`; the chart-app project loads HTML directly and needs no build or Worker.
const selectedProjects = process.argv.flatMap((arg, i, all) =>
  arg.startsWith("--project=") ? [arg.slice(10)] : arg === "--project" && all[i + 1] ? [all[i + 1]] : []);
const needsWebServer = !(selectedProjects.length > 0 && selectedProjects.every((name) => name === "chart-app"));

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI
    ? [["html", { open: "never" }], ["list"]]
    : "list",
  snapshotPathTemplate: "{testDir}/{testFilePath}-snapshots/{arg}-{platform}{ext}",
  use: {
    baseURL: "http://127.0.0.1:8787",
    colorScheme: "light",
    contextOptions: { reducedMotion: "reduce" },
    locale: "vi-VN",
    trace: "retain-on-failure",
    // This environment pre-installs a Chromium build under a revision that
    // doesn't match this pinned @playwright/test version's expected download
    // revision (browser downloads are disabled here) -- point launches at the
    // pre-installed binary instead of the revision Playwright would otherwise
    // look for under PLAYWRIGHT_BROWSERS_PATH.
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {},
  },
  webServer: needsWebServer
    ? {
        command: "npm run build && npx wrangler dev --port 8787",
        url: "http://127.0.0.1:8787/health",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      }
    : undefined,
  projects: [
    { name: "chromium", use: { browserName: "chromium" }, testIgnore: /report-widget|chart-app\.spec/ },
    {
      // Task 3 (Plan 5): the report-widget suites store their deterministic
      // screenshots under a fixed `e2e/__screenshots__/report-widget/`
      // directory rather than the site suites' per-file `-snapshots/` layout,
      // since these screenshots cover one shared widget resource fetched
      // directly from the Worker (not a routed site page).
      name: "report-widget",
      use: { browserName: "chromium" },
      testMatch: /report-widget/,
      snapshotPathTemplate: "e2e/__screenshots__/report-widget/{arg}{ext}",
    },
    {
      // Chart widget suite: loads the generated, self-contained widget HTML
      // directly via page.setContent, so it needs no Worker round trip.
      name: "chart-app",
      use: { browserName: "chromium" },
      testMatch: /chart-app\.spec/,
    },
  ],
});
