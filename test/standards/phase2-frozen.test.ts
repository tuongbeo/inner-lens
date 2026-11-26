import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");
const fixturePath = join(root, "test", "fixtures", "phase2-frozen-sha256.json");

const FROZEN_PATHS = [
  ...["ziwei", "bazi"].flatMap((method) =>
    ["career-attribution", "relationship-attribution", "domain-analysis"].map(
      (name) => `standards/method-cards/${method}/${name}-v1.yaml`,
    ),
  ),
  ...["ziwei", "bazi"].flatMap((method) =>
    ["career-attribution", "relationship-attribution"].map(
      (name) => `standards/reviews/${method}/${name}-claim-rules.yaml`,
    ),
  ),
  "standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml",
  "standards/reviews/bazi/ziping-domain-claim-rules.yaml",
  ...readdirSync(join(root, "standards", "registry", "attributions"))
    .filter((file) => file.endsWith(".yaml"))
    .map((file) => `standards/registry/attributions/${file}`),
];

describe("phase 2 frozen files", () => {
  it("frozen files are byte-identical to baseline", () => {
    const baseline = JSON.parse(readFileSync(fixturePath, "utf8")) as Record<string, string>;
    // Every expected file must be pinned in the baseline (a missing file also throws on read below).
    expect(Object.keys(baseline).sort()).toEqual([...FROZEN_PATHS].sort());
    const actual: Record<string, string> = {};
    for (const path of FROZEN_PATHS) {
      actual[path] = createHash("sha256").update(readFileSync(join(root, path))).digest("hex");
    }
    expect(actual).toEqual(baseline);
  });
});
