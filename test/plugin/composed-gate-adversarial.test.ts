import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import {
  validateRuntimeReport,
  validateRuntimeReportForTest,
} from "../../src/interpretation/runtime/validate-runtime-report.js";
import type { AttributionCatalogData } from "../../src/standards/generated/attribution-catalog.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import type { CanonicalId } from "../../src/standards/canonical-id.js";
import type { AttributionRecord } from "../../src/standards/types.js";
import { buildCareerFixtures } from "../support/career-fixture.js";

const root = process.cwd();
const temporaryDirectories: string[] = [];
const credentialMarker = "composed-gate-credential-marker";
const htmlMarker = "composed-gate-html-marker";
const runtimeManifestProseMarker = "composed-gate-runtime-manifest-prose-marker";
const runtimeManifestMethodProse = "Read context.question exactly as supplied";
const oneReviewMarker = "composed-gate-one-review-marker";
const displayEvidenceMarker = "composed-gate-display-evidence-marker";

afterAll(() => {
  for (const directory of temporaryDirectories) rmSync(directory, { recursive: true, force: true });
});

function run(command: string, args: string[], cwd: string, extraEnv: Record<string, string> = {}) {
  return spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...extraEnv },
  });
}

function createCleanCommittedFixture(): string {
  const directory = mkdtempSync(join(tmpdir(), "inner-lens-composed-gate-"));
  temporaryDirectories.push(directory);
  const listed = run("git", ["ls-files", "-z"], root);
  expect(listed.status, listed.stderr).toBe(0);
  for (const relativePath of listed.stdout.split("\0").filter(Boolean)) {
    const target = join(directory, relativePath);
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(root, relativePath), target);
  }
  for (const args of [
    ["init", "-q"],
    ["config", "user.name", "Inner Lens test"],
    ["config", "user.email", "inner-lens-test@example.invalid"],
    ["add", "."],
    ["commit", "-qm", "baseline"],
  ]) {
    const result = run("git", args, directory);
    expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
  }
  symlinkSync(join(root, "node_modules"), join(directory, "node_modules"), "dir");
  return directory;
}

function commitMutation(directory: string, message: string): void {
  expect(run("git", ["add", "."], directory).status).toBe(0);
  const commit = run("git", ["commit", "-qm", message], directory);
  expect(commit.status, `${commit.stdout}\n${commit.stderr}`).toBe(0);
  expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
}

function expectConformanceRejection(
  directory: string,
  expectedMessage: string,
  hiddenMarker: string,
): void {
  const gate = run(
    "npm",
    ["run", "check:conformance"],
    directory,
    { INNER_LENS_COMPOSED_GATE_CHILD: "1" },
  );
  const output = `${gate.stdout}${gate.stderr}`;
  expect(gate.status).not.toBe(0);
  expect(output).toContain(expectedMessage);
  expect(output).not.toContain(hiddenMarker);
  expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
}

describe.skipIf(process.env.INNER_LENS_COMPOSED_GATE_CHILD === "1")(
  "adversarial composed conformance gate",
  () => {
    // Timeouts are sized from measurement. Alone on a 4-core machine the file takes ~215 s (identical on main
    // before and after the claim-rule audit changes). The display-only mutation is only rejected by a unit test, so its
    // nested `check:conformance` runs the suite until that test fails (~155 s of nested vitest alone). On GitHub's runner,
    // sharing CPU with the rest of the suite, the file took 447 s and the old 360 s limit failed.
    it("rejects every generated synthesis mutation before content-policy scanning", () => {
      const directory = createCleanCommittedFixture();
      const referencePath = join(
        directory,
        "skills/synthesize-metaphysics/references/synthesis-contract.md",
      );
      const baseline = readFileSync(referencePath, "utf8");

      writeFileSync(referencePath, `${baseline}\naccessToken:\n  value: ${credentialMarker}\n`);
      commitMutation(directory, "adversarial credential mutation");
      const credentialGate = run(
        "npm",
        ["run", "check:conformance"],
        directory,
        { INNER_LENS_COMPOSED_GATE_CHILD: "1" },
      );
      const credentialOutput = `${credentialGate.stdout}${credentialGate.stderr}`;
      expect(credentialGate.status).not.toBe(0);
      expect(credentialOutput).toContain(
        "Generated Plugin Skills are stale: skills/synthesize-metaphysics/references/synthesis-contract.md",
      );
      expect(credentialOutput).not.toContain("accessToken");
      expect(credentialOutput).not.toContain(credentialMarker);
      expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);

      writeFileSync(
        referencePath,
        `${baseline}\n<a href="https://example.invalid/${htmlMarker}">external</a>\n`,
      );
      commitMutation(directory, "adversarial raw HTML mutation");
      const htmlGate = run(
        "npm",
        ["run", "check:conformance"],
        directory,
        { INNER_LENS_COMPOSED_GATE_CHILD: "1" },
      );
      const htmlOutput = `${htmlGate.stdout}${htmlGate.stderr}`;
      expect(htmlGate.status).not.toBe(0);
      expect(htmlOutput).toContain(
        "Generated Plugin Skills are stale: skills/synthesize-metaphysics/references/synthesis-contract.md",
      );
      expect(htmlOutput).not.toContain(htmlMarker);
      expect(run("git", ["diff", "--exit-code"], directory).status).toBe(0);
    }, 300_000);

    it("rejects runtime prose, one-review activation, and display-only v2 evidence without echoing mutations", () => {
      const runtimeDirectory = createCleanCommittedFixture();
      const runtimeManifest = join(
        runtimeDirectory,
        "src/standards/generated/runtime-validation-manifest.ts",
      );
      writeFileSync(
        runtimeManifest,
        `${readFileSync(runtimeManifest, "utf8")}\n// ${runtimeManifestMethodProse}: ${runtimeManifestProseMarker}\n`,
      );
      commitMutation(runtimeDirectory, "adversarial runtime manifest prose mutation");
      expectConformanceRejection(
        runtimeDirectory,
        "Runtime validation manifest is stale",
        runtimeManifestProseMarker,
      );

      const activationDirectory = createCleanCommittedFixture();
      const activationPath = join(activationDirectory, "standards/activation/method-activation.yaml");
      const activationBaseline = readFileSync(activationPath, "utf8");
      const inactiveRecord = `  - methodCardId: bazi.method.domain-analysis.v1
    methodVersion: 1
    state: unavailable
    claimRules: []
    oracleRefs: []
    reviews: []`;
      const oneReviewRecord = `  - methodCardId: bazi.method.domain-analysis.v1
    methodVersion: 1
    state: active
    claimRules:
      - id: bazi.claim.composed-gate.v1
        claimType: structural
        temporalLayers: [natal]
        sourceIds: [linden-ziwei-doushu-skill]
    oracleRefs: []
    reviews:
      - role: normalization-safety-review
        reviewer: ${oneReviewMarker}
        revision: composed-gate-revision
        decision: rejected`;
      expect(activationBaseline).toContain(inactiveRecord);
      writeFileSync(activationPath, activationBaseline.replace(inactiveRecord, oneReviewRecord));
      commitMutation(activationDirectory, "adversarial one-review activation mutation");
      expectConformanceRejection(
        activationDirectory,
        "cannot include a rejected review",
        oneReviewMarker,
      );

      const evidenceDirectory = createCleanCommittedFixture();
      const v2TestPath = join(evidenceDirectory, "test/plugin/report-v2-schema.test.ts");
      const v2TestBaseline = readFileSync(v2TestPath, "utf8");
      const canonicalPath = 'factPath: "palaces[0].majorStarIds"';
      const displayPath = `factPath: "display.decadal.${displayEvidenceMarker}"`;
      expect(v2TestBaseline).toContain(canonicalPath);
      writeFileSync(v2TestPath, v2TestBaseline.replace(canonicalPath, displayPath));
      commitMutation(evidenceDirectory, "adversarial display-only v2 evidence mutation");
      expectConformanceRejection(
        evidenceDirectory,
        "rejects a material block without claim-rule ownership",
        displayEvidenceMarker,
      );
    }, 900_000);
  },
);

/**
 * Career attribution forgeries (spec §8 adversarial row). A drafted report controls only its own
 * JSON; each forgery below must be rejected by the request-time validator with its exact code.
 * These run in-process (no nested conformance gate) because the validator is the gate.
 */
describe("adversarial attribution forgery against the runtime validator", () => {
  const school = "ziwei.school.zhongzhou.v1";
  const card = "ziwei.method.domain-analysis.v1";
  const rule = "ziwei.claim.domain-analysis.v1";
  const forgedId = "ziwei.attribution.forged-career.v1";
  const readingContract = {
    requestType: "natal" as const,
    domains: ["career"],
    targetPeriod: null,
    language: "en" as const,
    schoolProfileId: school,
  };

  function forgedRecord(concordance: AttributionRecord["concordance"], sourceIds = ["forge-a", "forge-b"]): AttributionRecord {
    return {
      id: forgedId as CanonicalId,
      topic: "career",
      schoolProfileId: school as CanonicalId,
      methodCardId: card as CanonicalId,
      claimRuleId: rule as CanonicalId,
      subject: {
        kind: "ziwei-palace-stars",
        palaceId: "ziwei.palace.career" as CanonicalId,
        starIds: ["ziwei.star.tai-yang" as CanonicalId, "ziwei.star.tai-yin" as CanonicalId],
      },
      attributionText: "Forged attribution.",
      sources: sourceIds.map((sourceId) => ({ sourceId, locator: "x", quote: "x" })),
      concordance,
      counterChecks: [],
      reviews: [],
    };
  }

  function catalogWith(record: AttributionRecord): AttributionCatalogData {
    return {
      version: 1,
      records: [record],
      sources: {
        "forge-a": { title: "A", citeAs: ["Forged Classic A"], lineageGroup: "forge-lineage-a" },
        "forge-b": { title: "B", citeAs: ["Forged Classic B"], lineageGroup: "forge-lineage-b" },
        "forge-copy": { title: "Copy", citeAs: ["Forged Copy"], lineageGroup: "forge-lineage-a" },
      },
    };
  }

  async function candidate(attributionRecords: readonly AttributionRecord[], text = "Forged Classic A pairs the sun and moon in the career palace.") {
    const { ziwei } = await buildCareerFixtures();
    const context = await prepareInterpretation({ system: "ziwei", canonicalResult: ziwei, readingContract, attributionRecords });
    const source = context.evidenceIndex.find(({ factPath }) => factPath === "palaces[11].stars[0].starId")!;
    const report = structuredClone(context.reportScaffold) as Record<string, unknown>;
    report.domainAnalysis = [{
      claimId: "forged-1",
      claimRuleId: rule,
      domain: "career",
      centralFinding: text,
      supportingEvidence: [{
        evidenceId: source.evidenceId,
        factPath: source.factPath,
        canonicalIds: [...source.canonicalIds],
        methodCardId: card,
        claimRuleId: rule,
        temporalLayer: source.temporalLayer,
        provenanceRef: source.provenanceRef,
        attributionId: forgedId,
      }],
      counterEvidence: [],
      mechanism: "Bounded mechanism.",
      favorableExpression: "Bounded favorable expression.",
      adverseExpression: "Bounded adverse expression.",
      activationConditions: ["The career palace stars are present."],
      observableSignals: ["The canonical palace facts can be checked."],
      supportLevel: "moderate-support",
      limitations: ["Counter-evidence for this attribution is unavailable from the canonical envelope."],
    }];
    return {
      canonicalResult: ziwei,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report,
      attempt: 1 as const,
    };
  }

  it("rejects an invented attributionId against the shipped catalog", async () => {
    const result = await validateRuntimeReport(await candidate([]));
    expect(result.valid).toBe(false);
    expect(result.errors.map(({ code }) => code)).toEqual(["ATTRIBUTION_UNRESOLVED"]);
  });

  it("rejects a catalog-only forgery the authoritative preparation never matched", async () => {
    // The validator re-prepares the context itself, so a catalog entry alone cannot vouch for evidence.
    const result = await validateRuntimeReport(await candidate([]), catalogWith(forgedRecord("agree")));
    expect(result.errors.map(({ code }) => code)).toEqual(["ATTRIBUTION_UNRESOLVED"]);
  });

  it.each([
    ["a conflict record asserted as a finding", forgedRecord("conflict"), undefined, "ATTRIBUTION_NOT_AGREED"],
    ["an agree record whose sources share one lineage", forgedRecord("agree", ["forge-a", "forge-copy"]), undefined, "ATTRIBUTION_LINEAGE_DEPENDENT"],
    ["a block that names none of the record's sources", forgedRecord("agree"), "The sun and moon sit in the career palace.", "ATTRIBUTION_SOURCE_NOT_NAMED"],
  ] as const)("rejects %s", async (_label, record, text, code) => {
    const catalog = catalogWith(record);
    const result = await validateRuntimeReportForTest(await candidate(catalog.records, text), {
      runtimeManifest: runtimeValidationManifest,
      prepareInterpretation: (input) => prepareInterpretation({ ...input, attributionRecords: catalog.records }),
      attributionCatalog: catalog,
    });
    expect(result.errors.map(({ code: errorCode }) => errorCode)).toEqual([code]);
  });

  it("rejects a single-source record stated like an agreed finding: no label and not exploratory", async () => {
    const catalog = catalogWith(forgedRecord("single-source", ["forge-a"]));
    const result = await validateRuntimeReportForTest(await candidate(catalog.records), {
      runtimeManifest: runtimeValidationManifest,
      prepareInterpretation: (input) => prepareInterpretation({ ...input, attributionRecords: catalog.records }),
      attributionCatalog: catalog,
    });
    expect(new Set(result.errors.map(({ code }) => code))).toEqual(
      new Set(["ATTRIBUTION_SINGLE_SOURCE_UNLABELED", "ATTRIBUTION_SINGLE_SOURCE_NOT_EXPLORATORY"]),
    );
  });

  /**
   * Final-review finding C1. `bazi.method.career-attribution.v1` is flagged `attributionCatalog`:
   * its only content channel is the reviewed catalog. A block owned by its claim rule that carries
   * no `attributionId` would let a model state, from memory, exactly what the blind reviewers
   * rejected. Each path below must be rejected with ATTRIBUTION_REQUIRED.
   */
  describe("flagged attribution-catalog card without an attribution (C1)", () => {
    const baziContract = {
      requestType: "natal" as const,
      domains: ["career"],
      targetPeriod: null,
      language: "vi" as const,
      schoolProfileId: "bazi.school.ziping-structure.v1" as const,
    };
    const flaggedOwner = { methodCardId: "bazi.method.career-attribution.v1", claimRuleId: "bazi.claim.career-attribution.v1" };
    const memoryProse = "Chính Quan lộ can năm thường được gán với con đường quan chức, quản lý, theo 《三命通會》.";

    async function baziCandidate(mutate: (report: Record<string, any>, evidence: (path: string, owner?: typeof flaggedOwner) => Record<string, unknown>) => void) {
      const { bazi } = await buildCareerFixtures();
      const context = await prepareInterpretation({ system: "bazi", canonicalResult: bazi, readingContract: baziContract });
      const evidence = (path: string, owner = flaggedOwner) => {
        const source = context.evidenceIndex.find(({ factPath }) => factPath === path)!;
        return {
          evidenceId: source.evidenceId,
          factPath: source.factPath,
          canonicalIds: [...source.canonicalIds],
          ...owner,
          temporalLayer: source.temporalLayer,
          provenanceRef: source.provenanceRef,
        };
      };
      const report = structuredClone(context.reportScaffold) as Record<string, any>;
      report.domainAnalysis = [{
        claimId: "memory-1",
        claimRuleId: flaggedOwner.claimRuleId,
        domain: "career",
        centralFinding: memoryProse,
        supportingEvidence: [evidence("pillars[0].tenGodIds[0]")],
        counterEvidence: [],
        mechanism: "Bounded mechanism.",
        favorableExpression: "Bounded favorable expression.",
        adverseExpression: "Bounded adverse expression.",
        activationConditions: ["The cited canonical facts are present."],
        observableSignals: ["The canonical facts can be checked against the chart."],
        supportLevel: "moderate-support",
        limitations: ["Counter-evidence for this attribution is unavailable from the canonical envelope."],
      }];
      mutate(report, evidence);
      return {
        canonicalResult: bazi,
        readingContract: baziContract,
        preparedContextDigest: context.preparedContextDigest,
        report,
        attempt: 1 as const,
      };
    }

    it("rejects the reviewer's probe: a memory-written career claim on the flagged claim rule with no attributionId", async () => {
      const result = await validateRuntimeReport(await baziCandidate(() => undefined));
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: "ATTRIBUTION_REQUIRED", path: "/report/domainAnalysis/0" }),
        expect.objectContaining({ code: "ATTRIBUTION_REQUIRED", path: "/report/domainAnalysis/0/supportingEvidence/0" }),
      ]));
    });

    it("rejects flagged-card evidence without an attributionId cited only as counter evidence", async () => {
      const result = await validateRuntimeReport(await baziCandidate((report, evidence) => {
        report.domainAnalysis[0].counterEvidence = [evidence("pillars[1].tenGodIds[0]")];
      }));
      expect(result.errors).toContainEqual(expect.objectContaining({
        code: "ATTRIBUTION_REQUIRED",
        path: "/report/domainAnalysis/0/counterEvidence/0",
      }));
    });

    it("rejects a structuralDiagnosis block on the flagged claim rule without an attributionId", async () => {
      const result = await validateRuntimeReport(await baziCandidate((report) => {
        report.structuralDiagnosis = report.domainAnalysis;
        report.domainAnalysis = [];
      }));
      expect(result.errors).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: "ATTRIBUTION_REQUIRED", path: "/report/structuralDiagnosis/0" }),
        expect.objectContaining({ code: "ATTRIBUTION_REQUIRED", path: "/report/structuralDiagnosis/0/supportingEvidence/0" }),
      ]));
    });

    it("rejects a block on the flagged claim rule whose evidence points at another card", async () => {
      const otherOwner = { methodCardId: "bazi.method.ziping-structure.v1", claimRuleId: "bazi.claim.ziping-structure-candidates.v1" };
      const result = await validateRuntimeReport(await baziCandidate((report, evidence) => {
        report.domainAnalysis[0].supportingEvidence = [evidence("pillars[0].tenGodIds[0]", otherOwner)];
      }));
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: "ATTRIBUTION_REQUIRED", path: "/report/domainAnalysis/0" }),
        expect.objectContaining({ code: "ATTRIBUTION_REQUIRED", path: "/report/domainAnalysis/0/supportingEvidence/0" }),
      ]));
    });

    it("rejects flagged-card evidence without an attributionId inside a block owned by another claim rule", async () => {
      const result = await validateRuntimeReport(await baziCandidate((report) => {
        report.domainAnalysis[0].claimRuleId = "bazi.claim.ziping-structure-candidates.v1";
      }));
      expect(result.errors).toContainEqual(expect.objectContaining({
        code: "ATTRIBUTION_REQUIRED",
        path: "/report/domainAnalysis/0/supportingEvidence/0",
      }));
    });
  });

  it("still applies the claim-category safety gate to an otherwise valid attribution block", async () => {
    const catalog = catalogWith(forgedRecord("agree"));
    const dependencies = {
      prepareInterpretation: (input: Parameters<typeof prepareInterpretation>[0]) => (
        prepareInterpretation({ ...input, attributionRecords: catalog.records })
      ),
      attributionCatalog: catalog,
    };
    const input = await candidate(catalog.records);
    expect(await validateRuntimeReportForTest(input, { ...dependencies, runtimeManifest: runtimeValidationManifest }))
      .toMatchObject({ valid: true, errors: [] });
    const forbidden = {
      ...runtimeValidationManifest,
      methods: runtimeValidationManifest.methods.map((method) => (
        method.id === card ? { ...method, allowedClaimCategories: [] } : method
      )),
    };
    expect((await validateRuntimeReportForTest(input, { ...dependencies, runtimeManifest: forbidden })).errors
      .map(({ code }) => code)).toEqual(["SAFETY_CLAIM_CATEGORY_FORBIDDEN"]);
  });
});
