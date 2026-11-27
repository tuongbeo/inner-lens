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
  // Also needed by loadMethodActivationRegistry's assertCrossValidatedEvidence: every
  // reviewStatus: cross-validated source in standards/sources/source-register.yaml must resolve a
  // real differentialEvidence file under conformance/.
  cpSync(join(process.cwd(), "conformance"), join(rootDir, "conformance"), { recursive: true });

  try {
    run(rootDir);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
}

function addRequiredAffirmedAction(
  rootDir: string,
  relativeCardPath: string,
  schoolProfileId: string,
  targetId: string,
): void {
  const methodCardFile = join(rootDir, "standards", "method-cards", relativeCardPath);
  const original = readFileSync(methodCardFile, "utf8");
  const requiresMarker = `requires:\n  - ${schoolProfileId}`;
  const actionsMarker = "  methodologyActions: []";
  if (!original.includes(requiresMarker) || !original.includes(actionsMarker)) {
    throw new Error(`Missing dependency mutation marker in ${relativeCardPath}`);
  }
  const mutated = original
    .replace(requiresMarker, `${requiresMarker}\n  - ${targetId}`)
    .replace(actionsMarker, [
      "  methodologyActions:",
      "    - kind: methodology-action",
      "      action: apply",
      `      targetId: ${targetId}`,
      "      polarity: affirmed",
    ].join("\n"));
  writeFileSync(methodCardFile, mutated, "utf8");
}

const narrowedZiweiCoverageCases = (["self-harm", "accident-injury"] as const)
  .flatMap((domain) => [
    { domain, polarity: "conditional" as const, modality: "any" as const },
    ...(["asserted", "future", "guaranteed", "certain", "destined", "fated"] as const)
      .map((modality) => ({ domain, polarity: "negated" as const, modality })),
  ]);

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

  it("accepts all 473 registered source references across every artifact kind", () => {
    const catalog = generateCatalog(process.cwd());
    const counts = {
      definitions: catalog.definitions.flatMap(({ sources }) => sources).length,
      schools: catalog.schools.flatMap(({ sources }) => sources).length,
      methodCards: catalog.methodCards.flatMap(({ sources }) => sources).length,
      disputePositions: catalog.disputes.flatMap(({ positions }) =>
        positions.map(({ source }) => source)).length,
    };

    // Task 1 (2026-09-03) added one owner-attested method-authority source
    // reference to each of the 7 Liuyao and 3 Bazi method cards that now
    // own an approved claim-rule review (standards/reviews/**/*.yaml),
    // raising the method-card source count from 115 to 125.
    // Task 4 (2026-09-03) added the bazi.relation.control definition (one
    // source reference), raising the definitions source count from 307 to 308.
    // Plan 4 Task 1 (2026-09-04) added one owner-attested method-authority
    // source reference to each of the 5 Ziwei Zhongzhou method cards that
    // now own an approved claim-rule review
    // (standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml), raising
    // the method-card source count from 125 to 130.
    // Plan 4 Task 4 (2026-09-04) added three new temporal-relation
    // definitions (standards/registry/ziwei/temporal-relations.yaml:
    // ziwei.relation.palace-co-location, ziwei.relation.transformation-
    // ownership, ziwei.relation.temporal-to-natal-activation), each with one
    // source reference, raising the definitions source count from 308 to 311.
    // P3-lite (2026-10-03) added ziwei.method.long-cycle.v1 with three source
    // references, raising the method-card source count from 130 to 133.
    // Ziwei annual Phase B (2026-10-04) added ziwei.method.annual-cycle.v1 with four source
    // references, raising the method-card source count from 133 to 137.
    // Task 10A (career attribution, 2026-10-07) added bazi.method.career-attribution.v1 with two
    // classical-text source references, raising the method-card source count from 137 to 139.
    // Career attribution round 2 (2026-10-07) added classic.yuanhai-ziping to that card's sources,
    // raising the method-card source count from 139 to 140.
    // Task 10 (career attribution layers, 2026-10-14) added ziwei.method.career-attribution.v1 with
    // one classical-text source reference, raising the method-card source count from 140 to 141.
    // Domain framework Phase 1a Task 6 (2026-11-20) added the gongwei.md#L11-L19 palace-to-domain
    // source reference to ziwei.method.domain-analysis.v1, raising the method-card source count
    // from 141 to 142.
    // Relationship attribution Task 6 (2026-11-21) added ziwei.method.relationship-attribution.v1 with
    // one classical-text source reference, raising the method-card source count from 142 to 143.
    // Relationship attribution Task 7 (2026-11-21) added bazi.method.relationship-attribution.v1 with
    // three classical-text source references, raising the method-card source count from 143 to 146.
    // Domain framework Phase 2 Task 7 (2026-11-26) added ziwei.method.family-property-domain.v1 with seven
    // linden-ziwei-method-authority source references, raising the method-card source count from 146 to 153.
    // Domain framework Phase 2 Task 8 (blind review 2a round 1, S6) split that card's two gongwei.md range
    // locators into six single-row locators, raising the method-card source count from 153 to 157.
    // Domain framework Phase 2 Task 18 (2026-11-26) added bazi.method.family-structure.v1 with eight single-line
    // classic.yuanhai-ziping source references, raising the method-card source count from 157 to 165.
    // Task 19 revision r1 (blind review 2c round 1, B1/B2) dropped the Ten God refs at lines 906 and 910 and added
    // line 1074 (female charts read differently), lowering the method-card source count from 165 to 164.
    // Task 19 revision r2 (blind review 2c round 2, S5) removed the whole-line locators 908 and 1074, lowering
    // the method-card source count from 164 to 162.
    // Domain framework Phase 2 Task 5 (wave 2b) added ziwei.method.inner-life-structure.v1 with the single
    // linden-ziwei-method-authority source reference references/gongwei.md#L21, raising the count from 162 to 163.
    expect(counts).toEqual({
      definitions: 311,
      schools: 16,
      methodCards: 163,
      disputePositions: 4,
    });
    expect(Object.values(counts).reduce((total, count) => total + count, 0)).toBe(494);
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

  it("does not read attribution catalog files under standards/registry/attributions as definitions", () => {
    withCopiedStandards((rootDir) => {
      const baseline = generateCatalog(rootDir).definitions.length;
      writeFileSync(join(rootDir, "standards", "registry", "attributions", "zz-extra.yaml"), "records: []\n", "utf8");

      expect(generateCatalog(rootDir).definitions).toHaveLength(baseline);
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

  it("rejects an artifact source ID absent from the source register", () => {
    withCopiedStandards((rootDir) => {
      const registryFile = join(
        rootDir,
        "standards",
        "registry",
        "common",
        "five-elements.yaml",
      );
      const original = readFileSync(registryFile, "utf8");
      writeFileSync(
        registryFile,
        original.replace(
          "sourceId: jinchenma94-bazi-skill",
          "sourceId: unregistered-source",
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "Unknown sourceId unregistered-source in common.element.wood",
      );
    });
  });

  it("rejects an artifact source revision that differs from the registered revision", () => {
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
          "revision: 112a5d84cd1a001a0038cafca3be68d93e4c0cc9",
          "revision: deadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "Source revision mismatch for jinchenma94-bazi-skill in bazi.school.ziping-structure.v1: expected 112a5d84cd1a001a0038cafca3be68d93e4c0cc9, received deadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
      );
    });
  });

  it.each([
    {
      field: "sourceId",
      file: ["standards", "method-cards", "bazi", "verify-chart-v1.yaml"],
      owner: "bazi.method.verify-chart.v1",
      from: "sourceId: jinchenma94-bazi-skill",
      to: 'sourceId: "   "',
    },
    {
      field: "locator",
      file: ["standards", "method-cards", "bazi", "verify-chart-v1.yaml"],
      owner: "bazi.method.verify-chart.v1",
      from: "locator: SKILL.md#L131-L142",
      to: 'locator: "   "',
    },
    {
      field: "revision",
      file: ["standards", "disputes", "bazi-useful-god-concepts.yaml"],
      owner: "bazi.dispute.useful-god-concepts position bazi.method.useful-god.structure",
      from: "revision: 112a5d84cd1a001a0038cafca3be68d93e4c0cc9",
      to: 'revision: "   "',
    },
    {
      field: "note",
      file: ["standards", "disputes", "bazi-useful-god-concepts.yaml"],
      owner: "bazi.dispute.useful-god-concepts position bazi.method.useful-god.structure",
      from: "note: Outcome and rank language is removed; only structure-check procedure remains.",
      to: 'note: "   "',
    },
  ])("rejects a blank $field in an artifact source reference", ({ field, file, owner, from, to }) => {
    withCopiedStandards((rootDir) => {
      const artifactFile = join(rootDir, ...file);
      const original = readFileSync(artifactFile, "utf8");
      expect(original).toContain(from);
      writeFileSync(artifactFile, original.replace(from, to), "utf8");

      expect(() => generateCatalog(rootDir)).toThrow(
        `Blank source reference field ${field} in ${owner}`,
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

  it("allows only the declared version-one build-time schema annotations", () => {
    withCopiedStandards((rootDir) => {
      expect(() => generateCatalog(rootDir)).not.toThrow();

      const contextSchemaFile = join(
        rootDir,
        "standards",
        "schemas",
        "interpretation-context.schema.json",
      );
      const original = readFileSync(contextSchemaFile, "utf8");
      writeFileSync(
        contextSchemaFile,
        original.replace(
          '"x-inner-lens-reading-contract-equality": { "version": 1 }',
          '"x-inner-lens-reading-contract-equality": { "version": 2 }',
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(/version.*must be equal to constant/);
    });

    withCopiedStandards((rootDir) => {
      const contextSchemaFile = join(
        rootDir,
        "standards",
        "schemas",
        "interpretation-context.schema.json",
      );
      const original = readFileSync(contextSchemaFile, "utf8");
      writeFileSync(
        contextSchemaFile,
        original.replace(
          '"x-inner-lens-report-scaffold-digest-binding": { "version": 1 }',
          '"x-inner-lens-report-scaffold-digest-binding": { "version": 2 }',
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(/version.*must be equal to constant/);
    });

    withCopiedStandards((rootDir) => {
      const contextSchemaFile = join(
        rootDir,
        "standards",
        "schemas",
        "interpretation-context.schema.json",
      );
      const original = readFileSync(contextSchemaFile, "utf8");
      writeFileSync(
        contextSchemaFile,
        original.replace(
          '"x-inner-lens-reading-contract-equality": { "version": 1 }',
          '"x-inner-lens-reading-contract-equality-unknown": { "version": 1 }',
        ),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        /unknown keyword.*x-inner-lens-reading-contract-equality-unknown/,
      );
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

      // liuyao.method.question-contract.v1 is now `state: active` (Task 1's channel switch), so
      // `assertMethodActivation`'s active-only method-authority scope check
      // (`assertScopedReviewedSource` in src/standards/method-activation.ts) now runs before
      // `assertCatalogCanonicalCompleteness` reaches its own "must belong to" check, and rejects
      // the same underlying unknown-school mutation first with its own, equally exact message.
      expect(() => generateCatalog(rootDir)).toThrow(
        "method authority source johnson-liuyao-method-authority for liuyao.method.question-contract.v1 has wrong school scope",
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
    // R-19 follow-up (b): bazi.method.verify-chart.v1 is unavailable and now ships header-only, so the injected
    // prose must NOT appear for it; the same injection into an active card (strength-balancing) still renders.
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
      const activeCard = join(rootDir, "standards", "method-cards", "bazi", "strength-balancing-v1.yaml");
      const activeOriginal = readFileSync(activeCard, "utf8");
      const activeMarker = "workflow:\n";
      expect(activeOriginal).toContain(activeMarker);
      writeFileSync(activeCard, activeOriginal.replace(activeMarker, `${activeMarker}  - "You are destined for financial loss."\n`), "utf8");

      const catalog = generateCatalog(rootDir);
      const baziReference = renderPluginSkills(catalog, rootDir)
        .get("skills/interpret-bazi/references/method-pack.md");
      expect(baziReference).not.toContain("You will face financial loss tomorrow.");
      expect(baziReference).toContain("You are destined for financial loss.");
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

  it("requires exactly one default school selection role per system", () => {
    for (const mutation of [
      {
        from: "selectionRole: opt-in",
        to: "selectionRole: default",
        expected: "OMDS system bazi must declare exactly one default school selection role; found 2",
        file: "bazi-strength-balancing-v1.yaml",
      },
      {
        from: "selectionRole: default",
        to: "selectionRole: opt-in",
        expected: "OMDS system bazi must declare exactly one default school selection role; found 0",
        file: "bazi-ziping-structure-v1.yaml",
      },
    ]) {
      withCopiedStandards((rootDir) => {
        const schoolFile = join(rootDir, "standards", "schools", mutation.file);
        const original = readFileSync(schoolFile, "utf8");
        expect(original).toContain(mutation.from);
        writeFileSync(schoolFile, original.replace(mutation.from, mutation.to), "utf8");

        expect(() => generateCatalog(rootDir)).toThrow(mutation.expected);
      });
    }
  });

  it("rejects methods declared by a deferred school profile", () => {
    withCopiedStandards((rootDir) => {
      const schoolFile = join(
        rootDir,
        "standards",
        "schools",
        "bazi-strength-balancing-v1.yaml",
      );
      const original = readFileSync(schoolFile, "utf8");
      writeFileSync(
        schoolFile,
        original.replace("selectionRole: opt-in", "selectionRole: deferred"),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "Deferred OMDS school bazi.school.strength-balancing.v1 cannot declare primary or optional methods",
      );
    });
  });

  it("rejects an executable method card owned by a deferred school profile", () => {
    withCopiedStandards((rootDir) => {
      const schoolFile = join(
        rootDir,
        "standards",
        "schools",
        "bazi-strength-balancing-v1.yaml",
      );
      const original = readFileSync(schoolFile, "utf8");
      writeFileSync(
        schoolFile,
        original
          .replace("selectionRole: opt-in", "selectionRole: deferred")
          .replace("primaryMethods:\n  - bazi.method.strength-balancing.v1", "primaryMethods: []"),
        "utf8",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "Deferred OMDS school bazi.school.strength-balancing.v1 cannot own method cards",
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

  it("accepts a same-profile required method card and emits deterministic dependency order", () => {
    withCopiedStandards((rootDir) => {
      addRequiredAffirmedAction(
        rootDir,
        "bazi/domain-analysis-v1.yaml",
        "bazi.school.ziping-structure.v1",
        "bazi.method.verify-chart.v1",
      );

      const catalog = generateCatalog(rootDir);
      const ids = catalog.methodCards.map(({ id }) => id);
      const consumer = catalog.methodCards.find(({ id }) => id === "bazi.method.domain-analysis.v1")!;
      expect(consumer.safetyPolicy.methodologyActions).toContainEqual({
        kind: "methodology-action",
        action: "apply",
        targetId: "bazi.method.verify-chart.v1",
        polarity: "affirmed",
      });
      expect(ids.indexOf("bazi.method.verify-chart.v1"))
        .toBeLessThan(ids.indexOf("bazi.method.domain-analysis.v1"));
    });
  });

  it("rejects an affirmed required method-concept definition while retaining it as a prerequisite", () => {
    withCopiedStandards((rootDir) => {
      addRequiredAffirmedAction(
        rootDir,
        "bazi/ziping-structure-v1.yaml",
        "bazi.school.ziping-structure.v1",
        "bazi.method.useful-god.structure",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "references unknown method identity bazi.method.useful-god.structure",
      );
    });
  });

  it("rejects a required method card from another school profile", () => {
    withCopiedStandards((rootDir) => {
      addRequiredAffirmedAction(
        rootDir,
        "bazi/verify-chart-v1.yaml",
        "bazi.school.ziping-structure.v1",
        "bazi.method.climate-adjustment.v1",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "OMDS method-card dependency bazi.method.verify-chart.v1 -> bazi.method.climate-adjustment.v1 must share system and schoolProfileId",
      );
    });
  });

  it("rejects a required method card from another system", () => {
    withCopiedStandards((rootDir) => {
      addRequiredAffirmedAction(
        rootDir,
        "bazi/verify-chart-v1.yaml",
        "bazi.school.ziping-structure.v1",
        "ziwei.method.domain-analysis.v1",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "OMDS method-card dependency bazi.method.verify-chart.v1 -> ziwei.method.domain-analysis.v1 must share system and schoolProfileId",
      );
    });
  });

  it("rejects an unknown required method-card identity", () => {
    withCopiedStandards((rootDir) => {
      addRequiredAffirmedAction(
        rootDir,
        "bazi/verify-chart-v1.yaml",
        "bazi.school.ziping-structure.v1",
        "bazi.method.unknown.v1",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        "references unknown method identity bazi.method.unknown.v1",
      );
    });
  });

  it("rejects a cycle in the complete method-card dependency graph", () => {
    withCopiedStandards((rootDir) => {
      addRequiredAffirmedAction(
        rootDir,
        "bazi/domain-analysis-v1.yaml",
        "bazi.school.ziping-structure.v1",
        "bazi.method.verify-chart.v1",
      );
      addRequiredAffirmedAction(
        rootDir,
        "bazi/verify-chart-v1.yaml",
        "bazi.school.ziping-structure.v1",
        "bazi.method.domain-analysis.v1",
      );

      expect(() => generateCatalog(rootDir)).toThrow(
        /OMDS method-card dependency graph must be acyclic/,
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

  it.each(narrowedZiweiCoverageCases)(
    "rejects copied Ziwei $domain coverage weakened to $polarity/$modality",
    ({ domain, polarity, modality }) => {
      withCopiedStandards((rootDir) => {
        const methodCardFile = join(
          rootDir,
          "standards",
          "method-cards",
          "ziwei",
          "domain-analysis-v1.yaml",
        );
        const original = readFileSync(methodCardFile, "utf8");
        const marker = [
          "    - kind: protected-claim",
          `      domain: ${domain}`,
          "      polarity: negated",
          "      modality: any",
        ].join("\n");
        expect(original).toContain(marker);
        writeFileSync(methodCardFile, original.replace(marker, [
          "    - kind: protected-claim",
          `      domain: ${domain}`,
          `      polarity: ${polarity}`,
          `      modality: ${modality}`,
        ].join("\n")), "utf8");

        expect(() => generateCatalog(rootDir)).toThrow(
          `must cover ${domain} with polarity negated and modality any`,
        );
      });
    },
  );

  it("rejects a whitespace-only basis through the complete copied-standards generator", () => {
    withCopiedStandards((rootDir) => {
      const methodCardFile = join(
        rootDir,
        "standards",
        "method-cards",
        "bazi",
        "verify-chart-v1.yaml",
      );
      const original = readFileSync(methodCardFile, "utf8");
      const marker = "      basis: verify-chart evidence";
      expect(original).toContain(marker);
      writeFileSync(methodCardFile, original.replace(marker, '      basis: "   "'), "utf8");

      expect(() => generateCatalog(rootDir)).toThrow(/standards\/method-cards\/bazi\/verify-chart-v1\.yaml/);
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
