import fs from "node:fs";

import { describe, expect, it } from "vitest";

describe("site quality automation", () => {
  it("runs three bilingual Lighthouse passes at the approved thresholds", () => {
    const configSource = fs.readFileSync("lighthouserc.json", "utf8");
    const config = JSON.parse(configSource);

    expect(config.ci.collect).toMatchObject({
      numberOfRuns: 3,
      startServerReadyPattern: "Ready on http://localhost:8787",
      url: ["http://127.0.0.1:8787/", "http://127.0.0.1:8787/en"],
      // Lighthouse 12.6.1 cannot use Chrome 151's Network.loadNetworkResource
      // for robots.txt. The static-assets suite validates the real file instead.
      settings: { skipAudits: ["robots-txt"] },
    });
    expect(config.ci.assert.assertions).toEqual({
      "categories:performance": ["error", { minScore: 0.9 }],
      "categories:accessibility": ["error", { minScore: 0.95 }],
      "categories:best-practices": ["error", { minScore: 0.95 }],
      "categories:seo": ["error", { minScore: 0.95 }],
    });
    expect(config.ci.upload).toEqual({
      target: "filesystem",
      outputDir: ".lighthouseci",
    });
    expect(configSource).not.toContain("temporary-public-storage");
  });

  it("wires every site quality gate into package scripts", () => {
    const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));

    for (const script of ["test:site:e2e", "test:site:visual", "test:bundle", "test:lighthouse"]) {
      expect(packageJson.scripts[script], script).toBeTypeOf("string");
    }
  });

  it("uses a Vite 8-compatible Vitest graph without a plugin type bridge", () => {
    const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
    const vitestConfig = fs.readFileSync("vitest.web.config.ts", "utf8");

    expect(packageJson.devDependencies).toMatchObject({
      "@vitejs/plugin-react": "6.1.1",
      vite: "8.2.2",
      vitest: "4.1.11",
    });
    expect(vitestConfig).not.toContain("VitestPlugin");
    expect(vitestConfig).not.toContain("as unknown as");
  });
});
