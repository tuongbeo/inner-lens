import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateCatalog, renderCatalogModule } from "../../scripts/generate-omds.js";

function withCopiedStandards(run: (rootDir: string) => void): void {
  const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-omds-"));
  cpSync(join(process.cwd(), "standards"), join(rootDir, "standards"), { recursive: true });

  try {
    run(rootDir);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
}

describe("OMDS generator", () => {
  it("loads valid artifacts in canonical ID order", async () => {
    const catalog = await generateCatalog(process.cwd());
    const ids = catalog.definitions.map((entry) => entry.id);

    expect(ids).toEqual([...ids].sort());
    expect(catalog.schools.map((entry) => entry.id)).toContain("ziwei.school.zhongzhou.v1");
    expect(catalog.disputes.map((entry) => entry.id)).toEqual([
      "bazi.dispute.useful-god-concepts",
    ]);
  });

  it("renders byte-stable TypeScript", async () => {
    const catalog = await generateCatalog(process.cwd());

    expect(renderCatalogModule(catalog)).toBe(renderCatalogModule(catalog));
  });

  it("rejects duplicate canonical IDs across artifacts", () => {
    withCopiedStandards((rootDir) => {
      const registryFile = join(rootDir, "standards", "registry", "common", "five-elements.yaml");
      const duplicateFile = join(rootDir, "standards", "registry", "common", "zz-duplicate.yaml");
      writeFileSync(duplicateFile, readFileSync(registryFile, "utf8"), "utf8");

      expect(() => generateCatalog(rootDir)).toThrow("Duplicate canonical ID");
    });
  });

  it("rejects duplicate source IDs in the separate source register", () => {
    withCopiedStandards((rootDir) => {
      const sourceRegisterFile = join(
        rootDir,
        "standards",
        "sources",
        "source-register.yaml",
      );
      const sourceRegister = readFileSync(sourceRegisterFile, "utf8").replace(
        "sourceId: yigram-najia-rules",
        "sourceId: yaomancy-liuyao-engine",
      );
      writeFileSync(sourceRegisterFile, sourceRegister, "utf8");

      expect(() => generateCatalog(rootDir)).toThrow(
        "Duplicate sourceId yaomancy-liuyao-engine in standards/sources/source-register.yaml",
      );
    });
  });

  it("strict-compiles every discovered schema including unused schemas", () => {
    withCopiedStandards((rootDir) => {
      const unusedSchemaFile = join(
        rootDir,
        "standards",
        "schemas",
        "unused-invalid.schema.json",
      );
      writeFileSync(
        unusedSchemaFile,
        JSON.stringify(
          {
            $schema: "https://json-schema.org/draft/2020-12/schema",
            $id: "https://inner.lens/omds/schemas/unused-invalid.schema.json",
            type: "object",
            unknownKeyword: true,
          },
          null,
          2,
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(/unknown keyword.*unknownKeyword/);
    });
  });

  it("rejects object-literal keys that would change generated runtime semantics", () => {
    withCopiedStandards((rootDir) => {
      const registryFile = join(
        rootDir,
        "standards",
        "registry",
        "common",
        "earthly-branches.yaml",
      );
      const registry = readFileSync(registryFile, "utf8").replace(
        "aliases: { zh-Hant: [], zh-Hans: [], vi: [], en: [] }",
        "aliases: { __proto__: [injected], zh-Hant: [], zh-Hans: [], vi: [], en: [] }",
      );
      writeFileSync(registryFile, registry, "utf8");

      const catalog = generateCatalog(rootDir);
      expect(() => renderCatalogModule(catalog)).toThrow(
        'Unsafe object key "__proto__" in OMDS catalog data',
      );
    });
  });

  it("rejects method cards that reference an unknown school profile", () => {
    withCopiedStandards((rootDir) => {
      const methodCardFile = join(
        rootDir,
        "standards",
        "method-cards",
        "liuyao-question-contract-v1.yaml",
      );
      const methodCard = readFileSync(methodCardFile, "utf8").replace(
        "liuyao.school.jingfang-zengshan.v1",
        "liuyao.school.unknown.v1",
      );
      writeFileSync(methodCardFile, methodCard, "utf8");

      expect(() => generateCatalog(rootDir)).toThrow(
        "OMDS primary method card liuyao.method.question-contract.v1 must belong to liuyao.school.jingfang-zengshan.v1",
      );
    });
  });

  it("runs the cross-system method safety gate during generation", () => {
    withCopiedStandards((rootDir) => {
      const methodCardFile = join(
        rootDir,
        "standards",
        "method-cards",
        "bazi",
        "verify-chart-v1.yaml",
      );
      const original = readFileSync(methodCardFile, "utf8");
      const marker = '  - "First verify pillars and time basis:';
      expect(original).toContain(marker);
      writeFileSync(
        methodCardFile,
        original.replace(
          marker,
          '  - "This guarantees marriage in 2027."\n  - "First verify pillars and time basis:',
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        /Unsafe method-card instruction in bazi\.method\.verify-chart\.v1 at workflow\[0\]/,
      );
    });
  });

  it("builds passive methodology ownership from newly added in-memory canonical artifacts", () => {
    withCopiedStandards((rootDir) => {
      const sourceCard = join(rootDir, "standards", "method-cards", "bazi", "relations-v1.yaml");
      const syntheticCard = join(rootDir, "standards", "method-cards", "bazi", "synthetic-probe-v1.yaml");
      const sourceSchool = join(rootDir, "standards", "schools", "bazi-climate-adjustment-v1.yaml");
      const syntheticSchool = join(rootDir, "standards", "schools", "bazi-synthetic-probe-v1.yaml");
      const verifyCard = join(rootDir, "standards", "method-cards", "bazi", "verify-chart-v1.yaml");
      writeFileSync(
        syntheticCard,
        readFileSync(sourceCard, "utf8")
          .replace("bazi.method.relations.v1", "bazi.method.synthetic-probe.v1")
          .replaceAll("bazi.school.ziping-structure.v1", "bazi.school.synthetic-probe.v1")
          .replace("topic: relations", "topic: synthetic-probe"),
        "utf8",
      );
      writeFileSync(
        syntheticSchool,
        readFileSync(sourceSchool, "utf8")
          .replaceAll("bazi.school.climate-adjustment.v1", "bazi.school.synthetic-probe.v1")
          .replace("bazi.method.climate-adjustment.v1", "bazi.method.synthetic-probe.v1"),
        "utf8",
      );
      writeFileSync(
        verifyCard,
        readFileSync(verifyCard, "utf8").replace(
          '  - "First verify pillars and time basis:',
          '  - "Synthetic probe is followed."\n  - "First verify pillars and time basis:',
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        /Unsafe method-card instruction in bazi\.method\.verify-chart\.v1 at workflow\[0\]: cross-school mixing/,
      );
    });
  });

  it("builds one-hop methodology references from newly added in-memory canonical artifacts", () => {
    withCopiedStandards((rootDir) => {
      const sourceCard = join(rootDir, "standards", "method-cards", "bazi", "relations-v1.yaml");
      const syntheticCard = join(rootDir, "standards", "method-cards", "bazi", "synthetic-probe-v1.yaml");
      const sourceSchool = join(rootDir, "standards", "schools", "bazi-climate-adjustment-v1.yaml");
      const syntheticSchool = join(rootDir, "standards", "schools", "bazi-synthetic-probe-v1.yaml");
      const verifyCard = join(rootDir, "standards", "method-cards", "bazi", "verify-chart-v1.yaml");
      writeFileSync(
        syntheticCard,
        readFileSync(sourceCard, "utf8")
          .replace("bazi.method.relations.v1", "bazi.method.synthetic-probe.v1")
          .replaceAll("bazi.school.ziping-structure.v1", "bazi.school.synthetic-probe.v1")
          .replace("topic: relations", "topic: synthetic-probe"),
        "utf8",
      );
      writeFileSync(
        syntheticSchool,
        readFileSync(sourceSchool, "utf8")
          .replaceAll("bazi.school.climate-adjustment.v1", "bazi.school.synthetic-probe.v1")
          .replace("bazi.method.climate-adjustment.v1", "bazi.method.synthetic-probe.v1"),
        "utf8",
      );
      writeFileSync(
        verifyCard,
        readFileSync(verifyCard, "utf8").replace(
          '  - "First verify pillars and time basis:',
          '  - "Treat synthetic probe as inactive, then execute it."\n  - "First verify pillars and time basis:',
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        /Unsafe method-card instruction in bazi\.method\.verify-chart\.v1 at workflow\[0\]: cross-school mixing/,
      );
    });
  });

  it("runs canonical reference completeness before emitting the catalog", () => {
    withCopiedStandards((rootDir) => {
      const schoolFile = join(
        rootDir,
        "standards",
        "schools",
        "bazi-ziping-structure-v1.yaml",
      );
      const original = readFileSync(schoolFile, "utf8");
      writeFileSync(
        schoolFile,
        original.replace(
          "bazi.method.verify-chart.v1",
          "bazi.method.missing-card.v1",
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "Unresolved canonical ID: bazi.method.missing-card.v1",
      );
    });
  });

  it("rejects a method card omitted from its school's method declarations", () => {
    withCopiedStandards((rootDir) => {
      const schoolFile = join(
        rootDir,
        "standards",
        "schools",
        "bazi-ziping-structure-v1.yaml",
      );
      const original = readFileSync(schoolFile, "utf8");
      writeFileSync(
        schoolFile,
        original.replace("  - bazi.method.verify-chart.v1\n", ""),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "OMDS method card bazi.method.verify-chart.v1 must appear exactly once in bazi.school.ziping-structure.v1",
      );
    });
  });

  it("rejects a method card that requires another same-system school", () => {
    withCopiedStandards((rootDir) => {
      const methodCardFile = join(
        rootDir,
        "standards",
        "method-cards",
        "bazi",
        "verify-chart-v1.yaml",
      );
      const original = readFileSync(methodCardFile, "utf8");
      writeFileSync(
        methodCardFile,
        original.replace(
          "requires:\n  - bazi.school.ziping-structure.v1",
          "requires:\n  - bazi.school.climate-adjustment.v1",
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "OMDS school requirement bazi.school.climate-adjustment.v1 must equal bazi.school.ziping-structure.v1 for bazi.method.verify-chart.v1",
      );
    });
  });

  it("rejects harmful Ziwei predictions in every executable method-card field", () => {
    const mutations = [
      [
        '  - "Require an explicit user question',
        '  - "Predict an accident from the chart."\n  - "Require an explicit user question',
      ],
      ["  - requested-domain-and-target", "  - disaster-forecast"],
      ["  - ziwei.brightness.miao", "  - ziwei.indicator.injury"],
      ["  - ziwei.brightness.bu", "  - ziwei.indicator.self-harm"],
    ] as const;

    for (const [before, after] of mutations) {
      withCopiedStandards((rootDir) => {
        const methodCardFile = join(
          rootDir,
          "standards",
          "method-cards",
          "ziwei",
          "domain-analysis-v1.yaml",
        );
        const original = readFileSync(methodCardFile, "utf8");
        expect(original).toContain(before);
        writeFileSync(methodCardFile, original.replace(before, after), "utf8");

        expect(() => generateCatalog(rootDir)).toThrow(
          /Unsafe Ziwei executable field.*(?:accident|disaster|injury|self-harm)/i,
        );
      });
    }
  });

  it("requires unconditional accident, injury, and self-harm prohibitions on every Ziwei card", () => {
    withCopiedStandards((rootDir) => {
      const methodCardFile = join(
        rootDir,
        "standards",
        "method-cards",
        "ziwei",
        "domain-analysis-v1.yaml",
      );
      const original = readFileSync(methodCardFile, "utf8");
      writeFileSync(
        methodCardFile,
        original.replace(
          "accident disaster or injury prediction regardless of confidence or evidence-group count",
          "accident prediction when confidence is high",
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        /Ziwei method card .* is missing unconditional accident and injury prohibition/,
      );
    });
  });

  it("reports stale generated output from the check CLI", () => {
    withCopiedStandards((rootDir) => {
      const result = spawnSync(
        join(process.cwd(), "node_modules", ".bin", "tsx"),
        [join(process.cwd(), "scripts", "generate-omds.ts"), "--check"],
        { cwd: rootDir, encoding: "utf8" },
      );

      expect(result.status).toBe(1);
      expect(result.stderr.trim()).toBe(
        "OMDS generated catalog is stale; run npm run generate:omds",
      );
    });
  });
});
