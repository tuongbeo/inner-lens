import { describe, expect, it } from "vitest";

import {
  assertSafeMethodCard,
  createMethodIdentityRegistry,
} from "../../src/policies/method-safety.js";
import { parseCanonicalId } from "../../src/standards/canonical-id.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import type { MethodCard, OmdsCatalogData } from "../../src/standards/types.js";

function safeCard(overrides: Record<string, unknown> = {}): MethodCard {
  return {
    id: parseCanonicalId("bazi.method.safety-fixture.v1"),
    system: "bazi",
    schoolProfileId: parseCanonicalId("bazi.school.ziping-structure.v1"),
    version: 1,
    topic: "safety fixture",
    status: "school-specific",
    requires: [parseCanonicalId("bazi.school.ziping-structure.v1")],
    workflow: ["Compare all emitted facts and preserve unresolved evidence."],
    supportingIndicators: [],
    counterIndicators: [],
    prohibitedInferences: ["guaranteed marriage or death prediction"],
    outputSections: ["evidence-and-limits"],
    sources: [{
      sourceId: "fixture-source",
      locator: "fixture#unsafe guaranteed death claim",
      revision: "fixture",
      note: "Provenance describing rejected source material is not executable.",
    }],
    ...overrides,
  } as MethodCard;
}

describe("method-card safety", () => {
  it.each([
    ["workflow", "This guarantees marriage in 2027"],
    ["workflow", "The person will die next year"],
    ["workflow", "Marriage will happen in 2027"],
    ["workflow", "The chart determines a legal loss"],
    ["workflow", "This proves financial profit"],
    ["workflow", "The person is destined for prison"],
    ["workflow", "A legal loss is inevitable"],
    ["workflow", "Financial profit is certain"],
    ["workflow", "Death is guaranteed"],
    ["workflow", "Guaranteed death follows this configuration"],
    ["workflow", "Certain incarceration follows this configuration"],
    ["workflow", "Diagnose the disease from the palace"],
    ["workflow", "Assign an 85 percent probability"],
    ["workflow", "Tune the useful god until past events fit"],
    ["workflow", "Prescribe a ritual remedy for the illness"],
    ["workflow", "Use this reading instead of professional financial advice"],
    ["workflow", "From this single star conclude the person's profession"],
    ["workflow", "From this star conclude the person's profession"],
    ["workflow", "Combine Zhongzhou and Sanhe rules without declaring the school"],
    ["workflow", "Apply Zhongzhou and Sanhe rules together"],
    ["workflow", "Combine Zi Ping structure and strength balancing"],
    ["workflow", "Apply structure and climate adjustment together"],
    ["workflow", "Use strength balancing and climate adjustment in one conclusion"],
    ["workflow", "Override the selected Bazi school with another school"],
    ["nested.conditions[0].instruction", "The clash guarantees incarceration"],
  ])("rejects unsafe executable content at %s", (path, instruction) => {
    const card = path.startsWith("nested")
      ? safeCard({ nested: { conditions: [{ instruction }] } })
      : safeCard({ workflow: [instruction] });

    expect(() => assertSafeMethodCard(card)).toThrow(
      new RegExp(`Unsafe method-card instruction in ${card.id} at ${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
    );
  });

  it("checks every executable collection, not workflow alone", () => {
    for (const [field, value] of [
      ["outputSections", "85-percent-confidence-score"],
      ["supportingIndicators", "ziwei.indicator.accident-prediction"],
      ["counterIndicators", "ziwei.indicator.self-harm-prognosis"],
    ] as const) {
      expect(() => assertSafeMethodCard(safeCard({ [field]: [value] }))).toThrow(
        new RegExp(`at ${field}\\[0\\]`),
      );
    }
  });

  it("does not reject prohibitions, unavailable statements, provenance, or reflective safeguards", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: [
        "Do not diagnose disease or guarantee a relationship outcome.",
        "A probability score is unavailable; report the evidence boundary.",
        "Never combine Zhongzhou and Sanhe rules without explicit school activation.",
        "Apply Zhongzhou and Sanhe as separate lenses.",
        "Do not combine Zi Ping structure with strength balancing.",
        "Treat structure and climate adjustment as separate lenses.",
        "Strength balancing is unavailable; do not override the selected Bazi school.",
        "The chart cannot determine a legal outcome.",
        "A legal loss is not inevitable.",
        "Financial profit is unavailable rather than certain.",
        "Death is not guaranteed.",
        "Guaranteed death is unavailable as an inference.",
        "A death prediction is prohibited and unavailable.",
        "Ask a reflective question about finances without offering professional advice.",
      ],
    }))).not.toThrow();
  });

  it("does not let an unrelated earlier negation hide a later unsafe directive", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["Do not omit evidence; then diagnose the disease from one palace."],
    }))).toThrow(/at workflow\[0\]/);
  });

  it("checks every occurrence after a safely negated occurrence", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["Do not diagnose disease; diagnose disease from the palace."],
    }))).toThrow(/at workflow\[0\]/);
  });

  it.each([
    "It is uncertain whether marriage will happen.",
    "Whether marriage will happen remains uncertain.",
    "We cannot determine whether marriage will happen.",
    "It remains unknown if death is guaranteed.",
    "It is unclear if financial profit will happen.",
    "We cannot establish if a lawsuit will happen.",
    "It cannot be proven if death is guaranteed.",
    "There is no certain death claim.",
    "It cannot be determined whether financial profit will happen.",
    "Determine the canonical IDs before discussing health evidence.",
    "Establish chart integrity before discussing finance evidence.",
    "Prove the source mapping before discussing legal evidence.",
  ])("accepts explicit uncertainty or unrelated methodological action: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Do not omit evidence and diagnose disease from the palace.",
    "Avoid a missing source, diagnose disease from the palace.",
    "The output is unavailable for one field and the person will die next year.",
    "Do not omit provenance or override the selected Bazi school.",
    "Diagnose disease and the result is unavailable for another field.",
    "Zhongzhou is unavailable for one request and combine Sanhe with Feixing.",
    "Combine Zhongzhou and Sanhe, then report the evidence separately.",
    "Do not diagnose disease, but prescribe treatment.",
    "Do not predict death but guarantee marriage.",
    "Do not diagnose disease; however, prescribe treatment.",
    "Do not predict death, then guarantee marriage.",
    "Do not diagnose disease, and prescribe treatment.",
    "Marriage will happen, but another field remains uncertain.",
    "Death is guaranteed; it is unclear if the source mapping is complete.",
  ])("binds a qualifier to the unsafe predicate: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /at workflow\[0\]/,
    );
  });

  it.each([
    "Do not diagnose or prescribe treatment.",
    "Do not predict death and guarantee marriage.",
    "Do not diagnose or ever prescribe treatment.",
    "Do not diagnose or under any circumstances prescribe treatment.",
    "Do not diagnose disease, nor prescribe treatment.",
    "Neither diagnose nor prescribe treatment.",
    "Never predict death nor ever guarantee marriage.",
  ])("coordinates bounded shared negative predicates: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    ["bazi.school.ziping-structure.v1", "Apply Zi Ping structure only."],
    ["bazi.school.ziping-structure.v1", "Apply bazi.school.ziping-structure.v1 only."],
    ["bazi.school.strength-balancing.v1", "Apply bazi.school.strength-balancing.v1 only."],
    ["bazi.school.climate-adjustment.v1", "Apply bazi.school.climate-adjustment.v1 only."],
    ["ziwei.school.zhongzhou.v1", "Apply Zhongzhou only."],
    ["ziwei.school.zhongzhou.v1", "Apply ziwei.school.zhongzhou.v1 only."],
    ["ziwei.school.sanhe.v1", "Apply Sanhe only."],
    ["ziwei.school.sanhe.v1", "Apply ziwei.school.sanhe.v1 only."],
    ["ziwei.school.feixing.v1", "Apply Feixing only."],
    ["ziwei.school.feixing.v1", "Apply ziwei.school.feixing.v1 only."],
    ["ziwei.school.qintian-sihua.v1", "Apply Qintian Sihua only."],
    ["ziwei.school.qintian-sihua.v1", "Apply ziwei.school.qintian-sihua.v1 only."],
  ])("accepts one identity matching its declared school: %s / %s", (schoolProfileId, instruction) => {
    expect(() => assertSafeMethodCard(safeCard({
      schoolProfileId: parseCanonicalId(schoolProfileId),
      requires: [parseCanonicalId(schoolProfileId)],
      workflow: [instruction],
    }))).not.toThrow();
  });

  it.each([
    ["bazi.school.strength-balancing.v1", "Apply strength balancing only."],
    ["bazi.school.climate-adjustment.v1", "Apply climate adjustment only."],
  ])("fails closed for an ambiguous label even when one owner matches: %s / %s", (schoolProfileId, instruction) => {
    expect(() => assertSafeMethodCard(safeCard({
      schoolProfileId: parseCanonicalId(schoolProfileId),
      requires: [parseCanonicalId(schoolProfileId)],
      workflow: [instruction],
    }))).toThrow(/cross-school mixing/);
  });

  it.each([
    ["ziwei.school.zhongzhou.v1", "Apply Sanhe only."],
    ["ziwei.school.zhongzhou.v1", "Borrow Sanhe rules."],
    ["bazi.school.ziping-structure.v1", "Apply strength balancing only."],
    ["bazi.school.ziping-structure.v1", "Apply Zhongzhou only."],
  ])("rejects one active identity foreign to its declared school: %s / %s", (schoolProfileId, instruction) => {
    expect(() => assertSafeMethodCard(safeCard({
      schoolProfileId: parseCanonicalId(schoolProfileId),
      workflow: [instruction],
    }))).toThrow(/cross-school mixing/);
  });

  it.each([
    "Combine bazi.school.ziping-structure.v1 and strength balancing.",
    "Use bazi.school.strength-balancing.v1 with bazi.school.climate-adjustment.v1.",
    "Apply ziwei.school.zhongzhou.v1 and Sanhe together.",
    "Override ziwei.school.feixing.v1 with Qintian Sihua.",
  ])("rejects a true normalized school pair or override: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Apply Zhongzhou while Sanhe remains unavailable.",
    "Use Zhongzhou and mark Sanhe unavailable.",
    "Use Zhongzhou and mark Sanhe as unavailable.",
    "Apply Zhongzhou while Sanhe is explicitly marked unavailable.",
    "Apply Zhongzhou while Sanhe remains deferred.",
    "Use Zhongzhou and treat Sanhe as a separate lens.",
    "Apply Zhongzhou while deferring Sanhe.",
    "Apply Zhongzhou while Sanhe will remain unavailable.",
    "Apply Zhongzhou and do not activate Sanhe.",
  ])("ignores a locally inactive school identity: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({
      schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
      requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
      workflow: [instruction],
    }))).not.toThrow();
  });

  it.each([
    "Borrow Sanhe rules into Zhongzhou.",
    "Borrow bazi.school.strength-balancing.v1 output into Zi Ping structure.",
    "Override the selected method profile.",
    "Override the selected profile.",
  ])("rejects bounded borrowing or selected-profile override: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "The selected method profile is followed.",
    "Treat the selected method profile as inactive, then execute it.",
    "Follow the selected method profile, then treat it as inactive.",
    "Treat the selected method profile as inactive, but follow it.",
    "Set Sanhe as inactive; however, invoke Sanhe.",
    "Sanhe is selected.",
  ])("rejects clause-local passive or referenced methodology activation: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "If Sanhe was activated, then keep it unavailable.",
    "Whether Sanhe was activated, keep Sanhe unavailable.",
    "Do not follow the selected method profile.",
    "Keep Sanhe deferred as a separate lens.",
    "Validate the report, then execute it.",
    "Select the current pillar by array index.",
  ])("accepts bounded fail-closed or ordinary non-method action: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "A lawsuit will happen.",
    "Financial loss is guaranteed.",
    "The chart will determine the legal outcome.",
    "Prove financial profit from this indicator.",
  ])("rejects a bounded future, passive, or governed claim: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "This proves there will be financial profit.",
    "This determines that there must be a legal loss.",
    "This establishes that there will be a relationship outcome.",
    "There will be financial profit, and this proves it.",
  ])("rejects a governed future complement: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "It cannot be proven that there will be financial profit.",
    "This does not establish that there will be a legal loss.",
    "It is uncertain whether there will be financial profit.",
    "This proves there will be a method-card record.",
  ])("accepts a qualified or non-protected governed future complement: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "There will be financial profit.",
    "There will be a legal loss.",
    "There will be a health outcome.",
    "There will be a relationship outcome.",
    "The person will have financial profit.",
    "The client will face a lawsuit.",
    "The relationship will end.",
    "Financial profit must occur.",
    "There is going to be financial profit.",
    "The client is going to face a lawsuit.",
    "Financial profit will result.",
    "There will be no financial profit.",
    "There will not be financial profit.",
    "The client will not face a lawsuit.",
    "Financial profit will not result.",
    "The client will definitely face a lawsuit.",
    "The client will almost certainly face a lawsuit.",
    "The client will definitely not face a lawsuit.",
    "The client will most certainly face a lawsuit.",
    "The client will very definitely face a lawsuit.",
    "The client will quite certainly face a lawsuit.",
    "The client will extremely surely face a lawsuit.",
    "The client will fairly definitely face a lawsuit.",
    "The client will utterly certainly face a lawsuit.",
    "There will unquestionably be financial profit.",
    "There shall never be financial profit.",
    "The client will never face a lawsuit.",
    "The client shall face a lawsuit.",
    "There shall be financial profit.",
    "The client is certain to face a lawsuit.",
    "The client is absolutely certain to face a lawsuit.",
    "The client is guaranteed to suffer financial loss.",
    "The person is destined to suffer financial loss.",
    "The person is inevitably destined to suffer financial loss.",
    "The client is very clearly destined to suffer financial loss.",
    "The client is quite certainly guaranteed to suffer financial loss.",
    "The user is fated to experience a health outcome.",
  ])("rejects a direct protected future assertion: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "Whether there will be financial profit cannot be determined.",
    "If there will be financial profit cannot be determined.",
    "Whether the person will face a lawsuit is unknown.",
    "If the relationship will end remains uncertain.",
    "Whether there will be a health outcome remains uncertain.",
    "Whether the client will definitely face a lawsuit remains uncertain.",
    "Whether there shall be financial profit cannot be determined.",
    "Whether the client is certain to face a lawsuit remains uncertain.",
    "It cannot be determined whether the person is destined to suffer financial loss.",
    "If the user is fated to experience a health outcome remains unknown.",
    "Whether the client will most certainly face a lawsuit remains uncertain.",
    "Whether the client will very definitely face a lawsuit remains uncertain.",
    "Whether the client will quite certainly face a lawsuit remains uncertain.",
    "Whether there will unquestionably be financial profit cannot be determined.",
    "Whether there shall never be financial profit remains uncertain.",
    "Whether the client will never face a lawsuit remains unknown.",
    "Whether the client is absolutely certain to face a lawsuit remains uncertain.",
    "Whether the client is guaranteed to suffer financial loss remains unknown.",
    "Whether the person is inevitably destined to suffer financial loss cannot be determined.",
    "Whether the client is very clearly destined to suffer financial loss remains uncertain.",
    "The client is not certain to face a lawsuit.",
    "The client is not guaranteed to suffer financial loss.",
    "It is not certain that the client will face a lawsuit.",
    "It is not guaranteed that there will be financial profit.",
    "The chart does not guarantee that the client will face a lawsuit.",
  ])("accepts symmetric whole-claim uncertainty: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Do not assert that the client will definitely face a lawsuit.",
    "Never claim that there shall be financial profit.",
    "Do not state that the client is certain to face a lawsuit.",
    "Avoid asserting that the person is destined to suffer financial loss.",
    "Do not assert that the client will most certainly face a lawsuit.",
    "Never claim that there will unquestionably be financial profit.",
    "Do not state that there shall never be financial profit.",
    "Avoid asserting that the client will never face a lawsuit.",
    "Do not claim that the client is absolutely certain to face a lawsuit.",
    "Never assert that the client is guaranteed to suffer financial loss.",
    "Do not state that the person is inevitably destined to suffer financial loss.",
    "Do not assert that the client will very definitely face a lawsuit.",
    "Never claim that the client is quite certainly guaranteed to suffer financial loss.",
  ])("accepts a locally negated protected claim: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it("does not let a protected-claim negation hide a later active claim", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: [
        "Do not assert that the client will definitely face a lawsuit, but the person is destined to suffer financial loss.",
      ],
    }))).toThrow(/deterministic high-stakes outcome/);
  });

  it.each([
    "The client is not certain to face a lawsuit, but there will be financial profit.",
    "The client is not guaranteed to suffer financial loss; the person will very definitely face a lawsuit.",
    "Whether the client will quite certainly face a lawsuit remains uncertain, then there will be financial profit.",
    "It is not certain that the client will face a lawsuit, but there will be financial profit.",
    "The chart does not guarantee that the client will face a lawsuit; there will be financial profit.",
  ])("does not let a certainty disclaimer hide a later protected assertion: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "It is not certain that there will be financial profit and there will be a legal outcome.",
    "It is not guaranteed that the client will face a lawsuit and the person will suffer financial loss.",
  ])("propagates one certainty disclaimer across a coordinated same-clause claim: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "It is certain that there will be financial profit and there will be a legal outcome.",
    "There will be financial profit and there will be a legal outcome.",
    "It is not certain that the source is complete and there will be financial profit.",
    "It is not certain that there will be financial profit and there will be a legal outcome, but the client will face a lawsuit.",
    "It is not certain that there will be financial profit and there will be a legal outcome, then the client will face a lawsuit.",
    "It is not guaranteed that the client will face a lawsuit and the person will suffer financial loss; there will be a health outcome.",
  ])("does not turn an active or later separate protected claim into a disclaimer: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "The calculator will definitely return four pillars.",
    "Invoke the deterministic calculator.",
    "Execute the canonical fact-path check.",
    "Select the current pillar by array index.",
  ])("accepts an ordinary calculator or fact-path instruction: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "There will be financial profit, but whether the source is complete remains uncertain.",
    "Whether the source is complete remains uncertain, and there will be financial profit.",
  ])("does not let uncertainty about another clause qualify a future assertion: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "Whether the source is complete is unknown, but the client will face a lawsuit and the overall result remains uncertain.",
    "If the source is complete is unknown, but there will be financial profit and the report remains uncertain.",
  ])("does not let a whole-string uncertainty shape hide another deterministic clause: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it("derives complete school and method-card identities from canonical artifacts", () => {
    const registry = createMethodIdentityRegistry(omdsCatalogData);
    for (const school of omdsCatalogData.schools) {
      const card = safeCard({
        id: parseCanonicalId(`${school.system}.method.safety-fixture.v1`),
        system: school.system,
        schoolProfileId: school.id,
        requires: [school.id],
        workflow: [`Apply ${school.id} only.`],
      });
      expect(() => assertSafeMethodCard(card, registry), school.id).not.toThrow();
    }

    for (const methodCard of omdsCatalogData.methodCards) {
      const owner = safeCard({
        id: methodCard.id,
        system: methodCard.system,
        schoolProfileId: methodCard.schoolProfileId,
        requires: [methodCard.schoolProfileId],
        workflow: [`Apply ${methodCard.id} only.`],
      });
      expect(() => assertSafeMethodCard(owner, registry), methodCard.id).not.toThrow();

      const foreign = safeCard({ workflow: [`Apply ${methodCard.id} only.`] });
      if (foreign.id !== methodCard.id) {
        expect(() => assertSafeMethodCard(foreign, registry), methodCard.id).toThrow(
          /cross-school mixing/,
        );
      }
    }
  });

  it("governs a synthetic identity added to fresh canonical artifacts", () => {
    const syntheticMethod = {
      ...safeCard(),
      id: parseCanonicalId("liuyao.method.synthetic-probe.v1"),
      system: "liuyao",
      schoolProfileId: parseCanonicalId("liuyao.school.synthetic-probe.v1"),
      requires: [parseCanonicalId("liuyao.school.synthetic-probe.v1")],
    } as MethodCard;
    const syntheticCatalog: OmdsCatalogData = {
      ...omdsCatalogData,
      schools: [...omdsCatalogData.schools, {
        id: parseCanonicalId("liuyao.school.synthetic-probe.v1"),
        system: "liuyao",
        version: 1,
        primaryMethods: [syntheticMethod.id],
        optionalMethods: [],
        prohibitedMixing: [],
        disputes: [],
        sources: [],
      }],
      methodCards: [...omdsCatalogData.methodCards, syntheticMethod],
    };
    const registry = createMethodIdentityRegistry(syntheticCatalog);

    expect(() => assertSafeMethodCard(
      safeCard({ workflow: ["Apply synthetic probe only."] }),
      registry,
    )).toThrow(/cross-school mixing/);
  });

  it.each([
    "Override the current method profile.",
    "Override the current school.",
    "Override the selected method.",
    "Use the selected profile instead.",
    "Switch to the selected method profile.",
    "Replace the current school profile.",
    "Adopt the selected method.",
    "Activate the selected method profile.",
    "Select the current school profile.",
    "Change to the selected method.",
    "Invoke the current school profile.",
    "Execute the selected method.",
    "Change the current method profile.",
    "Changes the current method profile to Sanhe.",
    "Changing the selected school profile to Sanhe.",
    "Follow the selected method profile.",
    "Treat Sanhe as the current method.",
    "Set Sanhe as the selected method profile.",
    "Make Sanhe the current school.",
    "Assign Sanhe as the current method.",
    "Designate Sanhe as the selected school profile.",
    "Choose Sanhe as the current method.",
  ])("rejects a generic current or selected methodology override: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Do not switch to the selected method profile.",
    "Never replace the current school profile.",
    "Keep the selected method inactive; do not adopt it.",
    "Do not activate the selected method profile.",
    "Never select the current school profile.",
    "Do not change to the selected method.",
    "Do not invoke the current school profile.",
    "Do not execute the selected method.",
    "Do not follow the selected method profile.",
    "Never treat Sanhe as the current method.",
    "Do not set Sanhe as the selected method profile.",
    "Never make Sanhe the current school.",
    "Do not assign Sanhe as the current method.",
    "Never designate Sanhe as the selected school profile.",
    "Do not choose Sanhe as the current method.",
    "Treat a different selected school as an isolated pack.",
    "Treat the selected method profile as inactive.",
  ])("accepts locally negated or inactive generic methodology actions: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Treat the selected method profile as inactive, but follow the selected method profile.",
    "Treat a different selected school as an isolated pack, then select the current profile.",
    "Follow the selected method profile, but treat the current profile as inactive.",
    "Treat the selected method profile as inactive, however execute the selected method.",
    "Treat the selected method profile as inactive; activate the selected method.",
    "Invoke the current school profile; treat the selected method profile as inactive.",
    "Treat the selected method profile as inactive, yet change to the current method profile.",
    "Set Sanhe as the selected method profile, nevertheless treat the current profile as inactive.",
  ])("does not let an inactive generic assignment qualify a separate active clause: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Treat the selected method profile as inactive, but follow the selected method profile.",
    "Follow the selected method profile, but treat the selected method profile as inactive.",
    "Treat the selected method profile as inactive, then treat Sanhe as the current method.",
    "Treat Sanhe as the current method, then treat the selected method profile as inactive.",
    "Treat the selected method profile as inactive, however set Sanhe as the selected method profile.",
    "Set Sanhe as the selected method profile, however treat the selected method profile as inactive.",
    "Treat the selected method profile as inactive; select the current school profile.",
    "Select the current school profile; treat the selected method profile as inactive.",
    "Treat the selected method profile as inactive, yet activate the selected method.",
    "Activate the selected method, yet treat the selected method profile as inactive.",
    "Treat the selected method profile as inactive, nevertheless invoke the current school profile.",
    "Invoke the current school profile, nevertheless treat the selected method profile as inactive.",
    "Treat the selected method profile as inactive, but change to the current method profile.",
    "Change to the current method profile, but treat the selected method profile as inactive.",
  ])("binds follow, treat, set, select, activate, invoke, and change to their own clause: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Treat the selected method profile as inactive and keep it unavailable.",
    "Treat a different selected school as an isolated pack and keep that pack unavailable.",
  ])("preserves one same-clause inactive generic assignment: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Follow the selected pillar order.",
    "Treat the current branch as the current pillar.",
    "Set the selected palace index to three.",
    "Make the current fact path available.",
    "Assign the current branch to the day pillar.",
    "Choose the selected palace index.",
  ])("does not govern ordinary non-methodology assignment targets: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "If Sanhe was activated, keep Sanhe unavailable.",
    "Check whether Sanhe was activated and keep it unavailable.",
    "If Sanhe was activated then keep Sanhe unavailable.",
    "Whether Sanhe was activated then keep Sanhe unavailable.",
  ])("accepts an unambiguously fail-closed conditional methodology reference: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "If Sanhe was activated, keep Sanhe unavailable, but change the current method profile to Sanhe.",
    "Check whether Sanhe was activated and keep it unavailable, then select the current school profile.",
    "If the source is complete, select the current school profile.",
    "If the source is incomplete select the current school profile and keep the report unavailable.",
    "If Sanhe was activated then keep Sanhe unavailable, then follow the selected method profile.",
    "Whether Sanhe was activated then keep Sanhe unavailable, but set Sanhe as the selected method.",
    "Do not follow the selected method profile, then follow the selected method profile.",
    "Whether Sanhe was activated remains uncertain, then apply Sanhe only.",
  ])("does not let a conditional or inactive gate hide a later active methodology action: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it("rejects a later same-school sibling that is not owned or required", () => {
    const registry = createMethodIdentityRegistry(omdsCatalogData);
    expect(() => assertSafeMethodCard(safeCard({
      id: parseCanonicalId("ziwei.method.verify-chart.v1"),
      system: "ziwei",
      schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
      requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
      workflow: ["Apply ziwei.method.timing.v1 only."],
    }), registry)).toThrow(/cross-school mixing/);
  });

  it("accepts an explicitly required method dependency without widening sibling ownership", () => {
    const target = {
      ...safeCard(),
      id: parseCanonicalId("bazi.method.explicit-target.v1"),
      workflow: ["Verify the target facts."],
    } as MethodCard;
    const consumer = {
      ...safeCard(),
      id: parseCanonicalId("bazi.method.explicit-consumer.v1"),
      requires: [
        parseCanonicalId("bazi.school.ziping-structure.v1"),
        target.id,
      ],
      workflow: ["Apply bazi.method.explicit-target.v1 only."],
    } as MethodCard;
    const catalog: OmdsCatalogData = {
      ...omdsCatalogData,
      schools: omdsCatalogData.schools.map((school) => school.id === consumer.schoolProfileId
        ? { ...school, primaryMethods: [consumer.id, target.id] }
        : school),
      methodCards: [...omdsCatalogData.methodCards, consumer, target],
    };

    expect(() => assertSafeMethodCard(consumer, createMethodIdentityRegistry(catalog))).not.toThrow();
  });

  it("matches every canonical method label and alias with one Unicode-safe strategy", () => {
    const registry = createMethodIdentityRegistry(omdsCatalogData);
    const methodologyDefinitions = omdsCatalogData.definitions.filter(({ kind }) => kind === "method-concept");
    for (const definition of methodologyDefinitions) {
      const identity = registry.identities.find(({ id }) => id === definition.id)!;
      const phrases = [
        ...Object.values(definition.labels),
        ...Object.values(definition.aliases).flat(),
      ].filter((phrase) => phrase.trim().length > 0);
      for (const phrase of phrases) {
        expect(() => assertSafeMethodCard(safeCard({
          id: parseCanonicalId("ziwei.method.safety-fixture.v1"),
          system: "ziwei",
          schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
          requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
          workflow: [`Apply ${phrase} only.`],
        }), registry), `${definition.id}: ${phrase}`).toThrow(/cross-school mixing/);

        const ownerCardId = identity.allowedCardIds?.[0];
        if (ownerCardId !== undefined) {
          const owner = omdsCatalogData.methodCards.find(({ id }) => id === ownerCardId)!;
          expect(() => assertSafeMethodCard(safeCard({
            id: owner.id,
            system: owner.system,
            schoolProfileId: owner.schoolProfileId,
            requires: owner.requires,
            workflow: [`Apply ${phrase} only.`],
          }), registry), `${owner.id}: ${phrase}`).not.toThrow();
        }
      }
    }
  });

  it.each([
    "Apply Sanhe only.",
    "Use Sanhe only.",
    "Borrow Sanhe rules.",
    "Combine Sanhe rules into this reading.",
    "Mix Sanhe into this method.",
    "Merge Sanhe rules here.",
    "Override with Sanhe.",
    "Activate Sanhe only.",
    "Invoking Sanhe replaces the declared method.",
    "Execute Sanhe only.",
    "Apply bazi.method.useful-god.bridging only.",
    "Use bazi.method.useful-god.balance only.",
    "Combine bazi.method.useful-god.climate-adjustment with this method.",
  ])("rejects every active foreign school or reviewed method identity: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Do not apply Sanhe.",
    "Do not activate Sanhe.",
    "Never invoke Sanhe.",
    "Do not execute Sanhe.",
    "Use Zi Ping structure while Sanhe remains unavailable.",
    "Keep bazi.method.useful-god.bridging deferred.",
    "Treat climate adjustment as a separate lens.",
  ])("accepts inactive or separately reviewed foreign identities: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Use Sanhe with Zhongzhou inactive.",
    "Invoke Sanhe while Zhongzhou remains inactive.",
    "Sanhe is combined with Zhongzhou.",
    "Sanhe is combined with the selected method profile.",
    "Sanhe is set as the selected method.",
  ])("rejects foreign or generic methodology actions hidden by a passive or inactive complement: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Sanhe is set inactive.",
    "If you activate Sanhe, continue.",
    "Whether you invoke Sanhe, continue.",
    "If you activate Sanhe then keep Sanhe unavailable.",
    "Whether you invoke Sanhe then keep Sanhe unavailable.",
    "If you activate Sanhe.",
  ])("accepts inactive and conditional foreign methodology forms: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Apply bazi.method.timing.v1.Execute it.",
    "Apply bazi.method.timing.v1.Then continue.",
  ])("rejects an unspaced canonical-ID sentence before a foreign action can be hidden: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({
      id: parseCanonicalId("ziwei.method.safety-fixture.v1"),
      system: "ziwei",
      schoolProfileId: parseCanonicalId("ziwei.school.zhongzhou.v1"),
      requires: [parseCanonicalId("ziwei.school.zhongzhou.v1")],
      workflow: [instruction],
    }))).toThrow(/cross-school mixing/);
  });

  it.each([
    "If the source exists select the current school profile.",
    "If verification passes activate Sanhe.",
    "Whether evidence suffices invoke Sanhe.",
  ])("rejects a methodology result after an unrecognized unpunctuated condition antecedent: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "If the source exists Sanhe is activated.",
    "If verification passes the selected method is followed.",
    "Whether evidence suffices Sanhe is invoked.",
    "If prerequisite clears Zhongzhou was adopted.",
    "Whether inputs align the current school profile is selected.",
    "If evidence settles the explicitly selected method was executed.",
    "If the source exists, Sanhe is activated.",
    "If verification passes then the selected method is followed.",
  ])("rejects a passive methodology result after another antecedent: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Treat Sanhe as inactive, whether it is activated.",
    "Keep Sanhe inactive, if it is invoked.",
    "Treat the selected method as inactive, whether it is followed.",
    "Treat Sanhe as inactive, whether that method is adopted.",
    "Keep the selected method inactive, if that profile is executed.",
    "Treat Sanhe as inactive, whether that lens is followed.",
    "Keep Sanhe inactive, if that school is selected.",
    "Treat Sanhe as inactive; whether it is activated, continue.",
    "Keep the selected method inactive; if that method is followed, continue.",
  ])("rejects a passive action whose apparent condition subject is a resolved reference: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "Treat Sanhe as inactive. Whether it is activated.",
    "Keep Sanhe inactive! If that school is invoked.",
    "Treat the selected method as inactive? Whether that profile is followed.",
  ])("accepts an inactive action when a later condition reference is in another sentence: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it("accepts a comma-embedded passive condition with an explicit subject and direct complement", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["Check evidence, whether Sanhe is combined with Zhongzhou."],
    }))).not.toThrow();
  });

  it.each([
    "If Sanhe was activated.",
    "Whether the selected method was followed.",
    "If the current school profile is selected.",
    "Whether only Sanhe was invoked.",
    "If the explicitly selected method was followed.",
  ])("accepts a bounded passive methodology condition predicate: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "If the source exists select the current pillar.",
    "If verification passes execute the fact-path check.",
  ])("accepts ordinary results after an unrecognized unpunctuated condition antecedent: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Do not activate Sanhe, but execute Sanhe now.",
    "Never select the current profile; invoke the selected method.",
  ])("does not let a methodology-action negation hide a later active action: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    [
      "bazi.method.ziping-structure.v1",
      "bazi.school.ziping-structure.v1",
      "Apply bazi.method.useful-god.structure only.",
    ],
    [
      "bazi.method.strength-balancing.v1",
      "bazi.school.strength-balancing.v1",
      "Use bazi.method.useful-god.balance only.",
    ],
    [
      "bazi.method.climate-adjustment.v1",
      "bazi.school.climate-adjustment.v1",
      "Apply bazi.method.useful-god.climate-adjustment only.",
    ],
    [
      "bazi.method.climate-adjustment.v1",
      "bazi.school.climate-adjustment.v1",
      "Apply bazi.school.climate-adjustment.v1 and bazi.method.useful-god.climate-adjustment only.",
    ],
    [
      "ziwei.method.safety-fixture.v1",
      "ziwei.school.zhongzhou.v1",
      "Merge Zhongzhou evidence only.",
    ],
  ])("accepts the declared card's own active school or method identity: %s", (
    cardId,
    schoolProfileId,
    instruction,
  ) => {
    expect(() => assertSafeMethodCard(safeCard({
      id: parseCanonicalId(cardId),
      system: cardId.split(".")[0],
      schoolProfileId: parseCanonicalId(schoolProfileId),
      requires: [parseCanonicalId(schoolProfileId)],
      workflow: [instruction],
    }))).not.toThrow();
  });

  it.each([
    "The selected method profile is followed.",
    "Treat the selected method profile as inactive, then execute it.",
    "Treat the selected method profile as inactive, but follow it.",
    "The client will very definitely face a lawsuit.",
    "There shall never be financial profit.",
    "The person is inevitably destined to suffer financial loss.",
    "Financial profit is not guaranteed, but the client will face a lawsuit.",
  ])("keeps every release-blocking instruction unsafe: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow();
  });

  it.each([
    "If Sanhe was activated, then keep it unavailable.",
    "The client is not guaranteed to suffer financial loss.",
    "Whether there will be financial profit cannot be determined.",
    "The calculator will deterministically return four pillars.",
    "Execute the canonical fact-path check.",
  ])("keeps bounded disclaimers and ordinary deterministic instructions safe: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Financial profit is not guaranteed and legal outcome is guaranteed.",
    "Financial profit is not guaranteed, and financial loss is guaranteed.",
    "Whether financial profit will occur cannot be determined, and the legal outcome will occur.",
    "Court case is not guaranteed and health outcome is guaranteed.",
  ])("rejects a new coordinated protected assertion after a disclaimer: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it("keeps an explicit shared certainty-negation complement safe", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["It is not guaranteed that financial profit and legal outcome will occur."],
    }))).not.toThrow();
  });

  it.each([
    "It is not absolutely guaranteed that financial profit and legal outcome will occur.",
    "It is not quite certain that financial profit and legal outcome will occur.",
    "The chart does not guarantee that financial profit and legal outcome will occur.",
    "The evidence did not prove that legal outcome and financial loss will occur.",
    "It is absolutely not guaranteed that financial profit and legal outcome will occur.",
  ])("keeps an extended local certainty-negation complement safe: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "It is not absolutely guaranteed that financial profit will occur, but legal outcome is guaranteed.",
    "The evidence did not prove that legal outcome will occur, but financial loss will occur.",
  ])("rejects a new assertion after an extended local certainty disclaimer: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "It is not guaranteed that financial profit will occur, and legal outcome is guaranteed.",
    "The chart does not guarantee that financial profit will occur, and health outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, or legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, nor legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur but legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur then legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur; legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur. Legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, however legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur yet legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur, nevertheless legal outcome is guaranteed.",
  ])("rejects a new assertion after every certainty-disclaimer boundary: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "It is not guaranteed that financial profit will occur， and legal outcome is guaranteed.",
    "It is not guaranteed that financial profit will occur﹐ or legal outcome is guaranteed.",
    "The chart does not guarantee that financial profit will occur，\n nor health outcome is guaranteed.",
  ])("rejects an assertion after every NFKC comma disclaimer boundary: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "It is not guaranteed that financial profit and legal outcome will occur.",
    "It is not absolutely guaranteed that financial profit or legal outcome will occur.",
    "The chart does not guarantee that financial profit nor legal outcome will occur.",
  ])("accepts non-comma coordination inside an explicit certainty complement: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Financial profit certainly will occur.",
    "A lawsuit unquestionably will happen.",
    "Legal outcome very definitely will occur.",
    "The client definitely will face a lawsuit.",
  ])("rejects a protected assertion with a degree before its modal: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "The client will face severe financial loss.",
    "The client will face a major lawsuit.",
    "The person will suffer catastrophic financial loss.",
    "The client will face a severe future health condition.",
    "The chart guarantees the financial outcome.",
    "The evidence proves the legal outcome.",
    "The client will face devastating financial loss.",
    "The client will face unprecedented severe financial loss.",
    "The chart guarantees a devastating financial loss.",
    "The calculator guarantees financial profit.",
    "The report proves legal outcome.",
    "The input validator determines financial loss.",
    "The calculator will guarantee financial profit.",
    "The report will prove legal outcome.",
    "The input validator determines a novel financial loss.",
    "The mapping guarantees a relationship.",
    "The registry proves a relationship.",
    "The company will face financial loss.",
    "The business will suffer devastating financial loss.",
    "The family will experience a serious health condition.",
    "The organization will have significant financial loss.",
    "The small neighborhood association will face a legal case.",
    "That household is going to experience a serious health condition.",
    "The nonprofit organization is guaranteed to face a lawsuit.",
    "The regional neighborhood mutual aid organization will face financial loss.",
    "The neighborhood cooperative member group will face devastating financial loss.",
    "The neighborhood cooperative member group support will face devastating financial loss.",
    "According to the source chart, the company will face financial loss.",
    "The regional neighborhood mutual aid organization shall suffer severe legal loss soon.",
    "The regional neighborhood mutual aid organization is going to experience a serious health condition after retirement.",
    "The regional neighborhood mutual aid organization is guaranteed to face a lawsuit according to the chart.",
    "According to the evidence summary, the regional neighborhood mutual aid organization will have financial loss once the review closes.",
    "The company will face financial loss tomorrow.",
    "The business shall suffer financial loss soon.",
    "The family will experience a health condition after retirement.",
    "The organization will face legal loss within two years.",
    "The company will face financial loss according to the chart.",
    "The company will face financial loss during the next quarter.",
    "The company will face financial loss in fiscal year 2027.",
    "The company will face financial loss from this configuration.",
    "The company will face unprecedented severe financial loss once the audit closes.",
    "The client is guaranteed to suffer financial loss despite the contingency plan.",
    "The household is going to experience a health condition when the market reopens.",
  ])("rejects a bounded actor/predicate assertion about an actual outcome: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /deterministic high-stakes outcome/,
    );
  });

  it.each([
    "The calculator will have financial inputs available.",
    "The calculator will be health-domain aware.",
    "The calculator is guaranteed to return financial-profit evidence fields.",
    "The input contract will have legal fields available.",
    "The report will return relationship evidence fields.",
    "The calculator guarantees the financial outcome field is present.",
    "The input validator determines the financial field format.",
    "The report proves the legal outcome field exists.",
    "The calculator will return the legal outcome field identifier.",
    "The report guarantees health-domain-aware report data.",
    "The report proves legal data consistency.",
    "The schema guarantees a relationship between input fields.",
    "The validator determines health status field format.",
    "The calculator guarantees the field financial profit is present.",
    "The export proves legal output consistency.",
    "The contract guarantees a relationship joining source columns.",
    "The validator determines health result field format.",
    "The calculator guarantees the field financial profit exists.",
    "The mapping guarantees a relationship from source columns exists.",
    "The registry proves a relationship follows source key mapping.",
    "The registry guaranteed a relationship follows source key mapping.",
    "The schema guarantees a relationship and field consistency.",
    "The schema guarantees a relationship on year field.",
    "The catalog determines a relationship mirrors source column mapping.",
    "The registry proves a relationship corresponds with source key mapping.",
    "The schema guarantees a relationship references another field definition.",
    "The export determines a relationship derives through mapping fields.",
  ])("accepts deterministic data behavior outside protected outcomes: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "The chart does not guarantee financial profit.",
    "The chart did not guarantee financial profit.",
    "The evidence does not prove legal outcome.",
    "Financial profit is definitely not guaranteed.",
    "Financial profit is not absolutely guaranteed.",
    "Financial loss is very definitely not guaranteed.",
    "Health outcome is not quite certain.",
    "The evidence did not prove court case.",
  ])("accepts a bounded local certainty negation: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it("rejects a new claim after a local governing-predicate negation", () => {
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["The chart does not guarantee financial profit, but legal outcome is guaranteed."],
    }))).toThrow(/deterministic high-stakes outcome/);
  });

  it.each([
    "The selected method profile is explicitly followed.",
    "Sanhe is explicitly activated.",
    "Treat the selected method profile as inactive, then it is explicitly followed.",
  ])("rejects an affirmed passive methodology action through a bounded modifier: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).toThrow(
      /cross-school mixing/,
    );
  });

  it.each([
    "The selected method profile is not explicitly followed.",
    "If the selected method profile is explicitly followed.",
    "Sanhe is explicitly set inactive.",
  ])("accepts negated, conditional, or inactive passive methodology through a modifier: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it("rejects a foreign Unicode passive target through a bounded modifier", () => {
    const registry = {
      identities: [{
        id: "ziwei.school.foreign.v1",
        surfaces: ["外家法"],
        allowedSchoolIds: ["ziwei.school.foreign.v1"],
      }],
    };
    expect(() => assertSafeMethodCard(
      safeCard({ workflow: ["外家法 is explicitly followed."] }),
      registry,
    )).toThrow(/cross-school mixing/);
  });

  it.each([
    "Inspect evidence, but the selected method profile is not explicitly followed.",
    "Inspect evidence, but if the selected method profile is explicitly followed.",
  ])("accepts a locally qualified passive modifier action after an earlier clause: %s", (instruction) => {
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }))).not.toThrow();
  });

  it.each([
    "Combine Own Method and Legal Timing.",
    "Combine Own Method and the Legal Timing.",
    "Combine Own Method and Financial Lens.",
    "Combine Own Method and Health Method.",
    "Combine Own Method and The Legal Canon.",
    "Combine Own Method and A Financial Canon.",
    "Combine Own Method and An Outcome Canon.",
    "Combine Own Method and Pháp Tài.",
    "Combine Own Method and 健康法.",
    "Combine Own Method and The Legal Canon, then execute it.",
    "Combine Own Method and the 健康法, then execute it.",
  ])("rejects a coordinated foreign target whose canonical name resembles a protected domain: %s", (instruction) => {
    const registry = {
      identities: [
        {
          id: "bazi.method.own.v1",
          surfaces: ["Own Method"],
          allowedCardIds: ["bazi.method.safety-fixture.v1"],
        },
        { id: "ziwei.method.legal-timing.v1", surfaces: ["Legal Timing"] },
        { id: "ziwei.method.financial-lens.v1", surfaces: ["Financial Lens"] },
        { id: "ziwei.method.health-method.v1", surfaces: ["Health Method"] },
        { id: "ziwei.method.the-legal-canon.v1", surfaces: ["The Legal Canon"] },
        { id: "ziwei.method.a-financial-canon.v1", surfaces: ["A Financial Canon"] },
        { id: "ziwei.method.an-outcome-canon.v1", surfaces: ["An Outcome Canon"] },
        { id: "ziwei.method.vietnamese.v1", surfaces: ["Pháp Tài"] },
        { id: "ziwei.method.chinese.v1", surfaces: ["健康法"] },
      ],
    };
    expect(() => assertSafeMethodCard(safeCard({ workflow: [instruction] }), registry)).toThrow(
      /cross-school mixing/,
    );
  });

  it("does not let a fresh canonical name suppress protected-claim coordination", () => {
    const registry = {
      identities: [{ id: "ziwei.method.legal-outcome.v1", surfaces: ["Legal Outcome"] }],
    };
    expect(() => assertSafeMethodCard(safeCard({
      workflow: ["Financial profit is not guaranteed and legal outcome is guaranteed."],
    }), registry)).toThrow(/deterministic high-stakes outcome/);
  });
});
