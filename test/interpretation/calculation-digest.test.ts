import { describe, expect, it } from "vitest";

import { calculationDigest } from "../../src/interpretation/runtime/calculation-digest.js";

describe("calculation digest", () => {
  it("is stable across reordered canonical object keys", async () => {
    const left = { system: "ziwei", facts: { palaceId: "ziwei.palace.life", starId: "ziwei.star.zi-wei" } };
    const right = { facts: { starId: "ziwei.star.zi-wei", palaceId: "ziwei.palace.life" }, system: "ziwei" };

    await expect(calculationDigest(left)).resolves.toBe(await calculationDigest(right));
  });

  it("changes when a canonical fact changes", async () => {
    const base = { system: "ziwei", palaceId: "ziwei.palace.life" };
    const changed = { system: "ziwei", palaceId: "ziwei.palace.career" };

    expect(await calculationDigest(base)).not.toBe(await calculationDigest(changed));
  });

  it("excludes display, overview, and view-model presentation extras", async () => {
    const canonical = { system: "ziwei", palaceId: "ziwei.palace.life" };
    const withPresentation = {
      ...canonical,
      display: { decadal: [1, 2], ages: [3, 4] },
      overview: { finding: "presentation only" },
      viewModel: { title: "presentation only" },
      presentation: { summary: "presentation only" },
    };

    expect(await calculationDigest(withPresentation)).toBe(await calculationDigest(canonical));
  });
});
