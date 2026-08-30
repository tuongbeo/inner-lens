import fs from "node:fs";

import { describe, expect, it } from "vitest";

describe("site quality automation", () => {
  it("runs three bilingual Lighthouse passes at the approved thresholds", () => {
    const config = JSON.parse(fs.readFileSync("lighthouserc.json", "utf8"));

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
  });

  it("wires every site quality gate into package scripts and CI", () => {
    const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
    const workflow = fs.readFileSync(".github/workflows/site-quality.yml", "utf8");

    for (const script of ["test:site:e2e", "test:site:visual", "test:bundle", "test:lighthouse"]) {
      expect(packageJson.scripts[script], script).toBeTypeOf("string");
      expect(workflow).toContain(`npm run ${script}`);
    }
    expect(workflow).toContain("if: failure()");
  });
});
