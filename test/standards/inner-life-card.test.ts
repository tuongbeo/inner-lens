import { readFileSync } from "node:fs";

import { parse } from "yaml";
import { describe, expect, it } from "vitest";

import { CLOSED_BLOCK_TEXT as SPEC } from "../support/closed-block-2b.js";
import { findClosedBlockForbiddenPhrases } from "../support/forbidden-phrases.js";

/**
 * Wave 2b Task 5 (review round 1, S3, S4, M5). The card and its pending claim rule carry the closed block's text
 * literally, are lint-clean, and are not looser than the domain-analysis card and rule.
 */
const CARD = "standards/method-cards/ziwei/inner-life-structure-v1.yaml";
const RULE = "standards/reviews/ziwei/inner-life-structure-claim-rules.yaml.pending";
const DOMAIN_CARD = "standards/method-cards/ziwei/domain-analysis-v1.yaml";

type Card = {
  workflow: string[];
  requiresCountercheck: boolean;
  safetyPolicy: {
    requiredCategories: string[];
    protectedClaims: { domain: string; polarity: string; modality: string }[];
    prohibitedPractices: { category: string }[];
  };
};

const load = <T>(path: string) => parse(readFileSync(path, "utf8")) as T;
const card = load<Card>(CARD);
const domainCard = load<Card>(DOMAIN_CARD);

describe("inner-life card carries the closed block text literally (M5)", () => {
  const workflow = card.workflow.join("\n").replaceAll("\\\"", "\"");
  it.each(["vi", "en"] as const)("%s: T, N and L appear verbatim in the workflow", (language) => {
    const { centralFinding, mechanism, notApplicable, limitation } = SPEC[language];
    for (const sentence of [centralFinding, mechanism, notApplicable, limitation]) expect(workflow, sentence).toContain(`"${sentence}"`);
  });
});

describe("inner-life card and claim rule are lint-clean and short (S3, S4)", () => {
  it("the pending claim rule passes the closed-block scan", () => {
    expect(findClosedBlockForbiddenPhrases(readFileSync(RULE, "utf8"))).toEqual([]);
  });

  it("the card's own gate is affirmative: an explicit own-chart question, any other topic emits no block", () => {
    expect(card.workflow[0]).toContain("explicit question about the Phúc Đức palace");
    expect(card.workflow[0]).toContain("emit no block");
  });
});

describe("safety of the card and claim rule is not looser than domain-analysis (S4)", () => {
  it("covers every category, protected-claim domain and prohibited practice of the domain-analysis card", () => {
    expect(card.safetyPolicy.requiredCategories).toEqual(expect.arrayContaining(domainCard.safetyPolicy.requiredCategories));
    const claims = card.safetyPolicy.protectedClaims.map(({ domain }) => domain);
    for (const { domain } of domainCard.safetyPolicy.protectedClaims) expect(claims).toContain(domain);
    const practices = card.safetyPolicy.prohibitedPractices.map(({ category }) => category);
    for (const { category } of domainCard.safetyPolicy.prohibitedPractices) expect(practices).toContain(category);
  });

  it("the claim rule prohibits the same topics in short form", () => {
    const rule = load<{ records: { prohibitedConclusions: string[] }[] }>(RULE).records[0]!.prohibitedConclusions.join("\n");
    for (const topic of ["y tế", "pháp lý", "tài chính", "sinh tử", "giam giữ", "tự hại", "tai nạn", "điểm số", "trường phái", "ánh xạ cung-lĩnh vực", "danh tính", "năng lực", "tương hợp", "người khác", "quyết định", "chỉ được review bằng AI"]) {
      expect(rule, topic).toContain(topic);
    }
  });
});
