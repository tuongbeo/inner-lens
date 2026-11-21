import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");

// SHA-256 of the six career files as of the relationship-attribution plan baseline (commit d1fdeac).
const CAREER_FILE_HASHES: Record<string, string> = {
  "standards/method-cards/bazi/career-attribution-v1.yaml": "192cb9a1ead63bb79902697568d7b95eb8eda19a3ffef016d3f01d3162957afb",
  "standards/method-cards/ziwei/career-attribution-v1.yaml": "dfe1d159fb7681e8f7cb37b7d7a54cd6fe1310df1b45fa57238451702b479b12",
  "standards/reviews/bazi/career-attribution-claim-rules.yaml": "3c42315fd54857c84497893b74292c2c85a7e80db86e6d17762ca8177fd342f2",
  "standards/reviews/ziwei/career-attribution-claim-rules.yaml": "9170102e8fef3c3bb0a6b1c0039c7409a1bd391cc3ee16d3eab66676c3a1f263",
  "standards/registry/attributions/bazi-career.yaml": "4defdf2438c3976ef089f7038df33a02b64a731e9410ca99dacb0c6b5683b083",
  "standards/registry/attributions/ziwei-career.yaml": "30206c97a6bbd93c910bda24d365a0028307ef2a4ceba061f6cfab26335849c2",
};

describe("career invariants", () => {
  it("career cards, claim rules and catalogs are unchanged", () => {
    const actual: Record<string, string> = {};
    for (const path of Object.keys(CAREER_FILE_HASHES)) {
      actual[path] = createHash("sha256").update(readFileSync(join(root, path))).digest("hex");
    }
    expect(actual).toEqual(CAREER_FILE_HASHES);
  });
});
