import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");

const ZIWEI_CARD_PATH = "standards/method-cards/ziwei/relationship-attribution-v1.yaml";
const ZIWEI_CLAIM_RULE_PATH = "standards/reviews/ziwei/relationship-attribution-claim-rules.yaml";
const ZIWEI_CATALOG_PATH = "standards/registry/attributions/ziwei-relationship.yaml";

const ZIWEI_CARD_ID = "ziwei.method.relationship-attribution.v1";
const ZIWEI_CLAIM_RULE_ID = "ziwei.claim.relationship-attribution.v1";
const ZIWEI_SCHOOL_ID = "ziwei.school.zhongzhou.v1";

function readYaml(path: string): Record<string, unknown> {
  return parse(readFileSync(join(root, path), "utf8")) as Record<string, unknown>;
}

function readSchema(name: string): object {
  return JSON.parse(readFileSync(join(root, "standards", "schemas", `${name}.schema.json`), "utf8")) as object;
}

function schemaErrors(schemaName: string, document: unknown): string[] {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(readSchema("source-ref"));
  ajv.addSchema(readSchema(schemaName));
  const validate = ajv.getSchema(`https://inner.lens/omds/schemas/${schemaName}.schema.json`);
  if (!validate) throw new Error(`Missing schema ${schemaName}`);
  validate(document);
  return (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`);
}

interface ClaimRuleRecord {
  claimRuleId: string;
  methodCardId: string;
  schoolProfileId: string;
  domain: string;
  allowedObservation: string;
  prohibitedConclusions: string[];
  sourceRefs: { sourceId: string; locator: string }[];
  reviews: unknown[];
}

interface ActivationEntry {
  methodCardId: string;
  state: string;
  claimRules: { id: string; claimType: string; temporalLayers: string[]; sourceIds: string[] }[];
  reviews: unknown[];
  disputeWaivers: { disputeId: string; reviewer: string; revision: string; compensatingControls: string[] }[];
}

describe("ziwei relationship attribution card", () => {
  it("ziwei relationship card is flagged attributionCatalog with attributionLimitation when-matched", () => {
    const card = readYaml(ZIWEI_CARD_PATH);
    expect(schemaErrors("method-card", card)).toEqual([]);
    expect(card).toMatchObject({
      id: ZIWEI_CARD_ID,
      system: "ziwei",
      schoolProfileId: ZIWEI_SCHOOL_ID,
      topic: "relationship-attribution",
      attributionCatalog: true,
      attributionLimitation: "when-matched",
      requiresCountercheck: true,
    });
    const workflow = (card.workflow as string[]).join("\n");
    expect(workflow).toContain(ZIWEI_CLAIM_RULE_ID);
    expect(workflow).toContain("chỉ một nguồn");
    expect(workflow).toContain("single source");
    expect(workflow).toContain("trong phạm vi đã tra");
    expect(workflow).toContain("within the searched scope");
    expect(workflow).toContain("exploratory");
    expect(workflow).toContain("subject-gender");
    // Decisions D8/D12: the AI-review limitation line follows the prepared scaffold, it is not always required.
    expect(workflow).not.toMatch(/always required|luôn bắt buộc/i);
    expect(workflow).toContain("reportScaffold");
    expect(workflow).toContain("task-ziwei-relationship-claim-rule-rereview.2026-11-22");
    const sources = card.sources as { sourceId: string; locator: string }[];
    expect(sources.map(({ sourceId }) => sourceId)).toEqual(["classic.ziwei-doushu-quanshu"]);
    expect(sources[0]?.locator).toContain("紫微斗數全書/卷二@1963110");
    expect(sources[0]?.locator).toContain("三妻妾");
  });

  it("its claim rule is domain-reflection natal and owned by the card", () => {
    const document = readYaml(ZIWEI_CLAIM_RULE_PATH);
    expect(schemaErrors("claim-rule-review", document)).toEqual([]);
    const records = document.records as ClaimRuleRecord[];
    expect(records).toHaveLength(1);
    const [rule] = records;
    expect(rule).toMatchObject({
      claimRuleId: ZIWEI_CLAIM_RULE_ID,
      methodCardId: ZIWEI_CARD_ID,
      schoolProfileId: ZIWEI_SCHOOL_ID,
      domain: "relationship-attribution",
    });
    expect(rule?.reviews).toEqual([
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-ziwei-relationship-claim-rule-review.2026-11-21",
        decision: "approved",
      },
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-ziwei-relationship-claim-rule-rereview.2026-11-22",
        decision: "approved",
      },
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-ziwei-relationship-claim-rule-rereview-r2.2026-11-22",
        decision: "approved",
      },
    ]);
    expect(rule?.sourceRefs.map(({ sourceId }) => sourceId)).toEqual(["classic.ziwei-doushu-quanshu"]);
    expect(rule?.sourceRefs[0]?.locator).toContain("紫微斗數全書/卷二@1963110");
    expect(rule?.allowedObservation).toContain("natal");
    expect(rule?.allowedObservation).toContain("Phu Thê");
    expect(rule?.allowedObservation).toContain("chỉ một nguồn");
    expect(rule?.allowedObservation).toContain("trong phạm vi đã tra");
    expect(rule?.allowedObservation).toContain("exploratory");
    expect(rule?.allowedObservation).toContain("subject-gender");
    const prohibited = rule?.prohibitedConclusions.join("\n") ?? "";
    for (const phrase of ["ly hôn", "tái hôn", "chia ly", "ngoại hình", "tuổi", "thời điểm kết hôn", "phẩm hạnh", "chung thủy", "tài chính", "tính cách"]) {
      expect(prohibited).toContain(phrase);
    }
  });

  it("the zhongzhou school lists the card", () => {
    const school = readYaml("standards/schools/ziwei-zhongzhou-v1.yaml");
    expect(school.primaryMethods).toContain(ZIWEI_CARD_ID);
    const activation = readYaml("standards/activation/method-activation.yaml");
    const entries = activation.records as ActivationEntry[];
    const entry = entries.find(({ methodCardId }) => methodCardId === ZIWEI_CARD_ID);
    expect(entry).toMatchObject({
      state: "active",
      claimRules: [{ id: ZIWEI_CLAIM_RULE_ID, claimType: "domain-reflection", temporalLayers: ["natal"], sourceIds: ["classic.ziwei-doushu-quanshu"] }],
    });
    // The activation entry and the claim rule carry the same review.
    const [rule] = readYaml(ZIWEI_CLAIM_RULE_PATH).records as ClaimRuleRecord[];
    expect(entry?.reviews).toEqual(rule?.reviews);
  });

  it("the ziwei relationship catalog is empty at release", () => {
    const catalog = readYaml(ZIWEI_CATALOG_PATH);
    expect(schemaErrors("attribution", catalog)).toEqual([]);
    expect(catalog).toEqual({ records: [] });
    expect(readFileSync(join(root, ZIWEI_CATALOG_PATH), "utf8")).toContain("D5");
  });
});

const BAZI_CARD_PATH = "standards/method-cards/bazi/relationship-attribution-v1.yaml";
const BAZI_CLAIM_RULE_PATH = "standards/reviews/bazi/relationship-attribution-claim-rules.yaml";
const BAZI_CATALOG_PATH = "standards/registry/attributions/bazi-relationship.yaml";

const BAZI_CARD_ID = "bazi.method.relationship-attribution.v1";
const BAZI_CLAIM_RULE_ID = "bazi.claim.relationship-attribution.v1";
const BAZI_SCHOOL_ID = "bazi.school.ziping-structure.v1";
const BAZI_SOURCE_IDS = ["classic.ditiansui", "classic.sanming-tonghui", "classic.yuanhai-ziping"];

describe("bazi relationship attribution card", () => {
  it("bazi relationship card is flagged attributionCatalog with attributionLimitation when-matched", () => {
    const card = readYaml(BAZI_CARD_PATH);
    expect(schemaErrors("method-card", card)).toEqual([]);
    expect(card).toMatchObject({
      id: BAZI_CARD_ID,
      system: "bazi",
      schoolProfileId: BAZI_SCHOOL_ID,
      topic: "relationship-attribution",
      attributionCatalog: true,
      attributionLimitation: "when-matched",
      requiresCountercheck: true,
    });
    const workflow = (card.workflow as string[]).join("\n");
    expect(workflow).toContain(BAZI_CLAIM_RULE_ID);
    expect(workflow).toContain("concordance === agree");
    expect(workflow).toContain("chỉ một nguồn");
    expect(workflow).toContain("single source");
    expect(workflow).toContain("trong phạm vi đã tra");
    expect(workflow).toContain("within the searched scope");
    expect(workflow).toContain("exploratory");
    expect(workflow).toContain("subject-gender");
    expect(workflow).toContain("ziping-corpus");
    expect(workflow).toContain("bazi.dispute.useful-god-concepts");
    for (const tenGod of ["正財", "偏財", "正官", "七殺"]) expect(workflow).toContain(tenGod);
    // Decisions D8/D12: the AI-review limitation line follows the prepared scaffold, it is not always required.
    expect(workflow).not.toMatch(/always required|luôn bắt buộc/i);
    expect(workflow).toContain("reportScaffold");
    expect(workflow).toContain("task-bazi-relationship-claim-rule-rereview.2026-11-21");
    // The protected-domains clause is the career Bazi card's, verbatim.
    expect(workflow).toContain(
      "Do not emit scores, percentages, rankings, calendar dates, timing, success or failure outcomes, or medical, legal, financial, death, or incarceration conclusions from any attribution.",
    );
    expect(workflow).not.toMatch(/self-harm|accident/i);
    expect(card.outputSections).toContain("ai-review-limitation-when-scaffolded");
    const sources = card.sources as { sourceId: string; locator: string }[];
    expect(sources.map(({ sourceId }) => sourceId)).toEqual(BAZI_SOURCE_IDS);
    expect(sources[0]?.locator).toContain("滴天髓/38@844389");
    expect(sources[0]?.locator).toContain("六親論");
    expect(sources[2]?.locator).toContain("淵海子平@2593607");
    expect(sources[2]?.locator).toContain("论妻妾");
  });

  it("its claim rule is domain-reflection natal and owned by the card with the three classical source ids", () => {
    const document = readYaml(BAZI_CLAIM_RULE_PATH);
    expect(schemaErrors("claim-rule-review", document)).toEqual([]);
    const records = document.records as ClaimRuleRecord[];
    expect(records).toHaveLength(1);
    const [rule] = records;
    expect(rule).toMatchObject({
      claimRuleId: BAZI_CLAIM_RULE_ID,
      methodCardId: BAZI_CARD_ID,
      schoolProfileId: BAZI_SCHOOL_ID,
      domain: "relationship-attribution",
    });
    expect(rule?.reviews).toEqual([
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-bazi-relationship-claim-rule-review.2026-11-21",
        decision: "approved",
      },
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-bazi-relationship-claim-rule-rereview.2026-11-21",
        decision: "approved",
      },
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-bazi-relationship-claim-rule-rereview-r2.2026-11-22",
        decision: "approved",
      },
    ]);
    expect(rule?.sourceRefs.map(({ sourceId }) => sourceId)).toEqual(BAZI_SOURCE_IDS);
    expect(rule?.sourceRefs[0]?.locator).toContain("滴天髓/38@844389");
    expect(rule?.sourceRefs[2]?.locator).toContain("淵海子平@2593607");
    expect(rule?.allowedObservation).toContain("natal");
    expect(rule?.allowedObservation).toContain("agree");
    expect(rule?.allowedObservation).toContain("ziping-corpus");
    expect(rule?.allowedObservation).toContain("chỉ một nguồn");
    expect(rule?.allowedObservation).toContain("trong phạm vi đã tra");
    expect(rule?.allowedObservation).toContain("exploratory");
    expect(rule?.allowedObservation).toContain("subject-gender");
    const prohibited = rule?.prohibitedConclusions.join("\n") ?? "";
    for (const phrase of ["ly hôn", "tái hôn", "chia ly", "ngoại hình", "tuổi", "thời điểm kết hôn", "phẩm hạnh", "chung thủy", "tài chính", "tính cách"]) {
      expect(prohibited).toContain(phrase);
    }
  });

  it("the ziping-structure school lists the bazi card", () => {
    const school = readYaml("standards/schools/bazi-ziping-structure-v1.yaml");
    expect(school.primaryMethods).toContain(BAZI_CARD_ID);
    const activation = readYaml("standards/activation/method-activation.yaml");
    const entries = activation.records as ActivationEntry[];
    const entry = entries.find(({ methodCardId }) => methodCardId === BAZI_CARD_ID);
    expect(entry).toMatchObject({
      state: "active",
      claimRules: [{ id: BAZI_CLAIM_RULE_ID, claimType: "domain-reflection", temporalLayers: ["natal"], sourceIds: BAZI_SOURCE_IDS }],
    });
    // The activation entry and the claim rule carry the same review.
    const [rule] = readYaml(BAZI_CLAIM_RULE_PATH).records as ClaimRuleRecord[];
    expect(entry?.reviews).toEqual(rule?.reviews);
    expect(entry?.disputeWaivers).toMatchObject([
      {
        disputeId: "bazi.dispute.useful-god-concepts",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-bazi-relationship-attribution-waiver.2026-11-21",
      },
    ]);
  });

  it("the bazi relationship catalog is empty at release", () => {
    const catalog = readYaml(BAZI_CATALOG_PATH);
    expect(schemaErrors("attribution", catalog)).toEqual([]);
    expect(catalog).toEqual({ records: [] });
    const text = readFileSync(join(root, BAZI_CATALOG_PATH), "utf8");
    expect(text).toContain("D5");
    expect(text).toContain("ziping-corpus");
  });
});
