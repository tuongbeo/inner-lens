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
    // check:foundation-release is deliberately NOT chained into check:conformance right now: its
    // checked-in release record (standards/releases/foundation-private-beta-0.3.0.yaml) is pinned
    // to the retired foundation-private-beta channel by literal schema `const`s, and the live
    // compatibility channel is full-interpretation as of Task 1 of the integration-release plan --
    // there is no release record for that channel yet (that is Task 5's check:full-release, or a
    // later deployment task, to add). Chaining an unconditional "no record exists for this
    // channel" failure into check:conformance would make it permanently unpassable until that
    // record exists; check:foundation-release remains directly runnable and independently tested
    // (test/release/foundation-private-beta.test.ts) in the meantime.
    expect(packageJson.scripts["check:conformance"]).toBe(
      "npm run check:liuyao-validator && npm run check:omds && npm run check:attributions && npm run check:runtime-manifest && npm run check:compatibility && npm run check:report-browser-contract && npm run check:skills && npm run check:plugin && npm run check:chart-app && npm run typecheck:ui && npm run build && npm run typecheck:contracts && npm run test:interpretation-pipeline && npm run test",
    );
    expect(packageJson.scripts.check).toBe("npm run check:conformance");
  });
});
