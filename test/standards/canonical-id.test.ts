import { describe, expect, it } from "vitest";
import { makeCanonicalId, parseCanonicalId } from "../../src/standards/canonical-id.js";

describe("canonical IDs", () => {
  it("accepts stable dot-separated IDs", () => {
    expect(parseCanonicalId("liuyao.relation.parents")).toBe("liuyao.relation.parents");
    expect(makeCanonicalId("ziwei", "star", "ju-men")).toBe("ziwei.star.ju-men");
  });

  it.each(["Ziwei.star.jumen", "bazi..jia", "liuyao.role.world!", "star.jumen"])(
    "rejects %s",
    (value) => expect(() => parseCanonicalId(value)).toThrow(`Invalid canonical ID: ${value}`),
  );
});
