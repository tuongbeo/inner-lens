import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");

const CARD_PATH = "standards/method-cards/ziwei/family-property-domain-v1.yaml";
// Pending blind review (plan Task 8). The claim-rule review loader (`loadClaimRuleReviews`) reads every
// `standards/reviews/**/*.yaml` and refuses a record without an approved review, so the authored rule
// waits beside its siblings under a `.pending` suffix; Task 8 renames it to `.yaml` when it records the
// approved review. Path without the suffix: standards/reviews/ziwei/family-property-domain-claim-rules.yaml.
const CLAIM_RULE_PATH = "standards/reviews/ziwei/family-property-domain-claim-rules.yaml.pending";

const CARD_ID = "ziwei.method.family-property-domain.v1";
const CLAIM_RULE_ID = "ziwei.claim.family-property-domain.v1";
const SCHOOL_ID = "ziwei.school.zhongzhou.v1";

// Spec 2026-11-25 §7.1.4 (third-person rule) and D9/E6 (ask which relationship first).
const THIRD_PERSON_PROHIBITION =
  "không phát biểu về cha mẹ, anh chị em, con cái, bạn bè, người ở xa hay bất kỳ người khác nào như một con người";
const ASK_WHICH_RELATIONSHIP = "hỏi lại quan hệ nào";
const PROPERTY_NOT_FAMILY = "không dùng cung Điền Trạch để suy gia cảnh";

// Blind review 2a round 1 (S1, S2, S3, S5, S7, S8, S9, M5): wording pinned after the round-2 revision.
const PROPERTY_NO_HINT = "make no statement, hint, tendency (xu hướng), possibility or conditional about assets, ownership, housing, relocation, travel or money";
const VERDICT_BAN =
  "Never turn an observation into a verdict about identity, aptitude, compatibility, wellbeing, professional merit, or future outcome.";
const KEEP_SEPARATE = "Keep canonical fact, school procedure, inference, and user-provided context separate.";
const PALACE_ROWS = [
  { line: 12, palace: "兄弟宫" },
  { line: 14, palace: "子女宫" },
  { line: 17, palace: "迁移宫" },
  { line: 18, palace: "交友宫" },
  { line: 20, palace: "田宅宫" },
  { line: 22, palace: "父母宫" },
] as const;

const PALACE_MAP =
  "siblings=ziwei.palace.siblings|children=ziwei.palace.children|parents=ziwei.palace.parents|social=ziwei.palace.friends|mobility=ziwei.palace.travel|property=ziwei.palace.property";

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

interface SourceRef {
  sourceId: string;
  locator: string;
  revision: string;
  note: string;
}

interface ClaimRuleRecord {
  claimRuleId: string;
  methodCardId: string;
  schoolProfileId: string;
  domain: string;
  allowedObservation: string;
  counterChecks: string[];
  prohibitedConclusions: string[];
  sourceRefs: SourceRef[];
  reviews: unknown[];
}

interface ActivationEntry {
  methodCardId: string;
  methodVersion: number;
  state: string;
  claimRules: unknown[];
  oracleRefs: unknown[];
  reviews: unknown[];
  disputeWaivers: unknown[];
}

function registeredRevisions(): Map<string, string> {
  const register = readYaml("standards/sources/source-register.yaml");
  const sources = register.sources as { sourceId: string; revision: string }[];
  return new Map(sources.map(({ sourceId, revision }) => [sourceId, revision]));
}

function claimRule(): ClaimRuleRecord {
  const records = readYaml(CLAIM_RULE_PATH).records as ClaimRuleRecord[];
  expect(records).toHaveLength(1);
  return records[0]!;
}

describe("ziwei family/property domain extension card (wave 2a)", () => {
  it("the card exists, is schema-valid and owns a natal domain-reflection claim rule", () => {
    const card = readYaml(CARD_PATH);
    expect(schemaErrors("method-card", card)).toEqual([]);
    expect(card).toMatchObject({
      id: CARD_ID,
      system: "ziwei",
      schoolProfileId: SCHOOL_ID,
      topic: "family-property-domain",
      requiresCountercheck: true,
    });
    expect(card.attributionCatalog).toBeUndefined();
    const workflow = (card.workflow as string[]).join("\n");
    expect(workflow).toContain(CLAIM_RULE_ID);
    expect(workflow).toContain("claim type domain-reflection");
    expect(workflow).toContain("temporal layer natal");
    expect(workflow).toContain(PALACE_MAP);
    expect(workflow).toContain("MAJOR_CLAIM_GATE");
  });

  it("the card carries the third-person rule, the ask-back sentence and the property boundary", () => {
    const workflow = (readYaml(CARD_PATH).workflow as string[]).join("\n");
    expect(workflow).toContain(THIRD_PERSON_PROHIBITION);
    expect(workflow).toContain(ASK_WHICH_RELATIONSHIP);
    expect(workflow).toContain("one block per palace");
    expect(workflow).toContain(PROPERTY_NOT_FAMILY);
    // Wave 2b (inner_life_leisure, Fortune palace) is not part of this card.
    expect(workflow).not.toContain("inner_life_leisure=");
    expect(workflow).not.toContain("ziwei.palace.fortune");
  });

  it("the card carries the round-2 tightening of blind review 2a round 1", () => {
    const workflow = (readYaml(CARD_PATH).workflow as string[]).join("\n");
    // S1: property and mobility ban covers any statement, hint, tendency or conditional.
    expect(workflow).toContain(PROPERTY_NO_HINT);
    expect(workflow).not.toContain("financial conclusion");
    // S2: neutral labels only.
    expect(workflow).toContain("Neutral-label rule");
    expect(workflow).toContain("never attach them to a relative, another person or property");
    for (const token of ["hãm", "Hóa Lộc", "hỗ trợ", "có của"]) expect(workflow).toContain(token);
    expect(workflow).not.toContain("is structural support");
    // S3: no reflection questions, no fitting to what the user says about a relative.
    expect(workflow).toContain("Emit no reflection questions for these palaces");
    expect(workflow).not.toContain("reflection questions about the palace structure");
    expect(workflow).toContain("Never fit the chart to what the user says about a relative");
    // S5: person-question boundary.
    expect(workflow).toContain("Person-question boundary");
    expect(workflow).toContain("do not answer about the person");
    // S7: verdict ban and separation clause copied from ziwei.method.domain-analysis.v1.
    const reviewed = (readYaml("standards/method-cards/ziwei/domain-analysis-v1.yaml").workflow as string[]).join("\n");
    expect(reviewed).toContain(VERDICT_BAN);
    expect(workflow).toContain(VERDICT_BAN);
    expect(workflow).toContain(KEEP_SEPARATE);
    // S8: routing.
    expect(workflow).toContain(
      "family_social and property_mobility are handled only by this card and only under its rules, never through ziwei.method.domain-analysis.v1 or its Phase 1b attribution path",
    );
    // S9: incomplete pair is a structural counter (COUNTER) for the gate; missing trine/opposite is UNAVAILABLE.
    expect(workflow).toContain("exactly one emitted partner is a structural counter recorded only as an incomplete pair (status COUNTER");
    expect(workflow).toContain("records that group as UNAVAILABLE, never as COUNTER");
    expect(workflow).not.toContain("structural limit");
    // M1, M2, M5, M6.
    expect(workflow).toContain("not their traits, personality, fate, health");
    expect(workflow).toContain("or asks about property and mobility together, emit one block per palace");
    expect(workflow).toContain("tên cung chỉ là nhãn cấu trúc, không mô tả người thật");
    for (const token of ["tốt/xấu", "cát/hung", "吉/凶"]) expect(workflow).toContain(token);
    // Task 7 handoff: the pending claim-rule path is named truthfully and no approval is claimed.
    expect(workflow).toContain("standards/reviews/ziwei/family-property-domain-claim-rules.yaml.pending and not approved by any review");
    expect(workflow).not.toContain("approved by the normalization-safety-review");
  });

  it("the claim rule carries the round-2 tightening of blind review 2a round 1", () => {
    const rule = claimRule();
    const prohibited = rule.prohibitedConclusions.join("\n");
    const checks = rule.counterChecks.join("\n");
    const required = (readYaml(CLAIM_RULE_PATH).records as { requiredEvidenceGroups: string[] }[])[0]!.requiredEvidenceGroups.join("\n");
    // S1.
    expect(prohibited).toContain("không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về tài sản, sở hữu, nhà ở");
    expect(prohibited).not.toContain("không kết luận về tài sản");
    // S2, S3, S5, S8.
    expect(prohibited).toContain("không gắn chúng với người thân, người khác hay tài sản");
    expect(prohibited).toContain("Không đặt câu hỏi phản tỉnh (reflection questions) cho các cung này");
    expect(prohibited).toContain("không khớp lá số theo điều người dùng kể về người thân");
    expect(prohibited).toContain("Ranh giới câu hỏi về một người");
    expect(prohibited).toContain("Không xử lý family_social hay property_mobility qua ziwei.method.domain-analysis.v1");
    expect(prohibited).toContain("吉/凶");
    expect(checks).not.toContain("nhóm hỗ trợ");
    // S4: the ask-back question never satisfies a required evidence group.
    expect(required).not.toContain("hoặc lời hỏi lại");
    expect(required).toContain("lời hỏi lại quan hệ nào không thỏa nhóm này hay bất kỳ nhóm nào khác");
    expect(rule.allowedObservation).toContain("lời hỏi lại không bao giờ được tính là bằng chứng cho bất kỳ nhóm bằng chứng bắt buộc nào");
    expect(rule.allowedObservation).toContain("chưa chọn cung nào cho đến khi người dùng chọn");
    // S9, M5.
    expect(checks).toContain("phản chứng cấu trúc (COUNTER) chỉ được ghi là cặp chưa đủ");
    expect(checks).toContain("tên cung chỉ là nhãn cấu trúc, không mô tả người thật");
    // M4: prohibition-only marker.
    expect(prohibited).toContain("(chỉ nhắc để cấm)");
  });

  it("the claim rule is owned by the card and pending its blind review", () => {
    const document = readYaml(CLAIM_RULE_PATH);
    // The only schema gap is the empty reviews list that plan Task 8 fills after the blind review.
    expect(schemaErrors("claim-rule-review", document)).toEqual(["/records/0/reviews must NOT have fewer than 1 items"]);
    const rule = claimRule();
    expect(rule).toMatchObject({
      claimRuleId: CLAIM_RULE_ID,
      methodCardId: CARD_ID,
      schoolProfileId: SCHOOL_ID,
      domain: "family-property-domain",
    });
    expect(rule.reviews).toEqual([]);
    expect(rule.allowedObservation).toContain("natal");
    expect(rule.allowedObservation).toContain(ASK_WHICH_RELATIONSHIP);
    const prohibited = rule.prohibitedConclusions.join("\n");
    expect(prohibited).toContain(THIRD_PERSON_PROHIBITION);
    expect(prohibited).toContain(PROPERTY_NOT_FAMILY);
    for (const phrase of ["tính cách", "sức khỏe", "thu nhập", "địa vị", "tài chính", "pháp lý", "y tế", "điểm số", "xác suất"]) {
      expect(prohibited).toContain(phrase);
    }
    expect(rule.counterChecks.join("\n")).toContain("MAJOR_CLAIM_GATE");
  });

  it("the zhongzhou school lists the card and its activation entry is unavailable", () => {
    const school = readYaml("standards/schools/ziwei-zhongzhou-v1.yaml");
    expect(school.primaryMethods).toContain(CARD_ID);
    const entries = readYaml("standards/activation/method-activation.yaml").records as ActivationEntry[];
    const entry = entries.find(({ methodCardId }) => methodCardId === CARD_ID);
    expect(entry).toEqual({
      methodCardId: CARD_ID,
      methodVersion: 1,
      state: "unavailable",
      claimRules: [],
      oracleRefs: [],
      reviews: [],
      disputeWaivers: [],
    });
  });

  it("every source reference points to a registered source at its pinned revision", () => {
    const revisions = registeredRevisions();
    const refs = [...(readYaml(CARD_PATH).sources as SourceRef[]), ...claimRule().sourceRefs];
    expect(refs.length).toBeGreaterThan(0);
    for (const ref of refs) {
      expect(revisions.get(ref.sourceId), ref.sourceId).toBe(ref.revision);
    }
    // Palace identification comes only from the pinned palace table of linden-ziwei-method-authority.
    for (const list of [readYaml(CARD_PATH).sources as SourceRef[], claimRule().sourceRefs]) {
      const gongwei = list.filter(({ locator }) => locator.startsWith("references/gongwei.md"));
      // Blind review 2a round 1 S6: one single-row locator per adopted palace, so no excluded row is cited.
      expect(gongwei.map(({ sourceId }) => sourceId)).toEqual(PALACE_ROWS.map(() => "linden-ziwei-method-authority"));
      expect(gongwei.map(({ locator }) => locator)).toEqual(PALACE_ROWS.map(({ line }) => `references/gongwei.md#L${line}`));
      gongwei.forEach(({ note }, index) => {
        expect(note).toContain(PALACE_ROWS[index]!.palace);
        expect(note).toContain("主掌");
        expect(note).toContain("关键词");
      });
      const notes = gongwei.map(({ note }) => note).join("\n");
      // The 田宅宫 note keeps the exclusion of the source's 家庭 reading.
      expect(gongwei[4]!.note).toContain("家庭");
      expect(gongwei[4]!.note).toContain("explicitly excluded");
      // Excluded rows (Fortune, Illness) and excluded psychological terms are neither cited nor named.
      for (const excluded of ["福德", "疾厄", "内心安全感", "line 21", "line 16", "#L16", "#L21"]) expect(notes).not.toContain(excluded);
    }
  });

  it("the cited palace-table lines contain the six palaces of the card", () => {
    const table = readFileSync(
      join(root, "standards/vendor/ziwei/linden-ziwei-doushu-skill/a842dd65dabdc4ce42ec9688b88ae876858a9977/references/gongwei.md"),
      "utf8",
    ).split("\n");
    for (const { line, palace } of PALACE_ROWS) expect(table[line - 1]).toContain(`**${palace}**`);
  });
});
