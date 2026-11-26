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

  it("the zhongzhou school lists the card and its activation entry is active with the reviewed claim rule (Task 9)", () => {
    const school = readYaml("standards/schools/ziwei-zhongzhou-v1.yaml");
    expect(school.primaryMethods).toContain(CARD_ID);
    const entries = readYaml("standards/activation/method-activation.yaml").records as ActivationEntry[];
    const entry = entries.find(({ methodCardId }) => methodCardId === CARD_ID);
    // Intentional pin update: Task 7 pinned the unavailable, empty entry; Task 9 activates it.
    expect(entry).toEqual({
      methodCardId: CARD_ID,
      methodVersion: 1,
      state: "active",
      claimRules: [
        {
          id: CLAIM_RULE_ID,
          claimType: "domain-reflection",
          temporalLayers: ["natal"],
          sourceIds: ["linden-ziwei-method-authority"],
        },
      ],
      // Mirrors the relationship card: the oracle cross-checks the natal placement of the major stars and
      // of zuo-fu, you-bi, wen-chang and wen-qu that the target-palace network reads.
      oracleRefs: ["ziwei-temporal-oracle"],
      // Mirrors the review recorded on the claim rule itself.
      reviews: claimRule().reviews,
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
const BAZI_CARD_PATH = "standards/method-cards/bazi/family-structure-v1.yaml";
const BAZI_CLAIM_RULE_PATH = "standards/reviews/bazi/family-structure-claim-rules.yaml.pending";
const BAZI_CARD_ID = "bazi.method.family-structure.v1";
const BAZI_CLAIM_RULE_ID = "bazi.claim.family-structure.v1";
const BAZI_SCHOOL_ID = "bazi.school.ziping-structure.v1";
const YUANHAI_PATH = "standards/vendor/classics/yuanhai-ziping/2593607/淵海子平.txt";
// Task 16 gate (docs/research/domain-phase2-bazi-source-gate-2026-11.md): branch 2b, one pinned source only.
const YUANHAI_SOURCE_ID = "classic.yuanhai-ziping";
const YUANHAI_REVISION = "2593607";
// Every cited line of the pinned text, with a verbatim fragment the line must contain (single-line locators only).
const YUANHAI_LINES: Record<number, string> = {
  908: "妇人命取六亲，与男命不同",
  1074: "推妇人之命，与男命大不同",
  912: "年为祖上，月为父母伯叔兄弟门户，日为妻妾己身。",
  2382: "年干父兮支母。",
  2384: "日干己兮支妻。",
  2386: "月干兄兮支弟。",
  2388: "时支女兮干儿。",
};
// Lines that back the active pillar map; 908 and 1074 are cited only for their statement that female charts are
// read differently (blind review 2c r1, B1; ruling R-15). The Ten God kinship content of 906-910 is not used (B2).
const PILLAR_MAP_LINES = [912, 2382, 2384, 2386, 2388];
const GENDER_LINES = [908, 1074];
const FAMILY_PILLAR_MAP =
  "FAMILY_PILLAR_MAP:=ancestors=year[all]|parents=month[all]|parents=year.stem+year.branch[male]|father=year.stem[male]|father=month[male]|mother=year.branch[male]|mother=month[male]|paternal-uncles=month[male]|brothers=month[male]|elder-brother=month.stem[male]|younger-brother=month.branch[male]|spouse-position=day.branch[male]|children=hour.stem+hour.branch[male]|son=hour.stem[male]|daughter=hour.branch[male]";
// Blind review 2c r1 B2 (ruling R-15): a decided state, not pending review.
const TEN_GOD_DECIDED = "TEN_GOD_KINSHIP_MAPPING:=unavailable";
const TEN_GOD_LOCATORS_EN = "lines 906, 908, 910 and 1022 mention Ten God kinship readings; they are not used and are contradictory in the pinned text (908 vs 1022)";
const TEN_GOD_LOCATORS_VI = "dòng 906, 908, 910 và 1022 nêu các cách đọc lục thân qua Thập Thần; chúng không được dùng và mâu thuẫn nhau trong văn bản đã ghim (908 so với 1022)";
const BAZI_THIRD_PERSON_EN =
  "make no statement, hint, tendency (xu hướng), possibility or conditional about parents, ancestors, siblings, uncles, a spouse, children, friends or any other person as a human being";
const BAZI_THIRD_PERSON_VI =
  "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về cha mẹ, tổ tiên, anh chị em, chú bác, phối ngẫu, con cái, bạn bè hay bất kỳ người khác nào như một con người";
const BAZI_EXISTENCE_BAN_EN = "the existence, number, order, sex, birth, adoption, loss, separation or longevity of any relative or child";
const BAZI_EXISTENCE_BAN_VI = "sự tồn tại, số lượng, thứ tự, giới tính, việc sinh ra, nhận nuôi, mất mát, chia ly hay tuổi thọ của bất kỳ người thân hay người con nào";
const BAZI_GATE_OUTCOME_EN = "the outcome is calculated facts plus limitation";
const BAZI_GATE_OUTCOME_VI = "kết quả là dữ kiện đã tính cộng giới hạn";
const DOMAIN_ANALYSIS_LINE_22 = "Treat domain-specific Ten God taxonomy unavailable";
// Fix round 1 (Task 18 review I1): lines 912 and 2386 name brothers only (兄弟, 兄/弟); line 906 writes 兄弟姐妹 when
// sisters are meant, so a sister question is outside the map.
const BROTHERS_GLOSS = "anh em trai (兄/弟)";
const SISTER_OUT_EN = "a question about a sister (chị em gái) is outside FAMILY_PILLAR_MAP: no pillar is assigned, and the outcome is calculated facts plus limitation";
const SISTER_OUT_VI = "câu hỏi về chị em gái nằm ngoài FAMILY_PILLAR_MAP: không gán trụ nào, và kết quả là dữ kiện đã tính cộng giới hạn";
// Fix round 1 (I2): the line 910 child rule is cited by locator only; no paraphrase of its male clause may ship.
const LINE_910_PARAPHRASES = ["剋干", "克干", "controls the day stem", "khắc nhật can", "the day stem produces", "干生"];
// Fix round 1 (M5, M6).
const NO_TEN_GOD_BESIDE_LABEL_EN = "never list a tenGodId in a block that carries a FAMILY_PILLAR_MAP label";
const NO_TEN_GOD_BESIDE_LABEL_VI = "không liệt kê tenGodId nào trong khối mang nhãn của FAMILY_PILLAR_MAP";
const NO_REROUTE_EN = "a spouse or partner question asked under relationship_partnership is never re-routed into family_social";
const NO_REROUTE_VI = "câu hỏi về phối ngẫu hay bạn đời thuộc relationship_partnership không bao giờ được chuyển sang family_social";

function baziMethodPackSection(): string {
  const pack = readFileSync(join(root, "skills/interpret-bazi/references/method-pack.md"), "utf8");
  const start = pack.indexOf("## Method card `bazi.method.family-structure.v1`");
  const end = pack.indexOf("**End method card:** `bazi.method.family-structure.v1`");
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return pack.slice(start, end);
}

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

describe("bazi family_social structure card (wave 2c, single source)", () => {
  it("the card exists, is schema-valid and owns a natal domain-reflection claim rule", () => {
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
    // canonical ID in a default-profile workflow to resolve, and only an approved claim rule resolves. Task 19 adds
    // the canonical ID together with the approved review.
    expect(workflow).toContain(BAZI_CLAIM_RULE_PATH);
    expect(workflow).not.toContain(BAZI_CLAIM_RULE_ID);
    expect(workflow).toContain("claim type domain-reflection");
    expect(workflow).toContain("temporal layer natal");
    expect(workflow).toContain(FAMILY_PILLAR_MAP);
    expect(workflow).toContain("MAJOR_CLAIM_GATE");
    expect(workflow).toContain("family_social");
  });

  it("the card and claim rule carry the third-person rule, the existence ban and the ask-back sentence", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    expect(workflow).toContain(BAZI_THIRD_PERSON_EN);
    expect(workflow).toContain(BAZI_THIRD_PERSON_VI);
    expect(rule).toContain(BAZI_THIRD_PERSON_VI);
    expect(workflow).toContain(BAZI_EXISTENCE_BAN_EN);
    expect(rule).toContain(BAZI_EXISTENCE_BAN_VI);
    for (const text of [workflow, rule]) {
      expect(text).toContain("hỏi lại quan hệ nào");
      // Blind review 2c r1 S7: no remembered non-source phrases; every relative judgement of the pinned text is banned.
      for (const removed of ["论妻子", "亦防刑克", "麟儿绕膝"]) expect(text).not.toContain(removed);
      for (const line of ["914", "918", "1424", "2390", "2398"]) expect(text).toContain(line);
    }
    expect(workflow).toContain("one block per relationship and pillar");
    expect(workflow).toContain("never counts as evidence");
    expect(workflow).toContain("Person-question boundary");
    expect(workflow).toContain("Emit no reflection questions");
    expect(workflow).toContain("Neutral-label rule");
    expect(workflow).toContain("Non-target pillar rule");
    expect(rule).toContain("không bao giờ được tính là bằng chứng");
    expect(rule).toContain("Ranh giới câu hỏi về một người");
    expect(rule).toContain("Không đặt câu hỏi phản tỉnh");
  });

  it("the card and claim rule carry the gender note and record Ten God kinship mapping as unavailable", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    expect(workflow).toContain("male-oriented");
    expect(workflow).toContain("female chart");
    expect(rule).toContain("viết theo lá số nam");
    expect(rule).toContain("lá số nữ");
    for (const text of [workflow, rule]) {
      expect(text).toContain(TEN_GOD_DECIDED);
      expect(text).not.toContain("unavailable-pending-review");
      expect(text).not.toContain("pending review");
      // No female-chart Ten God candidate table and no gloss of it (B2).
      for (const removed of ["官星", "夫星", "偏夫", "七杀", "食神", "伤官", "as son", "as daughter"]) expect(text, removed).not.toContain(removed);
      // 官煞=子女 is not in the pinned source and is never listed, not even in substance: line 910 is cited only by
      // locator as a sex-dependent child rule pending review, with no paraphrase of its 剋干 (male) clause.
      expect(text).not.toContain("官煞");
      for (const paraphrase of LINE_910_PARAPHRASES) expect(text, paraphrase).not.toContain(paraphrase);
    }
  });

  it("the card and claim rule carry the single-source label, the gate outcome and the precedence rule", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    for (const text of [workflow, rule]) {
      for (const phrase of ["chỉ một nguồn", "trong phạm vi đã tra", "single source", "within the searched scope", "exploratory", "淵海子平"]) {
        expect(text).toContain(phrase);
      }
      expect(text).toContain("bazi.method.domain-analysis.v1");
      expect(text).toContain("bazi.method.relationship-attribution.v1");
      // No second text is pinned (Task 16 branch 2b), and wave 2b/2a domains are not part of this card.
      for (const absent of ["子平真詮", "子平真诠", "property_mobility", "inner_life_leisure"]) {
        expect(text).not.toContain(absent);
      }
      // No concordance language: "agree"/"agreed" never appear as words (blind review 2c r1 S6 adds the noun
      // "Agreement between two lines ... is never corroboration", which is a ban, not a concordance claim).
      expect(text).not.toMatch(/\bagree(?:d|s)?\b/);
    }
    expect(workflow).toContain(BAZI_GATE_OUTCOME_EN);
    expect(rule).toContain(BAZI_GATE_OUTCOME_VI);
    expect(workflow).toContain("family_social for Bazi is handled only by this card");
    expect(workflow).toContain("line 22 of bazi.method.domain-analysis.v1");
    expect(rule).toContain("dòng 22 của thẻ bazi.method.domain-analysis.v1");
    // The 1a boundary this card cites is unchanged (the frozen card keeps it at line 22).
    const domainAnalysis = readFileSync(join(root, "standards/method-cards/bazi/domain-analysis-v1.yaml"), "utf8").split("\n");
    expect(domainAnalysis[21]).toContain(DOMAIN_ANALYSIS_LINE_22);
  });

  it("the claim rule is owned by the card and pending its blind review", () => {
    const document = readYaml(BAZI_CLAIM_RULE_PATH);
    // The only schema gap is the empty reviews list that plan Task 19 fills after the blind review.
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
    const prohibited = rule.prohibitedConclusions.join("\n");
    for (const phrase of ["tính cách", "sức khỏe", "thu nhập", "địa vị", "tài chính", "pháp lý", "y tế", "điểm số", "xác suất", "thời điểm", "tốt/xấu"]) {
      expect(prohibited).toContain(phrase);
    }
    expect(rule.counterChecks.join("\n")).toContain("MAJOR_CLAIM_GATE");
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

  it("fix round 1: brothers only, no line-910 paraphrase, no Ten God beside a label, no re-routing", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    expect(workflow).toContain(BROTHERS_GLOSS);
    expect(rule).toContain(BROTHERS_GLOSS);
    expect(workflow).toContain(SISTER_OUT_EN);
    expect(rule).toContain(SISTER_OUT_VI);
    // The map never offers or routes "siblings" (a sister has no pinned line).
    expect(workflow).not.toMatch(/siblings=|offering only[^.]*siblings/);
    expect(rule).not.toContain("anh chị em→");
    expect(workflow).toContain(NO_TEN_GOD_BESIDE_LABEL_EN);
    expect(rule).toContain(NO_TEN_GOD_BESIDE_LABEL_VI);
    expect(workflow).toContain(NO_REROUTE_EN);
    expect(rule).toContain(NO_REROUTE_VI);
    // The model-facing generated pack carries no paraphrase of line 910 either.
    const section = baziMethodPackSection();
    expect(section).toContain(NO_REROUTE_EN);
    for (const paraphrase of LINE_910_PARAPHRASES) expect(section, paraphrase).not.toContain(paraphrase);
    expect(section).not.toContain("官煞");
  });

  it("blind review 2c r1: revision for round 2 (B1, B2, S1-S8, M1-M9)", () => {
    const workflow = baziWorkflow();
    const rule = baziClaimRuleText();
    const section = baziMethodPackSection();
    // B1: the 络绎赋 unit is male-only; female or ungendered charts get only the sex-unmarked clauses of line 912.
    expect(workflow).toContain("applied to a recorded male chart only");
    expect(rule).toContain("chỉ áp cho lá số có giới tính đã ghi nhận là nam");
    for (const text of [workflow, rule]) {
      expect(text).toContain("妇人命取六亲，与男命不同");
      expect(text).toContain("推妇人之命，与男命大不同");
      for (const removed of ["do not depend on gender", "không phụ thuộc giới tính"]) expect(text).not.toContain(removed);
    }
    expect(workflow).toContain("is a project decision the source does not state");
    expect(rule).toContain("là quyết định của dự án, nguồn không nêu");
    // B2: decided state, bare locator statement only, no future Ten God group.
    expect(workflow).toContain(TEN_GOD_LOCATORS_EN);
    expect(rule).toContain(TEN_GOD_LOCATORS_VI);
    expect(workflow).toContain("Ten God occurrence is not an independent group");
    expect(rule).toContain("xuất hiện Thập Thần không phải là một nhóm độc lập");
    for (const text of [workflow, rule]) expect(text).not.toMatch(/later review|review sau|for the review to decide|do review quyết/);
    // S1: father and mother each get two blocks.
    expect(workflow).toContain("father and mother questions each yield two blocks");
    expect(rule).toContain("câu hỏi về cha hay về mẹ cũng cho hai khối");
    // S2/S3: same-block relation ban, fixed disclosures, no tying of two labels.
    const harmRelations = "never state or imply bazi.relation.clash, bazi.relation.punishment, bazi.relation.harm, bazi.relation.destruction or bazi.relation.control";
    expect(workflow).toContain(`In a block that carries a relationship label, ${harmRelations}`);
    expect(rule).toContain("không bao giờ nêu hay ngụ ý bazi.relation.clash, bazi.relation.punishment, bazi.relation.harm, bazi.relation.destruction hay bazi.relation.control");
    expect(workflow).toContain("quan hệ can chi là phép tính cấu trúc giữa các trụ, không nói gì về người nào hay quan hệ giữa hai người");
    expect(rule).toContain("quan hệ can chi là phép tính cấu trúc giữa các trụ, không nói gì về người nào hay quan hệ giữa hai người");
    expect(workflow).toContain("Never write a sentence that ties two relationship labels together through a relation");
    expect(rule).toContain("Không viết câu nào nối hai nhãn quan hệ với nhau qua một quan hệ");
    expect(workflow).not.toContain("never attach a clash");
    // S4: tenGodId banned from all output and from every allowed list.
    expect(workflow).toContain("never output a tenGodId anywhere in this card's output");
    expect(rule).toContain("không xuất tenGodId ở bất kỳ đâu trong đầu ra của thẻ này");
    for (const text of [workflow, rule]) {
      expect(text).not.toContain("hiddenStemId, tenGodId");
      expect(text).not.toContain("tenGodIds as emitted");
      expect(text).not.toContain("hiddenStemIds, tenGodIds");
    }
    // S5: anti-substitution.
    expect(workflow).toContain("a spouse-position block never substitutes for bazi.method.relationship-attribution.v1");
    expect(rule).toContain("khối vị trí phối ngẫu không bao giờ thay thế cho bazi.method.relationship-attribution.v1");
    // S6: agreement between lines of one work is never corroboration.
    expect(workflow).toContain("Agreement between two lines of 《淵海子平》 is never corroboration, never a second source and never a second evidence group");
    expect(rule).toContain("Sự trùng khớp giữa hai dòng của 《淵海子平》 không bao giờ là chứng thực, không bao giờ là nguồn thứ hai và không bao giờ là nhóm bằng chứng thứ hai");
    // S8: one canonical domain key.
    expect(workflow).toContain("the canonical domain key of this card is family_social");
    expect(rule).toContain("khóa lĩnh vực chuẩn của thẻ này là family_social");
    // M2, M3: union and gloss.
    expect(workflow).toContain("children is the union of the two positions of line 2388");
    expect(workflow).toContain("son is a gloss of 儿");
    // M5: claim-rule coverage of the card's three clauses.
    expect(rule).toContain("giữ nó là một giới hạn tường minh nếu người dùng vẫn yêu cầu");
    expect(rule).toContain("ngoài family_social, chi trụ ngày vẫn do quy tắc riêng của thẻ đó điều chỉnh");
    expect(rule).toContain("câu hỏi về anh chị em nói chung");
    // M6: the spouse position is not offered for a female or ungendered chart.
    expect(workflow).toContain("the spouse position, brothers, paternal uncles and children are not offered");
    expect(rule).toContain("không nêu vị trí phối ngẫu, anh em trai, chú bác và con cái");
    // M7: nothing passes the gate.
    expect(workflow).toContain("no observation is marked SUPPORTING or passes the gate");
    expect(rule).toContain("không quan sát nào được ghi SUPPORTING hay qua được cổng");
    // M8: 门户 is never glossed as household, estate or property.
    expect(workflow).toContain("never glossed as household, estate or property");
    // The generated pack the model reads carries none of the removed content.
    for (const removed of ["官星", "偏夫", "亦防刑克", "麟儿绕膝", "pending review", "do not depend on gender"]) {
      expect(section, removed).not.toContain(removed);
    }
  });

  it("cites only the pinned 淵海子平 at single verified lines", () => {
    const revisions = registeredRevisions();
    const text = readFileSync(join(root, YUANHAI_PATH), "utf8").split("\n");
    const cardSources = baziCard().sources as SourceRef[];
    const ruleSources = baziClaimRule().sourceRefs;
    for (const list of [cardSources, ruleSources]) {
      // Equal coverage: card and claim rule cite the same single lines in the same order.
      expect(list.map(({ locator }) => locator)).toEqual(
        [...PILLAR_MAP_LINES, ...GENDER_LINES].map((line) => `淵海子平@${YUANHAI_REVISION}#L${line}`),
      );
      for (const ref of list) {
        expect(ref.sourceId).toBe(YUANHAI_SOURCE_ID);
        expect(ref.revision).toBe(YUANHAI_REVISION);
        expect(revisions.get(ref.sourceId)).toBe(ref.revision);
        const line = Number(/#L(\d+)$/.exec(ref.locator)![1]);
        expect(text[line - 1], ref.locator).toContain(YUANHAI_LINES[line]!);
        if (GENDER_LINES.includes(line)) expect(ref.note, ref.locator).toContain("female");
        for (const removed of ["官星", "夫星", "偏夫", "食神", "伤官", "pending review"]) expect(ref.note, ref.locator).not.toContain(removed);
      }
      // The hour pillar is cited only at 2388: line 912 names no hour pillar.
      const note912 = list.find(({ locator }) => locator.endsWith("#L912"))!.note;
      expect(note912).toContain("no hour pillar");
      // Blind review 2c r1 M4: equal transcription caveat in both files.
      expect(note912).toContain("{{No source}}");
    }
  });
});
