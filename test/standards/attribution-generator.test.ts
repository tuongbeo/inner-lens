import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { generateAttributionCatalogModule } from "../../scripts/generate-attribution-catalog.js";
import { loadAttributionCatalog } from "../../src/standards/attribution-catalog.js";
import { attributionCatalogData } from "../../src/standards/generated/attribution-catalog.js";

const REPO_ROOT = join(import.meta.dirname, "..", "..");
const TEXT = "官星透幹，主貴氣。財旺生官，利於仕途。";
const MODULE_PATH = join("src", "standards", "generated", "attribution-catalog.ts");

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function write(root: string, relativePath: string, content: string): void {
  const file = join(root, relativePath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content, "utf8");
}

function classicalSource(sourceId: string, lineageGroup: string, citeAs: string[]): object {
  return {
    sourceId,
    role: "classical-text",
    revision: "1234567",
    reviewStatus: "source-checked",
    author: "fake author",
    era: "fake era",
    lineageGroup,
    edition: "fake edition",
    citeAs,
    pinnedFiles: [{ path: `${sourceId}/1/text.txt`, sha256: "0".repeat(64) }],
  };
}

function attribution(id: string, sourceIds: string[]): object {
  return {
    id,
    topic: "career",
    schoolProfileId: "bazi.school.ziping",
    methodCardId: "bazi.method.career-attribution.v1",
    claimRuleId: "bazi.claim.career-test",
    subject: { kind: "ten-god-exposed", tenGodId: "bazi.ten-god.direct-officer", visibility: "stem" },
    attributionText: "Theo 《子平真詮》: 「官星透幹」 「財旺生官」, Chính Quan lộ can tháng thường được gán với khuôn phép trong công việc.",
    sources: sourceIds.map((sourceId, index) => ({
      sourceId,
      locator: "chapter 1",
      quote: index === 0 ? "官星透幹" : "財旺生官",
    })),
    concordance: "agree",
    counterChecks: ["Check the structure is not broken."],
    reviews: [
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "2026-10-07",
        decision: "approved",
      },
    ],
  };
}

/** A temp root with the real schemas and activation file, a fake two-source register and a fake catalog. */
function makeFixtureRoot(records: object[]): string {
  const root = mkdtempSync(join(tmpdir(), "attribution-generator-"));
  roots.push(root);
  for (const file of [
    join("standards", "schemas", "attribution.schema.json"),
    join("standards", "schemas", "method-activation.schema.json"),
    join("standards", "schemas", "private-owner-attestation.schema.json"),
    join("standards", "activation", "method-activation.yaml"),
    join("standards", "sources", "private-owner-attestations.yaml"),
  ]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(join(REPO_ROOT, file), join(root, file));
  }
  write(root, join("standards", "sources", "source-register.yaml"), stringify({
    sources: [
      classicalSource("classic.fake-a", "group-a", ["《甲書》", "Giáp Thư"]),
      classicalSource("classic.fake-b", "group-b", ["《乙書》", "Ất Thư"]),
      classicalSource("classic.fake-unused", "group-c", ["《丙書》"]),
    ],
  }));
  for (const sourceId of ["classic.fake-a", "classic.fake-b", "classic.fake-unused"]) {
    write(root, join("standards", "vendor", "classics", sourceId, "1", "text.txt"), TEXT);
  }
  if (records.length > 0) {
    write(root, join("standards", "registry", "attributions", "career.yaml"), stringify({ records }));
  }
  return root;
}

const runCli = (root: string, flag: string) =>
  spawnSync(
    join(REPO_ROOT, "node_modules", ".bin", "tsx"),
    [join(REPO_ROOT, "scripts", "generate-attribution-catalog.ts"), flag],
    { cwd: root, encoding: "utf8" },
  );

describe("generateAttributionCatalogModule", () => {
  it("emits a module for the real catalog that satisfies the structural invariants", () => {
    const rendered = generateAttributionCatalogModule(REPO_ROOT);
    expect(rendered).toContain("export const attributionCatalogData");
    expect(rendered).toContain("export type AttributionCatalogData = typeof attributionCatalogData");
    expect(attributionCatalogData.version).toBe(1);
    const ids = attributionCatalogData.records.map((record) => record.id);
    expect(ids).toEqual([...ids].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0)));
    const referenced = new Set(attributionCatalogData.records.flatMap((record) => record.sources.map((ref) => ref.sourceId)));
    expect(new Set(Object.keys(attributionCatalogData.sources))).toEqual(referenced);
  });

  it("keeps the committed generated module in sync with the YAML", () => {
    expect(readFileSync(join(REPO_ROOT, MODULE_PATH), "utf8")).toBe(generateAttributionCatalogModule(REPO_ROOT));
  });

  it("does not import node built-ins into the Worker-bundled module", () => {
    expect(generateAttributionCatalogModule(REPO_ROOT)).not.toMatch(/node:|\bfs\b/);
  });

  it("sorts records by id, keeps only referenced sources and is byte-identical across runs", () => {
    const root = makeFixtureRoot([
      attribution("bazi.attribution.career.zzz", ["classic.fake-b", "classic.fake-a"]),
      attribution("bazi.attribution.career.aaa", ["classic.fake-a", "classic.fake-b"]),
    ]);

    const first = generateAttributionCatalogModule(root);
    expect(generateAttributionCatalogModule(root)).toBe(first);
    expect(first.indexOf("bazi.attribution.career.aaa")).toBeLessThan(first.indexOf("bazi.attribution.career.zzz"));

    const sources = generatedSourcesOf(first);
    expect(Object.keys(sources)).toEqual(["classic.fake-a", "classic.fake-b"]);
    expect(sources["classic.fake-a"]).toEqual({
      title: "《甲書》",
      citeAs: ["《甲書》", "Giáp Thư"],
      lineageGroup: "group-a",
    });
  });

  it("fails generation for a catalog that violates the semantic checks", () => {
    const bad = attribution("bazi.attribution.career.bad", ["classic.fake-a", "classic.fake-b"]) as { sources: { quote: string }[] };
    bad.sources[0]!.quote = "not in the pinned text";
    const root = makeFixtureRoot([bad]);

    expect(() => generateAttributionCatalogModule(root)).toThrow(/bazi\.attribution\.career\.bad.*quote not found/s);
  });
});

describe("Ziwei career attribution registry (Task 10)", () => {
  it("ships an empty Ziwei registry file that the real catalog loads", () => {
    const file = join(REPO_ROOT, "standards", "registry", "attributions", "ziwei-career.yaml");
    expect(parse(readFileSync(file, "utf8"))).toEqual({ records: [] });
    expect(loadAttributionCatalog(REPO_ROOT).filter(({ methodCardId }) => methodCardId.startsWith("ziwei."))).toEqual([]);
    expect(attributionCatalogData.records.filter(({ methodCardId }) => methodCardId.startsWith("ziwei."))).toEqual([]);
  });

  it("accepts a record owned by the flagged Ziwei career card", () => {
    const record = {
      ...attribution("ziwei.attribution.career.fixture", ["classic.fake-a", "classic.fake-b"]),
      schoolProfileId: "ziwei.school.zhongzhou.v1",
      methodCardId: "ziwei.method.career-attribution.v1",
      claimRuleId: "ziwei.claim.career-attribution.v1",
      subject: { kind: "ziwei-palace-stars", palaceId: "ziwei.palace.career", starIds: ["ziwei.star.zi-wei", "ziwei.star.tian-xiang"] },
    };
    expect(() => generateAttributionCatalogModule(makeFixtureRoot([record]))).not.toThrow();
  });
});

describe("generate-attribution-catalog CLI", () => {
  it("--check reports drift and --write repairs it", () => {
    const root = makeFixtureRoot([attribution("bazi.attribution.career.one", ["classic.fake-a", "classic.fake-b"])]);

    const missing = runCli(root, "--check");
    expect(missing.status).toBe(1);
    expect(missing.stderr.trim()).toBe("Attribution catalog module is stale; run npm run generate:attributions");

    expect(runCli(root, "--write").status).toBe(0);
    expect(readFileSync(join(root, MODULE_PATH), "utf8")).toBe(generateAttributionCatalogModule(root));
    expect(runCli(root, "--check").status).toBe(0);

    write(root, join("standards", "registry", "attributions", "career.yaml"), stringify({
      records: [
        attribution("bazi.attribution.career.one", ["classic.fake-a", "classic.fake-b"]),
        attribution("bazi.attribution.career.two", ["classic.fake-a", "classic.fake-b"]),
      ],
    }));
    const drifted = runCli(root, "--check");
    expect(drifted.status).toBe(1);
    expect(drifted.stderr).toContain("stale");
  }, 30_000);
});

/** Parses the `sources` object back out of the rendered module text. */
function generatedSourcesOf(rendered: string): Record<string, { title: string; citeAs: string[]; lineageGroup: string }> {
  const match = /export const attributionCatalogData = (\{[\s\S]*?\n\}) as unknown as/.exec(rendered);
  if (!match) throw new Error("attributionCatalogData literal not found");
  return (JSON.parse(match[1]!) as { sources: Record<string, { title: string; citeAs: string[]; lineageGroup: string }> }).sources;
}
