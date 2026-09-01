import { describe, expect, it } from "vitest";

import {
  getRuntimeMethod,
  runtimeValidationManifest,
} from "../../src/standards/generated/runtime-validation-manifest.js";

describe("runtime validation manifest", () => {
  it("contains ownership and obligations but no method prose", () => {
    const serialized = JSON.stringify(runtimeValidationManifest);

    expect(serialized).toContain("ziwei.method.domain-analysis.v1");
    expect(serialized).not.toContain("workflow");
    expect(serialized).not.toContain("sources");
    expect(serialized).not.toContain("traditional");
  });

  it("contains only canonical claim-rule ownership", () => {
    for (const method of runtimeValidationManifest.methods) {
      for (const claimRuleId of method.claimRuleIds) {
        expect(runtimeValidationManifest.claimRuleOwner[claimRuleId]).toBe(method.id);
      }
    }
  });

  it("resolves a generated method by canonical ID", () => {
    expect(getRuntimeMethod("ziwei.method.domain-analysis.v1")).toMatchObject({
      id: "ziwei.method.domain-analysis.v1",
      state: "unavailable",
    });
    expect(getRuntimeMethod("ziwei.method.unknown.v1")).toBeUndefined();
  });
});
