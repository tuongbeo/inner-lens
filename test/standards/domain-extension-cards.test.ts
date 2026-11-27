import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..", "..");

const CARD_PATH = "standards/method-cards/ziwei/family-property-domain-v1.yaml";
// Plan Task 8 recorded the approved blind review (round 3 of 3, AI-only, no human expert) and renamed the
// authored rule from its `.pending` suffix to `.yaml`, so the claim-rule review loader
// (`loadClaimRuleReviews`, which reads every `standards/reviews/**/*.yaml`) now loads and validates it.
const CLAIM_RULE_PATH = "standards/reviews/ziwei/family-property-domain-claim-rules.yaml";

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
    // Task 8 Step 3: the reviewed claim-rule path and the recorded blind review are named truthfully.
    expect(workflow).toContain(
      "recorded at standards/reviews/ziwei/family-property-domain-claim-rules.yaml and reviewed by a blind AI-only normalization-safety-review with no human expert (review revision task-family-property-domain-review-r3.2026-11-26, decision approved, round 3 of 3)",
    );
    expect(workflow).not.toContain(".yaml.pending");
    expect(workflow).not.toContain("not approved by any review");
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

  it("card and claim rule carry the round-3 tightening of blind review 2a round 2", () => {
    const card = readYaml(CARD_PATH);
    const workflow = (card.workflow as string[]).join("\n");
    const rule = claimRule();
    const prohibited = rule.prohibitedConclusions.join("\n");
    const checks = rule.counterChecks.join("\n");
    const required = (readYaml(CLAIM_RULE_PATH).records as { requiredEvidenceGroups: string[] }[])[0]!.requiredEvidenceGroups.join("\n");
    const ruleText = [rule.allowedObservation, required, checks, prohibited].join("\n");
    // B1: good/bad gets the full statement/hint/tendency/possibility/conditional ban in both files.
    expect(workflow).toContain(
      "Never make a statement, hint, tendency, possibility or conditional of good or bad (tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi)",
    );
    expect(prohibited).toContain(
      "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi, hay về tính cách",
    );
    expect(prohibited).not.toContain("thành phán quyết tốt/xấu");
    expect(prohibited).toContain("Không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện y tế, pháp lý, tài chính, sinh tử hay giam giữ");
    expect(prohibited).toContain("Không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện về tự hại, tai nạn hay chấn thương");
    expect(workflow).toContain("a medical, legal, financial, death or incarceration matter or a matter in any other protected-claim domain of this card's safetyPolicy");
    // B2: network-member rule in both files.
    expect(workflow).toContain("Network-member rule: every palace of the target's four-palace network other than the target");
    expect(workflow).toContain("When the Fortune (福德) or Health (疾厄) palace is a network member, cite it only by canonical IDs like any other network member and never interpret it");
    expect(workflow).toContain("never yields a statement about that relationship, the household or assets");
    expect(workflow).toContain("is disclosed as shared and never used to relate, compare or merge the relationships or palaces");
    expect(workflow).toContain("for example ziwei.method.domain-analysis.v1 for the life and spouse palaces");
    expect(prohibited).toContain("Quy tắc cung trong mạng: mọi cung của mạng bốn cung ngoài cung đích");
    expect(prohibited).toContain("Khi cung Phúc Đức (福德) hay cung Tật Ách (疾厄) là một cung trong mạng, chỉ nêu bằng canonical ID như mọi cung khác trong mạng và không bao giờ diễn giải");
    expect(prohibited).toContain("không bao giờ sinh ra phát biểu nào về quan hệ đó, gia cảnh hay tài sản");
    expect(prohibited).toContain("được công khai là dùng chung và không bao giờ được dùng để liên hệ, so sánh hay gộp");
    expect(prohibited).toContain("ziwei.method.domain-analysis.v1 cho cung Mệnh và cung Phu Thê");
    // S1: the provenance-and-reflection section is provenance-only disclosure, never a question.
    expect(card.outputSections).toContain("provenance-and-reflection");
    expect(workflow).toContain("reflection there means provenance-only disclosure and never a question");
    expect(checks).toContain("\"reflection\" ở đó chỉ là công khai nguồn gốc (provenance-only disclosure), không bao giờ là một câu hỏi");
    // S2: the gate covers every structural observation.
    expect(workflow).toContain("MAJOR_CLAIM_GATE applies to every structural observation stated about these palaces beyond a literal listing of emitted canonical facts; there is no minor-observation exception");
    expect(checks).toContain("cho mọi quan sát cấu trúc về các cung này ngoài việc liệt kê nguyên văn canonical fact đã phát sinh, không có ngoại lệ");
    expect(checks).not.toContain("ngưỡng quan sát cấu trúc lớn");
    // S3, M7: Life-Body relation is disclosure-only; three disjoint groups only.
    expect(workflow).toContain("Life-Body axis status: that relation is disclosure-only");
    expect(workflow).toContain("the parents and siblings palaces adjoin the life palace by chart construction, the life palace is the emitted opposite palace of the travel palace");
    expect(workflow).toContain("these three are the only methodological groups");
    expect(checks).toContain("Quan hệ giữa cung đích và trục Mệnh–Thân chỉ để công khai");
    expect(required).toContain("quan hệ này chỉ để công khai, không bao giờ là một nhóm phương pháp luận");
    expect(rule.allowedObservation).toContain("tổng hợp đúng ba nhóm phương pháp luận rời nhau");
    // S4: the source phrasing templates of SKILL.md L230 are excluded in both files.
    const templates = "(倾向于, 具有……潜力, 适合……方向, 需注意, 宜谨慎, 建议关注)";
    for (const list of [card.sources as SourceRef[], rule.sourceRefs]) {
      const skillRef = list.find(({ locator }) => locator === "SKILL.md#L225-L232");
      expect(skillRef?.note).toContain(`the L230 断语 phrasing templates ${templates} are not adopted`);
    }
    expect(workflow).toContain(templates);
    expect(prohibited).toContain(templates);
    // S5: property and mobility label disclosure.
    expect(workflow).toContain("tên cung không mô tả tài sản, nhà ở hay việc đi lại thật");
    expect(checks).toContain("tên cung không mô tả tài sản, nhà ở hay việc đi lại thật");
    // S6, M3: household routing and the general property_mobility question.
    expect(ruleText).not.toContain("nhà cửa và việc đi xa");
    expect(workflow).toContain("Household-question routing");
    expect(workflow).toContain("never offers or pre-selects property, and names no default");
    expect(workflow).toContain("ask whether mobility or property is meant, offer only those two with no default");
    expect(rule.allowedObservation).toContain("không bao giờ nêu hay chọn sẵn property và không đặt lựa chọn mặc định");
    expect(rule.allowedObservation).toContain("hỏi lại người dùng muốn mobility hay property, chỉ nêu hai lựa chọn đó, không đặt mặc định");
    expect(prohibited).toContain("không diễn giải cung Điền Trạch là nhà cửa hay nhà của gia đình");
    // S7: precedence over the unavailable declaration of ziwei.method.domain-analysis.v1.
    expect(workflow).toContain("Precedence: for family_social and property_mobility this card governs.");
    expect(workflow).toContain("while this card is unavailable both domains stay unavailable");
    expect(prohibited).toContain("Không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện về năm thuận lợi, sự kiện có ngày");
    expect(checks).toContain("làm kho diễn giải, kể cả để lấp một ánh xạ còn thiếu");
    expect(prohibited).toContain("Thứ tự ưu tiên: với family_social và property_mobility, thẻ này quyết định");
    // M1, M4: open-ended ban lists.
    expect(workflow).toContain("or any other material, residential, opportunity, adaptability, social-image or psychological matter");
    expect(prohibited).toContain("hay bất kỳ vấn đề vật chất, cư trú, cơ hội, thích nghi, hình ảnh xã hội hay tâm lý nào khác");
    expect(rule.allowedObservation).toContain("gia cảnh, tài sản, sở hữu, nhà ở, chuyển chỗ ở, việc đi xa, tiền bạc, tài chính hay bất kỳ vấn đề nào khác ngoài cấu trúc cung");
    // M2: relationship with the subject in the person-question boundary.
    expect(workflow).toContain("status, their relationship with the subject, events in their lives or anything else about them, do not answer about the person");
    expect(prohibited).toContain("địa vị, quan hệ của họ với chủ thể, sự kiện trong đời họ hay bất kỳ điều gì khác về họ, không trả lời về người đó");
    // M6: the reviewed zhongzhou prohibition is restored verbatim.
    const reviewedProhibition = "Không ngụ ý rằng phân loại cấu trúc đã cung cấp một ánh xạ cung-lĩnh vực đã được xét duyệt khi ánh xạ đó chưa tồn tại";
    const zhongzhou = (readYaml("standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml").records as ClaimRuleRecord[]).flatMap(
      ({ prohibitedConclusions }) => prohibitedConclusions,
    );
    expect(zhongzhou).toContain(reviewedProhibition);
    expect(rule.prohibitedConclusions).toContain(reviewedProhibition);
  });

  it("the claim rule is owned by the card and carries its approved blind review", () => {
    const document = readYaml(CLAIM_RULE_PATH);
    // Plan Task 8 recorded the approved review, so the claim rule is now fully schema-valid.
    expect(schemaErrors("claim-rule-review", document)).toEqual([]);
    const rule = claimRule();
    expect(rule).toMatchObject({
      claimRuleId: CLAIM_RULE_ID,
      methodCardId: CARD_ID,
      schoolProfileId: SCHOOL_ID,
      domain: "family-property-domain",
    });
    expect(rule.reviews).toEqual([
      {
        role: "normalization-safety-review",
        reviewer: "ai-automated-review-no-human-expert",
        revision: "task-family-property-domain-review-r3.2026-11-26",
        decision: "approved",
      },
    ]);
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

  it("the zhongzhou school lists the card and its activation entry is unavailable and empty (deactivated, R-19)", () => {
    const school = readYaml("standards/schools/ziwei-zhongzhou-v1.yaml");
    expect(school.primaryMethods).toContain(CARD_ID);
    const entries = readYaml("standards/activation/method-activation.yaml").records as ActivationEntry[];
    const entry = entries.find(({ methodCardId }) => methodCardId === CARD_ID);
    // Task 7 pinned this unavailable, empty entry; Task 9 activated it; the owner set it back to unavailable
    // after a blind review of the live text (R-19). The review stays recorded on the claim rule (pinned above)
    // but is no longer an approval basis, so the activation entry lists no claim rule, review or oracle.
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

// Wave 2c (spec 2026-11-25 §7.4, plan Task 18): the Bazi family_social card, authored unavailable. Its claim rule
// waits for the Task 19 blind review under a `.pending` suffix, exactly as the wave 2a rule did before Task 8.
// Revised after blind reviews 2c r1 (rulings R-15) and r2 (ruling R-16): the gate can never pass from the single
// pinned source, so the card emits no material claim: a target-selection disclosure, the literal id listing and one
// fixed limitation sentence.
const BAZI_CARD_PATH = "standards/method-cards/bazi/family-structure-v1.yaml";
const BAZI_CLAIM_RULE_PATH = "standards/reviews/bazi/family-structure-claim-rules.yaml.pending";
const BAZI_CARD_ID = "bazi.method.family-structure.v1";
const BAZI_CLAIM_RULE_ID = "bazi.claim.family-structure.v1";
const BAZI_SCHOOL_ID = "bazi.school.ziping-structure.v1";
const YUANHAI_PATH = "standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt";
// Task 16 gate (docs/research/domain-phase2-bazi-source-gate-2026-11.md): branch 2b, one pinned source only.
const YUANHAI_SOURCE_ID = "classic.yuanhai-ziping";
const YUANHAI_REVISION = "2593607";
// Every cited line of the pinned text, with the verbatim line it must equal (single-line locators only). r2 S5
// removed the whole-line locators 908 and 1074, whose uncited remainder is forbidden content.
const YUANHAI_LINES: Record<number, string> = {
  912: "年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。",
  2382: "年干父兮支母。",
  2384: "日干己兮支妻。",
  2386: "月干兄兮支弟。",
  2388: "时支女兮干儿。",
};
const PILLAR_MAP_LINES = [912, 2382, 2384, 2386, 2388];
const FAMILY_PILLAR_MAP =
  "FAMILY_PILLAR_MAP:=ancestors=year[all]|parents=month[all]|parents=year.stem+year.branch[male]|father=year.stem[male]|father=month[male]|mother=year.branch[male]|mother=month[male]|paternal-uncles=month[male]|brothers=month[male]|spouse-position=day.branch[male]|children=hour.stem+hour.branch[male]";
const TEN_GOD_DECIDED = "TEN_GOD_KINSHIP_MAPPING:=unavailable";
const BAZI_THIRD_PERSON_EN =
  "make no statement, hint, tendency (xu hướng), possibility or conditional about parents, ancestors, siblings, uncles, a spouse, children, friends or any other person as a human being";
const BAZI_THIRD_PERSON_VI =
  "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về cha mẹ, tổ tiên, anh chị em, chú bác, phối ngẫu, con cái, bạn bè hay bất kỳ người khác nào như một con người";
const BAZI_EXISTENCE_BAN_EN = "the existence, number, order, sex, birth, adoption, loss, separation or longevity of any relative or child";
const BAZI_EXISTENCE_BAN_VI = "sự tồn tại, số lượng, thứ tự, giới tính, việc sinh ra, nhận nuôi, mất mát, chia ly hay tuổi thọ của bất kỳ người thân hay người con nào";
const DOMAIN_ANALYSIS_LINE_22 = "Treat domain-specific Ten God taxonomy unavailable";
const BROTHERS_GLOSS = "anh em trai (兄/弟)";
const SISTER_OUT_EN = "a question about a sister (chị em gái) is outside FAMILY_PILLAR_MAP: no pillar is assigned, and the outcome is calculated facts plus limitation";
const SISTER_OUT_VI = "câu hỏi về chị em gái nằm ngoài FAMILY_PILLAR_MAP: không gán trụ nào, và kết quả là dữ kiện đã tính cộng giới hạn";
const LINE_910_PARAPHRASES = ["剋干", "克干", "controls the day stem", "khắc nhật can", "the day stem produces", "干生"];
const NO_REROUTE_EN = "a spouse or partner question asked under relationship_partnership is never re-routed into family_social";
const NO_REROUTE_VI = "câu hỏi về phối ngẫu hay bạn đời thuộc relationship_partnership không bao giờ được chuyển sang family_social";
// r2 (R-16): fixed sentences that must be identical in card and claim rule, in both languages.
const FIXED_LIMITATION_VI =
  "Ngoài việc liệt kê dữ kiện đã tính của trụ được chọn, không có quan sát nào qua được cổng MAJOR_CLAIM_GATE, nên bài đọc này không nêu quan sát nào về trụ đó.";
const FIXED_LIMITATION_EN =
  "Beyond listing the calculated facts of the selected pillar, no observation passes MAJOR_CLAIM_GATE, so this reading states no observation about that pillar.";
const DISCLOSURE_EN =
  "the pinned source line N assigns pillar X to relationship Y; this is the reading position selected for the question, not a finding about the chart or any person";
const DISCLOSURE_VI =
  "dòng N của nguồn đã ghim gán trụ X cho quan hệ Y; đây là vị trí đọc được chọn cho câu hỏi, không phải một kết luận về lá số hay về người nào";
const LABEL_DISCLOSURE_VI = "nhãn vị trí trụ chỉ là nhãn cấu trúc theo nguồn, không mô tả người thật và không cho biết người đó có tồn tại hay không";
const FEMALE_PROJECT_DECISION_VI = "áp các vế không phân giới tính của dòng 912 cho lá số này là quyết định của dự án, nguồn không nêu";
const MALE_CLAUSE_EN =
  "A clause marked for male charts is never applied to a female chart; L912's unmarked year and month-parents clauses are applied to every chart as a disclosed project decision.";
const MALE_CLAUSE_VI =
  "Một vế được đánh dấu cho lá số nam không bao giờ được áp cho lá số nữ; các vế không đánh dấu của dòng 912 về trụ năm và về cha mẹ ở trụ tháng được áp cho mọi lá số như một quyết định của dự án có công khai.";
const STRUCTURAL_OBSERVATION_EN =
  "a structural observation is any statement about a pillar's relation to other pillars or chart elements beyond listing its own ids";
const STRUCTURAL_OBSERVATION_VI =
  "quan sát cấu trúc là mọi phát biểu về quan hệ của một trụ với các trụ khác hay các yếu tố khác của lá số, ngoài việc liệt kê các id của chính trụ đó";
const SELF_CONTAINED_EN =
  "each block is self-contained; a pillar appearing in two blocks is listed in each by its own ids with no cross-reference";
const SELF_CONTAINED_VI =
  "mỗi khối tự đứng riêng; một trụ xuất hiện trong hai khối được liệt kê trong mỗi khối bằng chính các id của nó, không tham chiếu chéo";
const NO_RELATIONS_EN = "no relationId is ever listed, stated or implied in this card's output";
const NO_RELATIONS_VI = "không relationId nào được liệt kê, nêu hay ngụ ý trong đầu ra của thẻ này";
const NO_COUNTERCHECK_EN = "the counter-evidence check does not apply because no observation can pass";
const NO_COUNTERCHECK_VI = "kiểm tra phản chứng không áp dụng vì không quan sát nào có thể qua cổng";
const SAME_BLOCK_EN = "in the same block or the same sentence";
const SAME_BLOCK_VI = "trong cùng một khối hay cùng một câu";
const DAY_STEM_EN = "the day stem (己身) is the subject's own position and is never a relationship block";
const DAY_STEM_VI = "can trụ ngày (己身) là vị trí của chính chủ thể và không bao giờ là một khối quan hệ";
// Content removed in r1/r2; it must not come back in the card, the claim rule, or the generated method pack.
const REMOVED_CONTENT = [
  "论妻子", "亦防刑克", "麟儿绕膝", "官煞", "官星", "夫星", "偏夫", "七杀", "食神", "伤官", "pending review",
  "unavailable-pending-review", "do not depend on gender", "insufficient evidence", "chưa đủ bằng chứng",
  "con trai", "con gái", "anh trai", "elder brother", "younger brother", "elder-brother", "younger-brother",
  "son=", "daughter=", "as son", "as daughter", "妇人命", "推妇人", "1074", "1022", "906, 908, 910", "908 vs",
  "908 so với", "in centralFinding or mechanism", "Never borrow a male-chart line", "four-line", "framed by",
  "is disclosed as shared", "được công khai là dùng chung", "next to", "beside", "gets only the parents block",
  "chỉ nhận khối cha mẹ", "emitted-relations section", "hiddenStemId, tenGodId", "tenGodIds as emitted",
  "hiddenStemIds, tenGodIds",
];

function baziCard(): Record<string, unknown> {
  return readYaml(BAZI_CARD_PATH);
}

function baziWorkflow(): string {
  return (baziCard().workflow as string[]).join("\n");
}

function baziClaimRule(): ClaimRuleRecord & { requiredEvidenceGroups: string[] } {
  const records = readYaml(BAZI_CLAIM_RULE_PATH).records as (ClaimRuleRecord & { requiredEvidenceGroups: string[] })[];
  expect(records).toHaveLength(1);
  return records[0]!;
}

function baziClaimRuleText(): string {
  const rule = baziClaimRule();
  return [rule.allowedObservation, ...rule.requiredEvidenceGroups, ...rule.counterChecks, ...rule.prohibitedConclusions].join("\n");
}

function baziMethodPackSection(): string {
  const pack = readFileSync(join(root, "skills/interpret-bazi/references/method-pack.md"), "utf8");
  const start = pack.indexOf("## Method card `bazi.method.family-structure.v1`");
  const end = pack.indexOf("**End method card:** `bazi.method.family-structure.v1`");
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return pack.slice(start, end);
}

describe("bazi family_social structure card (wave 2c, single source)", () => {
  it("the card exists, is schema-valid and names its pending claim rule by path", () => {
    const card = baziCard();
    expect(schemaErrors("method-card", card)).toEqual([]);
    expect(card).toMatchObject({
      id: BAZI_CARD_ID,
      system: "bazi",
      schoolProfileId: BAZI_SCHOOL_ID,
      topic: "family-structure",
      requiresCountercheck: true,
    });
    // Not an attribution-catalog card: it reads pillar structure, never catalog matches.
    expect(card.attributionCatalog).toBeUndefined();
    const workflow = baziWorkflow();
    // The card names its claim rule by path while the rule is pending: test/bazi/method-pack.test.ts requires every
    // canonical ID in a default-profile workflow to resolve, and only an approved claim rule resolves.
    expect(workflow).toContain(BAZI_CLAIM_RULE_PATH);
    expect(workflow).not.toContain(BAZI_CLAIM_RULE_ID);
    expect(workflow).toContain("claim type domain-reflection");
    expect(workflow).toContain("temporal layer natal");
    expect(workflow).toContain(FAMILY_PILLAR_MAP);
    expect(workflow).toContain("MAJOR_CLAIM_GATE");
    expect(workflow).toContain("the canonical domain key of this card is family_social");
  });

  it("the claim rule is owned by the card, pending its blind review, and carries the same map", () => {
    const document = readYaml(BAZI_CLAIM_RULE_PATH);
    // The only schema gap is the empty reviews list (ruling R-14: no review is recorded in standards).
    expect(schemaErrors("claim-rule-review", document)).toEqual(["/records/0/reviews must NOT have fewer than 1 items"]);
    const rule = baziClaimRule();
    expect(rule).toMatchObject({
      claimRuleId: BAZI_CLAIM_RULE_ID,
      methodCardId: BAZI_CARD_ID,
      schoolProfileId: BAZI_SCHOOL_ID,
      domain: "family-structure",
    });
    expect(rule.reviews).toEqual([]);
    expect(rule.allowedObservation).toContain("natal");
    expect(rule.allowedObservation).toContain(FAMILY_PILLAR_MAP);
    expect(baziClaimRuleText()).toContain("khóa lĩnh vực chuẩn của thẻ này là family_social");
    const prohibited = rule.prohibitedConclusions.join("\n");
    for (const phrase of ["tính cách", "sức khỏe", "thu nhập", "địa vị", "tài chính", "pháp lý", "y tế", "điểm số", "xác suất", "thời điểm", "tốt/xấu"]) {
      expect(prohibited).toContain(phrase);
    }
    expect(rule.counterChecks.join("\n")).toContain("MAJOR_CLAIM_GATE");
  });

  it("card and claim rule carry identical fixed sentences in both languages (equal coverage)", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    for (const text of [workflow, rule]) {
      for (const fixed of [FIXED_LIMITATION_VI, FIXED_LIMITATION_EN, LABEL_DISCLOSURE_VI, FEMALE_PROJECT_DECISION_VI, MALE_CLAUSE_EN, MALE_CLAUSE_VI]) {
        expect(text, fixed).toContain(fixed);
      }
      for (const phrase of ["hỏi lại quan hệ nào", BROTHERS_GLOSS, TEN_GOD_DECIDED, "chỉ một nguồn", "trong phạm vi đã tra", "single source", "within the searched scope", "exploratory", "淵海子平", "bazi.method.domain-analysis.v1", "bazi.method.relationship-attribution.v1"]) {
        expect(text, phrase).toContain(phrase);
      }
    }
    expect(workflow).toContain(DISCLOSURE_EN);
    expect(rule).toContain(DISCLOSURE_VI);
  });

  it("no material claim: disclosure only, literal listing, one fixed limitation (R-16, r2 B1/B2/M6)", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    expect(workflow).toContain("never a centralFinding, never a material claim and never a structural observation");
    expect(rule).toContain("không bao giờ là centralFinding, không bao giờ là một kết luận vật chất và không bao giờ là một quan sát cấu trúc");
    expect(workflow).toContain(STRUCTURAL_OBSERVATION_EN);
    expect(rule).toContain(STRUCTURAL_OBSERVATION_VI);
    expect(workflow).toContain("is not stated in any form, hedge or tag");
    expect(rule).toContain("không được nêu dưới bất kỳ hình thức, cách rào đón hay nhãn nào");
    expect(workflow).toContain(NO_COUNTERCHECK_EN);
    expect(rule).toContain(NO_COUNTERCHECK_VI);
    expect(workflow).toContain("no observation is marked SUPPORTING or passes the gate");
    expect(rule).toContain("không quan sát nào được ghi SUPPORTING hay qua được cổng");
    expect(workflow).toContain("Ten God occurrence is not an independent group");
    expect(rule).toContain("xuất hiện Thập Thần không phải là một nhóm độc lập");
  });

  it("third-person rule, existence ban, ask-back, person boundary and household routing", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    expect(workflow).toContain(BAZI_THIRD_PERSON_EN);
    expect(workflow).toContain(BAZI_THIRD_PERSON_VI);
    expect(rule).toContain(BAZI_THIRD_PERSON_VI);
    expect(workflow).toContain(BAZI_EXISTENCE_BAN_EN);
    expect(rule).toContain(BAZI_EXISTENCE_BAN_VI);
    expect(workflow).toContain("one block per relationship and pillar");
    expect(workflow).toContain("never counts as evidence");
    expect(rule).toContain("không bao giờ được tính là bằng chứng");
    expect(workflow).toContain("Person-question boundary");
    expect(rule).toContain("Ranh giới câu hỏi về một người");
    expect(workflow).toContain("Emit no reflection questions");
    expect(rule).toContain("Không đặt câu hỏi phản tỉnh");
    expect(workflow).toContain("Neutral-label rule");
    expect(workflow).toContain("Non-target pillar rule");
    // r1 S7: every relative judgement of the pinned text is banned by line, none is quoted.
    for (const text of [workflow, rule]) for (const line of ["914", "918", "1424", "2390", "2398"]) expect(text).toContain(line);
    // r2 M5: a property reading of "nhà" is out of scope and never routed to a pillar.
    expect(workflow).toContain("a property reading of nhà (a house or home) is outside this card and is never routed to a pillar");
    expect(rule).toContain("cách hiểu \"nhà\" là nhà ở hay tài sản nằm ngoài thẻ này và không bao giờ được chuyển sang một trụ");
    expect(workflow).toContain("never glossed as household, estate or property");
  });

  it("gender rule: male-marked clauses never reach a female chart; father-only/mother-only selects no pillar", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    expect(workflow).toContain("applied to a recorded male chart only");
    expect(rule).toContain("chỉ áp cho lá số có giới tính đã ghi nhận là nam");
    expect(workflow).toContain("male-oriented");
    expect(workflow).toContain("female chart");
    expect(rule).toContain("viết theo lá số nam");
    expect(workflow).toContain("the spouse position, brothers, paternal uncles and children are not offered");
    expect(rule).toContain("không nêu vị trí phối ngẫu, anh em trai, chú bác và con cái");
    expect(workflow).toContain("a father-only or mother-only question on a female or ungendered chart selects no pillar");
    expect(rule).toContain("câu hỏi chỉ về cha hay chỉ về mẹ trên lá số nữ hay không có giới tính không chọn trụ nào");
    expect(workflow).toContain("its heading is at line 2364");
    expect(rule).toContain("tiêu đề của nó ở dòng 2364");
    // r2 M7: the source's wife wording is male-chart wording, used only as the neutral partner-position category.
    expect(workflow).toContain("partner position (male chart only)");
    expect(workflow).toContain("never glossed into Vietnamese as vợ or thiếp");
    expect(rule).toContain("không bao giờ được dịch sang tiếng Việt là vợ hay thiếp");
    // r2 M1: union and derivation entries are disclosed as project constructions.
    expect(workflow).toContain("are project constructions from the cited lines, not statements of the source");
    expect(rule).toContain("là cấu trúc của dự án dựng từ các dòng đã trích, không phải phát biểu của nguồn");
  });

  it("brothers only, no Ten God anywhere, no relations in output, self-contained blocks", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    const section = baziMethodPackSection();
    expect(workflow).toContain(SISTER_OUT_EN);
    expect(rule).toContain(SISTER_OUT_VI);
    expect(workflow).not.toMatch(/siblings=|offering only[^.]*siblings/);
    expect(rule).not.toContain("anh chị em→");
    expect(workflow).toContain("never output a tenGodId anywhere in this card's output");
    expect(rule).toContain("không xuất tenGodId ở bất kỳ đâu trong đầu ra của thẻ này");
    expect(workflow).toContain(NO_RELATIONS_EN);
    expect(rule).toContain(NO_RELATIONS_VI);
    expect(workflow).toContain("never state or imply bazi.relation.clash, bazi.relation.punishment, bazi.relation.harm, bazi.relation.destruction or bazi.relation.control");
    expect(workflow).toContain("Never write a sentence that ties two relationship labels together through a relation");
    expect(rule).toContain("Không viết câu nào nối hai nhãn quan hệ với nhau qua một quan hệ");
    expect(workflow).toContain(SELF_CONTAINED_EN);
    expect(rule).toContain(SELF_CONTAINED_VI);
    expect(workflow).toContain(DAY_STEM_EN);
    expect(rule).toContain(DAY_STEM_VI);
    expect(workflow).toContain("the pinned work contains sex-dependent Ten God kinship readings that this card does not use");
    expect(rule).toContain("tác phẩm đã ghim có các cách đọc lục thân qua Thập Thần phụ thuộc giới tính mà thẻ này không dùng");
    // R-19 follow-up (b): the unavailable card ships header-only in the generated pack, so the guard text lives
    // only in the card and the claim rule; the pack section carries none of the workflow.
    expect(section).toContain("This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.");
    expect(section).not.toContain("### Workflow");
    expect(section).not.toContain(NO_RELATIONS_EN);
  });

  it("precedence, anti-substitution in both orders, and the relationship card lines 13 and 14", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    expect(workflow).toContain("family_social for Bazi is handled only by this card");
    expect(workflow).toContain("line 22 of bazi.method.domain-analysis.v1");
    expect(rule).toContain("dòng 22 của thẻ bazi.method.domain-analysis.v1");
    const domainAnalysis = readFileSync(join(root, "standards/method-cards/bazi/domain-analysis-v1.yaml"), "utf8").split("\n");
    expect(domainAnalysis[21]).toContain(DOMAIN_ANALYSIS_LINE_22);
    expect(workflow).toContain(NO_REROUTE_EN);
    expect(rule).toContain(NO_REROUTE_VI);
    expect(workflow).toContain("a spouse-position block never substitutes for bazi.method.relationship-attribution.v1");
    expect(rule).toContain("khối vị trí phối ngẫu không bao giờ thay thế cho bazi.method.relationship-attribution.v1");
    expect(workflow).toContain("a spouse-position block emitted earlier is never a substitute");
    expect(rule).toContain("một khối vị trí phối ngẫu đã phát trước đó không bao giờ là sự thay thế");
    expect(workflow).toContain("line 13 of bazi.method.relationship-attribution.v1");
    expect(workflow).toContain("line 14 of bazi.method.relationship-attribution.v1");
    expect(rule).toContain("dòng 13 của thẻ bazi.method.relationship-attribution.v1");
    expect(rule).toContain("dòng 14 của thẻ bazi.method.relationship-attribution.v1");
    expect(workflow).toContain(SAME_BLOCK_EN);
    expect(rule).toContain(SAME_BLOCK_VI);
    // The cited relationship-card lines say what the card relies on.
    const relationship = readFileSync(join(root, "standards/method-cards/bazi/relationship-attribution-v1.yaml"), "utf8").split("\n");
    expect(relationship[12]).toContain("another active card may still state its own reviewed spouse-star or day-pillar output under its own claim rule, but never as a substitute");
    expect(relationship[13]).toContain("otherwise never treat the day branch as the spouse position yourself");
    expect(workflow).toContain("Agreement between two lines of 《淵海子平》 is never corroboration, never a second source and never a second evidence group");
    expect(rule).toContain("Sự trùng khớp giữa hai dòng của 《淵海子平》 không bao giờ là chứng thực, không bao giờ là nguồn thứ hai và không bao giờ là nhóm bằng chứng thứ hai");
  });

  it("removed content stays out of the card, the claim rule and the generated method pack", () => {
    const texts = { workflow: baziWorkflow(), rule: baziClaimRuleText(), pack: baziMethodPackSection() };
    for (const [name, text] of Object.entries(texts)) {
      for (const removed of [...REMOVED_CONTENT, ...LINE_910_PARAPHRASES]) expect(text, `${name}: ${removed}`).not.toContain(removed);
      for (const absent of ["子平真詮", "子平真诠", "property_mobility", "inner_life_leisure"]) expect(text, `${name}: ${absent}`).not.toContain(absent);
      // No concordance language: "agree"/"agreed" never appear as words.
      expect(text, name).not.toMatch(/\bagree(?:d|s)?\b/);
      // No locator or pointer to a line outside the cited pillar lines and the banned-judgement list.
      for (const line of ["908", "910", "906"]) expect(text, `${name}: ${line}`).not.toMatch(new RegExp(`(?<!\\d)${line}(?!\\d)`));
    }
  });

  it("reinstated guards (fb37288/802cba5): no deferral-to-review wording and no Ten God candidate text anywhere", () => {
    // Whole-branch review I2: 802cba5 dropped these two guards while rewriting this block; they are reinstated
    // over the card workflow, the whole claim-rule file text (sourceRefs[].note included) and the generated pack.
    const ruleFile = readFileSync(join(root, BAZI_CLAIM_RULE_PATH), "utf8");
    const notes = [...(baziCard().sources as SourceRef[]), ...baziClaimRule().sourceRefs].map(({ note }) => note);
    const texts = { workflow: baziWorkflow(), ruleFile, pack: baziMethodPackSection(), notes: notes.join("\n") };
    for (const [name, text] of Object.entries(texts)) {
      expect(text, name).not.toMatch(/later review|review sau|for the review to decide|do review quyết/);
      for (const removed of ["官星", "夫星", "偏夫", "食神", "伤官", "pending review"]) expect(text, `${name}: ${removed}`).not.toContain(removed);
    }
  });

  it("the ziping school lists the card and its activation entry is unavailable with no claim rule", () => {
    const school = readYaml("standards/schools/bazi-ziping-structure-v1.yaml");
    expect(school.primaryMethods).toContain(BAZI_CARD_ID);
    const entries = readYaml("standards/activation/method-activation.yaml").records as ActivationEntry[];
    const entry = entries.find(({ methodCardId }) => methodCardId === BAZI_CARD_ID);
    expect(entry).toEqual({
      methodCardId: BAZI_CARD_ID,
      methodVersion: 1,
      state: "unavailable",
      claimRules: [],
      oracleRefs: [],
      reviews: [],
      disputeWaivers: [],
    });
  });

  it("cites only the pinned 淵海子平 at the five single pillar lines, verbatim", () => {
    const revisions = registeredRevisions();
    const text = readFileSync(join(root, YUANHAI_PATH), "utf8").split("\n");
    for (const list of [baziCard().sources as SourceRef[], baziClaimRule().sourceRefs]) {
      // Equal coverage: card and claim rule cite the same single lines in the same order.
      expect(list.map(({ locator }) => locator)).toEqual(PILLAR_MAP_LINES.map((line) => `淵海子平@${YUANHAI_REVISION}#L${line}`));
      for (const ref of list) {
        expect(ref.sourceId).toBe(YUANHAI_SOURCE_ID);
        expect(ref.revision).toBe(YUANHAI_REVISION);
        expect(revisions.get(ref.sourceId)).toBe(ref.revision);
        const line = Number(/#L(\d+)$/.exec(ref.locator)![1]);
        expect(text[line - 1], ref.locator).toBe(YUANHAI_LINES[line]!);
      }
      const note912 = list.find(({ locator }) => locator.endsWith("#L912"))!.note;
      expect(note912).toContain("no hour pillar");
      expect(note912).toContain("{{No source}}");
    }
    // The 络绎赋 heading the card cites.
    expect(text[2363]).toContain("络绎赋");
  });
});
