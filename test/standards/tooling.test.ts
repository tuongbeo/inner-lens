import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";

describe("OMDS tooling", () => {
  it("runs OMDS, production, and canonical-contract checks before tests", () => {
    expect(packageJson.scripts["generate:omds"]).toBe("tsx scripts/generate-omds.ts --write");
    expect(packageJson.scripts["check:omds"]).toBe("tsx scripts/generate-omds.ts --check");
    expect(packageJson.scripts["check:foundation-release"]).toBe(
      "tsx scripts/check-foundation-release.ts --phase current",
    );
    expect(packageJson.scripts["typecheck:contracts"]).toBe("tsc -p tsconfig.contracts.json");
    expect(packageJson.scripts["test:interpretation-pipeline"]).toBe(
      "vitest run test/e2e-interpretation-pipeline.test.ts",
    );
    expect(packageJson.scripts["check:conformance"]).toBe(
      "npm run check:omds && npm run check:runtime-manifest && npm run check:compatibility && npm run check:report-browser-contract && npm run check:skills && npm run check:plugin && npm run check:foundation-release && npm run build && npm run typecheck:contracts && npm run test:interpretation-pipeline && npm run test",
    );
    expect(packageJson.scripts.check).toBe("npm run check:conformance");
  });
});
