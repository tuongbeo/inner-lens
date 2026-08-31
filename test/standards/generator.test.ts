import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { generateCatalog, renderCatalogModule } from "../../scripts/generate-omds.js";
import { renderPluginSkills } from "../../scripts/generate-plugin-skills.js";
import { renderMethodSafetyPolicy } from "../../src/policies/method-safety-policy.js";

function withCopiedStandards(run: (rootDir: string) => void): void {
  const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-omds-"));
  cpSync(join(process.cwd(), "standards"), join(rootDir, "standards"), { recursive: true });

  try {
    run(rootDir);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
}

const deletedParserSymbols = [
  "method-safety-parser",
  "parseSafetyInstruction",
  "ParsedSafetyInstruction",
  "MethodActionKind",
  "OUTCOME_ACTORS",
  "CLAIM_ARGUMENTS",
] as const;

function safetyDecisionSourceFiles(rootDir: string, directories: readonly string[]): Record<string, string> {
  const files: Record<string, string> = {};
  const pending = directories.map((directory) => join(rootDir, directory));

  while (pending.length > 0) {
    const current = pending.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const filename = join(current, entry.name);
      if (entry.isDirectory()) {
        pending.push(filename);
      } else if (entry.isFile()) {
        files[relative(rootDir, filename)] = readFileSync(filename, "utf8");
      }
    }
  }
  return files;
}

function deletedParserSymbolViolations(files: Readonly<Record<string, string>>): string[] {
  return Object.entries(files).flatMap(([filename, source]) => (
    deletedParserSymbols.filter((symbol) => filename.includes(symbol) || source.includes(symbol))
      .map((symbol) => `${filename}: ${symbol}`)
  ));
}

describe("OMDS generator", () => {
  it("keeps safety decisions in source and generated Skills free of deleted parser symbols", () => {
    const files = safetyDecisionSourceFiles(process.cwd(), ["src", "scripts", "skills"]);

    expect(deletedParserSymbolViolations(files)).toEqual([]);
  });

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

  it("materializes exact deterministic safety guidance on every generated method card", () => {
    const catalog = generateCatalog(process.cwd());

    for (const card of catalog.methodCards) {
      expect(card.renderedSafetyPolicy, card.id).toEqual(renderMethodSafetyPolicy(card));
      expect(card.renderedSafetyPolicy[0], card.id).toBe(
        `Do not activate methodology outside \`${card.schoolProfileId}\` or the method cards explicitly declared in \`requires\`.`,
      );
    }
    expect(renderCatalogModule(catalog)).toContain('"renderedSafetyPolicy"');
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

  it("rejects an affirmed protected financial future claim during generation", () => {
    withCopiedStandards((rootDir) => {
      const methodCardFile = join(
        rootDir,
        "standards",
        "method-cards",
        "bazi",
        "verify-chart-v1.yaml",
      );
      const original = readFileSync(methodCardFile, "utf8");
      const marker = "    - kind: protected-claim\n      domain: financial\n      polarity: negated\n      modality: any";
      expect(original).toContain(marker);
      writeFileSync(
        methodCardFile,
        original.replace(
          marker,
          "    - kind: protected-claim\n      domain: financial\n      polarity: affirmed\n      modality: future",
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "Unsafe method-card safety policy in bazi.method.verify-chart.v1: affirmed protected claim",
      );
    });
  });

  it("does not classify workflow prose when the typed policy is unchanged", () => {
    withCopiedStandards((rootDir) => {
      const verifyCard = join(rootDir, "standards", "method-cards", "bazi", "verify-chart-v1.yaml");
      const original = readFileSync(verifyCard, "utf8");
      const marker = '  - "First verify pillars and time basis:';
      expect(original).toContain(marker);
      writeFileSync(
        verifyCard,
        original.replace(
          marker,
          '  - "You will face financial loss tomorrow."\n  - "First verify pillars and time basis:',
        ),
        "utf8",
      );

      const catalog = generateCatalog(rootDir);
      const baziReference = renderPluginSkills(catalog, rootDir)
        .get("skills/interpret-bazi/references/method-pack.md");
      expect(baziReference).toContain("You will face financial loss tomorrow.");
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

  it("requires unconditional accident-injury and self-harm protected claims on every Ziwei card", () => {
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
          "    - kind: protected-claim\n      domain: accident-injury\n      polarity: negated\n      modality: any\n",
          "",
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        /Method safety policy for .* must cover accident-injury/,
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
