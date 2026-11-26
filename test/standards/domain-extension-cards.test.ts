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
