import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import ziweiFullCapabilityValid from "../../conformance/reports/ziwei-full-capability.valid.json";
import { renderReportBodyHtml } from "../../src/presentation/report-renderer.js";
import { CLOSED_BLOCK_TEXT, type ClosedLanguage } from "../support/closed-block-2b.js";

/**
 * Wave 2b renderer rule (design 2a, M2, approved E3): the four panels "favorable expression", "adverse
 * expression", "support level" (badge) and "activation conditions" / "observable signals" are hidden when
 * favorableExpression === adverseExpression === N[language]. Nothing is hidden otherwise. Labels are listed literally
 * (the shipped label tables), expected text comes from test/support/closed-block-2b.ts.
 */

const LABELS = {
  vi: { favorable: "Biểu hiện thuận", adverse: "Biểu hiện nghịch", support: "Mức hỗ trợ", conditions: "Điều kiện kích hoạt", signals: "Tín hiệu quan sát", mechanism: "Cơ chế được báo cáo", limits: "Giới hạn" },
  en: { favorable: "Favorable expression", adverse: "Adverse expression", support: "Support level", conditions: "Activation conditions", signals: "Observable signals", mechanism: "Reported mechanism", limits: "Limitations" },
} as const;

type Report = Record<string, unknown>;

function renderBlock(language: ClosedLanguage, overrides: Record<string, unknown>) {
  const report = structuredClone(ziweiFullCapabilityValid) as unknown as Report;
  (report.readingContract as { language: string; domains: string[] }).language = language;
  (report.readingContract as { domains: string[] }).domains = ["inner_life_leisure"];
  report.structuralDiagnosis = [];
  const text = CLOSED_BLOCK_TEXT[language];
  report.domainAnalysis = [{
    claimId: "inner-life-1",
    claimRuleId: "ziwei.claim.inner-life-structure.v1",
    domain: "inner_life_leisure",
    centralFinding: text.centralFinding,
    supportingEvidence: [{
      evidenceId: "ziwei:palaces[9].stars[0].starId:ziwei.star.tian-tong",
      factPath: "palaces[9].stars[0].starId",
      canonicalIds: ["ziwei.star.tian-tong"],
      methodCardId: "ziwei.method.inner-life-structure.v1",
      claimRuleId: "ziwei.claim.inner-life-structure.v1",
      temporalLayer: "natal",
      provenanceRef: "provenance[0]",
    }],
    counterEvidence: [],
    mechanism: text.mechanism,
    favorableExpression: text.notApplicable,
    adverseExpression: text.notApplicable,
    activationConditions: [],
    observableSignals: [],
    supportLevel: "exploratory",
    limitations: [text.limitation],
    ...overrides,
  }];
  const html = renderReportBodyHtml({
    schemaVersion: "omds.interpretation-validation.v1",
    valid: true,
    attempt: 1,
    calculationDigest: report.calculationDigest,
    errors: [],
    validatedReport: report,
    nextAction: "render-validated",
  }, language);
  const doc = new JSDOM(`<div id="root">${html}</div>`).window.document;
  const claim = doc.querySelector('article.claim[data-claim-id="inner-life-1"]')!;
  expect(claim).not.toBeNull();
  const labels = [...claim.querySelectorAll(".label")].map((element) => element.textContent);
  const badges = [...claim.querySelectorAll("span.badge")].map((element) => element.textContent);
  return { claim, labels, badges, text: claim.textContent ?? "", doc };
}

describe.each(["vi", "en"] as const)("closed block panels (%s)", (language) => {
  const L = LABELS[language];
  const text = CLOSED_BLOCK_TEXT[language];

  it("hides favorable, adverse, support level, activation conditions and observable signals when both expressions are N", () => {
    const { labels, badges, text: rendered } = renderBlock(language, {});
    for (const hidden of [L.favorable, L.adverse, L.conditions, L.signals]) expect(labels).not.toContain(hidden);
    expect(badges.filter((badge) => badge?.startsWith(L.support))).toEqual([]);
    expect(rendered).not.toContain("exploratory");
  });

  it("still shows finding, mechanism, limitations and the evidence list", () => {
    const { claim, labels, text: rendered } = renderBlock(language, {});
    expect(claim.querySelector("h3")?.textContent).toBe(text.centralFinding);
    expect(labels).toContain(L.mechanism);
    expect(rendered).toContain(text.mechanism);
    expect(labels).toContain(L.limits);
    expect(rendered).toContain(text.limitation);
    expect(claim.querySelectorAll("[data-evidence-ref]").length).toBeGreaterThan(0);
  });

  // Review 2b round 1 (S1): the domain id is only a routing key; the closed block prints no domain badge, while an ordinary
  // block (including one of the same domain that is not closed) keeps it.
  it("prints no domain badge for the closed block", () => {
    const { claim, badges, text: rendered } = renderBlock(language, {});
    expect(badges).toEqual([]);
    expect(claim.querySelector(".badge")).toBeNull();
    expect(rendered).not.toContain("inner_life_leisure");
  });

  // Review 2b round 2 (B1, S5): the domain id is shown nowhere for a report with the closed block, and its evidence
  // button carries no role word ("support").
  it("prints no domain line in the hero and no domain id anywhere for a report with the closed block", () => {
    const { doc } = renderBlock(language, {});
    expect(doc.querySelector("header.hero .sub")).toBeNull();
    expect(doc.body.textContent).not.toContain("inner_life_leisure");
  });

  it("the evidence button of the closed block names no support/counter role", () => {
    const { claim } = renderBlock(language, {});
    const button = claim.querySelector("button.evidence-toggle")!;
    expect(button.textContent).not.toMatch(/support|counter/);
    expect(button.textContent).toContain("ziwei:palaces[9].stars[0].starId:ziwei.star.tian-tong");
  });

  it("keeps the hero domain line and the role word for a report without the closed block", () => {
    const { doc, claim } = renderBlock(language, { favorableExpression: "Bounded favorable.", adverseExpression: "Bounded adverse." });
    expect(doc.querySelector("header.hero .sub")?.textContent).toContain("inner_life_leisure");
    expect(claim.querySelector("button.evidence-toggle")?.textContent).toContain("support");
  });

  it("keeps the domain badge for a block that is not closed", () => {
    const { badges } = renderBlock(language, { favorableExpression: "Bounded favorable.", adverseExpression: "Bounded adverse." });
    expect(badges).toContain("inner_life_leisure");
  });

  it("does NOT hide the panels when favorable differs from adverse", () => {
    const { labels, badges } = renderBlock(language, { favorableExpression: "Bounded favorable.", adverseExpression: "Bounded adverse." });
    for (const shown of [L.favorable, L.adverse]) expect(labels).toContain(shown);
    expect(badges.some((badge) => badge?.startsWith(L.support))).toBe(true);
  });

  it("does NOT hide the panels when only favorable is N", () => {
    const { labels, badges } = renderBlock(language, { adverseExpression: "Bounded adverse." });
    expect(labels).toContain(L.favorable);
    expect(labels).toContain(L.adverse);
    expect(badges.some((badge) => badge?.startsWith(L.support))).toBe(true);
  });

  it("does NOT hide the panels when only adverse is N", () => {
    const { labels } = renderBlock(language, { favorableExpression: "Bounded favorable." });
    expect(labels).toContain(L.favorable);
    expect(labels).toContain(L.adverse);
  });

  it("does NOT hide the panels when both are equal but not N", () => {
    const { labels } = renderBlock(language, { favorableExpression: "Same.", adverseExpression: "Same." });
    expect(labels).toContain(L.favorable);
    expect(labels).toContain(L.adverse);
  });

  it("compares with N of the report language: N of the other language does not hide", () => {
    const other = CLOSED_BLOCK_TEXT[language === "vi" ? "en" : "vi"];
    const { labels } = renderBlock(language, { favorableExpression: other.notApplicable, adverseExpression: other.notApplicable });
    expect(labels).toContain(L.favorable);
    expect(labels).toContain(L.adverse);
  });

  // S3 (project owner): hiding is bound to the closed claim rule as well, so an ordinary block that happens to carry N in
  // both expressions keeps every panel.
  it("does NOT hide anything for a block of another claim rule with favorable = adverse = N", () => {
    const { labels, badges } = renderBlock(language, { claimRuleId: "ziwei.claim.domain-analysis.v1", domain: "career" });
    for (const shown of [L.favorable, L.adverse, L.conditions, L.signals]) expect(labels).toContain(shown);
    expect(badges.some((badge) => badge?.startsWith(L.support))).toBe(true);
  });

  it("keeps conditions and signals visible for a non-closed block that has them", () => {
    const { labels } = renderBlock(language, {
      favorableExpression: "Bounded favorable.",
      adverseExpression: "Bounded adverse.",
      activationConditions: ["A condition."],
      observableSignals: ["A signal."],
    });
    expect(labels).toContain(L.conditions);
    expect(labels).toContain(L.signals);
  });
});
