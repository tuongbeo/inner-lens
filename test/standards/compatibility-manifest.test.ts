import { describe, expect, it } from "vitest";

import { SERVICE_VERSION } from "../../src/version.js";
import {
  assertCompatibleArtifactSet,
  compatibilityManifest,
} from "../../src/standards/generated/compatibility-manifest.js";

describe("compatibility manifest", () => {
  it("rejects an unpinned Ziwei method version", () => {
    expect(() => assertCompatibleArtifactSet({
      ...compatibilityManifest,
      methods: { ...compatibilityManifest.methods, "ziwei.method.domain-analysis.v1": 99 },
    })).toThrow(/compatibility mismatch/);
  });

  it("pins all four packaged Skills", () => {
    expect(Object.keys(compatibilityManifest.skills).sort()).toEqual([
      "interpret-bazi", "interpret-liuyao", "interpret-ziwei", "synthesize-metaphysics",
    ]);
  });

  it("pins the generated manifest to the current Worker release", () => {
    expect(compatibilityManifest.worker.version).toBe(SERVICE_VERSION);
  });

  it("does not let an unavailable artifact be presented as active", () => {
    const baziTemporal = compatibilityManifest.temporalSchemas["bazi.temporal"];
    expect(baziTemporal).toMatchObject({ state: "unavailable" });
    expect(() => assertCompatibleArtifactSet({
      ...compatibilityManifest,
      temporalSchemas: {
        ...compatibilityManifest.temporalSchemas,
        "bazi.temporal": { ...baziTemporal, state: "active" },
      },
    })).toThrow(/compatibility mismatch/);
  });
});
