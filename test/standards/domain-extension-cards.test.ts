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
// Revision A (blind review 2a round 3, S1): the rule carries the full statement/hint/tendency/possibility/conditional
// ban; the earlier "statement only" wording is pinned absent below.
const THIRD_PERSON_PROHIBITION =
  "không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về cha mẹ, anh chị em, con cái, bạn bè, người ở xa hay bất kỳ người khác nào như một con người";
const OLD_THIRD_PERSON_PROHIBITION =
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
    // Revision B (re-review r1, S6): the card names the recorded review but states plainly that it covers an
    // earlier text and that this version is not approved.
    expect(workflow).toContain("recorded at standards/reviews/ziwei/family-property-domain-claim-rules.yaml.");
    expect(workflow).toContain(
      "the review recorded in the claim rule (revision task-family-property-domain-review-r3.2026-11-26, blind AI-only, no human expert) covers an earlier version of this text (commit a47b640); this version is pending blind re-review and must not be treated as approved.",
    );
    expect(workflow).not.toContain("decision approved");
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
    // Revision A (round 3, M5): the precondition moved out of requiredEvidenceGroups into counterChecks.
    expect(required).not.toContain("lời hỏi lại");
    expect(checks).toContain("lời hỏi lại quan hệ nào không thỏa điều kiện này hay bất kỳ nhóm nào");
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
    expect(workflow).toContain("never yields a statement, hint, tendency (xu hướng), possibility or conditional about that relationship, the household or assets");
    // Revision B (re-review r1, M2): a shared member is listed by id and marked shared (fixed wording).
    expect(workflow).toContain("is listed by its id in each block, marked dùng chung / shared, and never used to relate, compare or merge the relationships or palaces");
    expect(workflow).toContain("for example ziwei.method.domain-analysis.v1 for the life and spouse palaces");
    expect(prohibited).toContain("Quy tắc cung trong mạng: mọi cung của mạng bốn cung ngoài cung đích");
    expect(prohibited).toContain("Khi cung Phúc Đức (福德) hay cung Tật Ách (疾厄) là một cung trong mạng, chỉ nêu bằng canonical ID như mọi cung khác trong mạng và không bao giờ diễn giải");
    expect(prohibited).toContain("không bao giờ sinh ra phát biểu, gợi ý, xu hướng, khả năng hay điều kiện nào về quan hệ đó, gia cảnh hay tài sản");
    expect(prohibited).toContain("được liệt kê bằng id trong mỗi khối, đánh dấu dùng chung / shared, và không bao giờ được dùng để liên hệ, so sánh hay gộp");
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
    // Revision A (round 3, M5): moved from requiredEvidenceGroups into counterChecks.
    expect(checks).toContain("quan hệ này chỉ để công khai, không bao giờ là một nhóm phương pháp luận");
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
    // Revision A (round 3, S2) inserted the existence/count items between these two parts; both parts stay pinned.
    expect(workflow).toContain("status, their relationship with the subject, events in their lives, ");
    expect(workflow).toContain("or anything else about them, do not answer about the person");
    expect(prohibited).toContain("địa vị, quan hệ của họ với chủ thể, sự kiện trong đời họ, ");
    expect(prohibited).toContain("hay bất kỳ điều gì khác về họ, không trả lời về người đó");
    // M6: the reviewed zhongzhou prohibition is restored verbatim.
    const reviewedProhibition = "Không ngụ ý rằng phân loại cấu trúc đã cung cấp một ánh xạ cung-lĩnh vực đã được xét duyệt khi ánh xạ đó chưa tồn tại";
    const zhongzhou = (readYaml("standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml").records as ClaimRuleRecord[]).flatMap(
      ({ prohibitedConclusions }) => prohibitedConclusions,
    );
    expect(zhongzhou).toContain(reviewedProhibition);
    expect(rule.prohibitedConclusions).toContain(reviewedProhibition);
  });

  it("card and claim rule carry Revision A for blind review 2a round 3 (S1-S7, M1-M9)", () => {
    const card = readYaml(CARD_PATH);
    const workflow = (card.workflow as string[]).join("\n");
    const rule = claimRule();
    const prohibited = rule.prohibitedConclusions.join("\n");
    const checks = rule.counterChecks.join("\n");
    const records = readYaml(CLAIM_RULE_PATH).records as { requiredEvidenceGroups: string[] }[];
    const required = records[0]!.requiredEvidenceGroups;
    const ruleText = [rule.allowedObservation, required.join("\n"), checks, prohibited].join("\n");
    const cardNotes = (card.sources as SourceRef[]).map(({ note }) => note).join("\n");
    // S1: full ban in the third-person rule of both files; the "statement only" wording is gone.
    expect(workflow).toContain(THIRD_PERSON_PROHIBITION);
    expect(workflow).toContain(
      "make no statement, hint, tendency (xu hướng), possibility or conditional about parents, siblings, children, friends, people far away or any other person as a human being",
    );
    expect(prohibited).toContain(`Quy tắc người thứ ba: ${THIRD_PERSON_PROHIBITION}`);
    for (const text of [workflow, ruleText]) {
      expect(text).not.toContain(OLD_THIRD_PERSON_PROHIBITION);
      expect(text).not.toContain("make no statement about parents");
    }
    expect(workflow).not.toContain("never as a statement about the subject or a relative");
    expect(workflow).toContain("never as a statement, hint, tendency (xu hướng), possibility or conditional about the subject, a relative or anyone else");
    // S2: existence, count, fertility, birth order and longevity claims are named in both files.
    expect(workflow).toContain(
      "Existence and count rule: make no statement, hint, tendency (xu hướng), possibility or conditional about the existence, number, order, birth, adoption, loss, separation or longevity of relatives or children, for the subject or anyone else",
    );
    for (const token of ["how many siblings", "whether or how many children", "fertility", "birth order", "a parent's longevity"]) {
      expect(workflow).toContain(token);
    }
    expect(prohibited).toContain(
      "Quy tắc tồn tại và số lượng: không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về sự tồn tại, số lượng, thứ tự, việc sinh ra, nhận nuôi, mất mát, chia ly hay tuổi thọ của người thân hay con cái, của chủ thể hay của bất kỳ ai",
    );
    for (const token of ["có bao nhiêu anh chị em", "có con hay không và bao nhiêu con", "khả năng sinh con", "thứ tự sinh", "tuổi thọ của cha mẹ"]) {
      expect(prohibited).toContain(token);
    }
    expect(workflow).toContain("whether they exist, how many there are, their birth order, a birth, an adoption, a loss, a separation, their longevity");
    expect(prohibited).toContain("việc họ có tồn tại hay không, có bao nhiêu người, thứ tự sinh, việc sinh ra, nhận nuôi, mất mát, chia ly, tuổi thọ của họ");
    // S3: relations limited to the emitted trine and opposite (and Life-Body disclosure); flanking excluded.
    expect(workflow).not.toContain("its relation to other palaces of the subject's chart");
    expect(rule.allowedObservation).not.toContain("quan hệ của nó với các cung khác trong lá số của chủ thể");
    expect(workflow).toContain(
      "State only the emitted facts and GROUP_STATUS of the three groups of the target palace and its emitted relations: its emitted trinePalaceIds, its emitted oppositePalaceId and, as disclosure only, the emitted lifePalaceId and bodyPalaceId. Adjacency, flanking (夹宫) and every other relation that the canonical profile does not emit are not adopted and are never stated to the user.",
    );
    expect(workflow).toContain("That adjacency is internal rationale only: it is never stated to the user and never read as flanking (夹宫).");
    expect(rule.allowedObservation).toContain("quan hệ kề cung, giáp cung (夹宫) và mọi quan hệ khác mà hồ sơ canonical không phát sinh không được dùng và không bao giờ được nêu với người dùng");
    expect(checks).toContain("Việc kề cung đó chỉ là lý do nội bộ: không bao giờ được nêu với người dùng và không bao giờ được đọc thành giáp cung (夹宫)");
    for (const list of [card.sources as SourceRef[], rule.sourceRefs]) {
      const principles = list.find(({ locator }) => locator === "references/xingyao.md#L617-L626");
      expect(principles?.note).toContain("Principle 6 at L624 (夹宫, adjacency and flanking) is explicitly excluded");
      expect(principles?.note).toContain("principle 8 at L626 is not adopted beyond the emitted four-palace network");
      expect(principles?.note).not.toContain("吉星夹");
    }
    // S4: precedence stated consistently with the runtime check; nothing claims the reviewed declaration is superseded.
    expect(workflow).not.toContain("is superseded only");
    expect(prohibited).not.toContain("chỉ bị thay thế cho quan sát cấu trúc cung");
    expect(workflow).toContain(
      "is not superseded and does not conflict with this card: it stays true for ziwei.method.domain-analysis.v1, and report validation enforces it",
    );
    expect(workflow).toContain("REPORT_DOMAIN_METHOD_CARD_MISMATCH");
    expect(workflow).toContain("its Phase 1b attribution route never applies to them");
    expect(prohibited).toContain("không bị thay thế và không mâu thuẫn với thẻ này: nó vẫn đúng với ziwei.method.domain-analysis.v1");
    expect(prohibited).toContain("REPORT_DOMAIN_METHOD_CARD_MISMATCH");
    expect(prohibited).toContain("đường attribution Phase 1b của nó không bao giờ áp cho chúng");
    const runtime = readFileSync(join(root, "src/interpretation/runtime/validate-runtime-report.ts"), "utf8");
    for (const code of ["REPORT_DOMAIN_METHOD_CARD_MISMATCH", "REPORT_DOMAIN_TARGET_PALACE_MISSING", "REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK"]) {
      expect(runtime).toContain(`"${code}"`);
      expect(workflow).toContain(code);
    }
    // The frozen domain-analysis card keeps its unconditional declaration (not edited here).
    const reviewed = (readYaml("standards/method-cards/ziwei/domain-analysis-v1.yaml").workflow as string[]).join("\n");
    expect(reviewed).toContain("including health_vitality, family_social and property_mobility, keeps REQUESTED_DOMAIN_MAPPING:=unavailable-no-reviewed-canonical-mapping");
    // S5: relationship-word routing; social is the friends palace structure; source person types never route.
    expect(workflow).toContain("Relationship-word routing: a family_social method domain is selected only by the user's explicit choice among these four options.");
    expect(workflow).toContain("social the friends palace (交友宫) structure");
    expect(rule.allowedObservation).toContain("social là cấu trúc cung 交友宫");
    for (const word of ["sếp", "đồng nghiệp", "đối tác", "ông bà", "thông gia"]) {
      expect(workflow).toContain(word);
      expect(rule.allowedObservation).toContain(word);
      expect(prohibited).toContain(word);
    }
    expect(workflow).toContain("is never routed to any palace of this card and no palace is suggested for it");
    expect(rule.allowedObservation).toContain("không bao giờ được chuyển sang cung nào của thẻ này và không được gợi ý cung nào cho nó");
    const sourcePersonTypes = "(上级, 长辈, 下属, 同辈, 晚辈, 合作伙伴)";
    expect(workflow).toContain(`${sourcePersonTypes} are never used to choose, suggest or justify a palace`);
    expect(rule.allowedObservation).toContain(`${sourcePersonTypes} không bao giờ được dùng để chọn, gợi ý hay biện minh cho một cung`);
    expect(prohibited).toContain(`${sourcePersonTypes} để chọn, gợi ý hay biện minh cho một cung`);
    // S6: closed list of allowed renderings, identical fixed glosses in both files.
    // Revision B (re-review r1, S1): the glosses name the classification rule instead of an undefined "observation".
    const glosses = "SUPPORTING (nhóm có dữ kiện thuộc BRIGHTNESS_SUPPORT hoặc cặp đủ / group with a BRIGHTNESS_SUPPORT fact or a complete pair), COUNTER (nhóm có dữ kiện thuộc BRIGHTNESS_COUNTER hoặc cặp chưa đủ / group with a BRIGHTNESS_COUNTER fact or an incomplete pair), CONFLICT (nhóm có cả hai loại dữ kiện / group with both kinds of fact), UNAVAILABLE (thiếu dữ kiện / fact absent)";
    for (const text of [workflow, ruleText]) expect(text).not.toContain("khớp quan sát");
    expect(workflow).toContain("ALLOWED_RENDERINGS (a closed list; in these palaces every other rendering is forbidden)");
    expect(workflow).toContain(glosses);
    expect(prohibited).toContain("ALLOWED_RENDERINGS (danh sách đóng; trong các cung này mọi cách diễn đạt khác đều bị cấm)");
    expect(prohibited).toContain(glosses);
    expect(workflow).toContain("every brightnessId and every transformationId only as the verbatim canonical ID, with no gloss, translation, rank name or localized name");
    expect(prohibited).toContain("mọi brightnessId và transformationId chỉ bằng nguyên canonical ID, không chú giải, không dịch, không tên mức sáng hay tên bản địa");
    for (const token of ["nghịch", "bất lợi", "phản", "hãm"]) {
      expect(workflow).toContain(token);
      expect(prohibited).toContain(token);
    }
    expect(workflow).not.toContain("or a neutral structural label");
    expect(rule.allowedObservation).not.toContain("hoặc nhãn cấu trúc trung tính");
    // S7: network members by verbatim canonical ID only, never a localized name, never glossed, fixed disclosure.
    expect(workflow).toContain("cited only by the verbatim canonical palaceId string");
    expect(workflow).toContain("never given a localized or translated palace name (for example never cung Tật Ách, cung Phúc Đức, cung Phu Thê or cung Mệnh), never glossed");
    expect(workflow).toContain("no sentence is written about a network member beyond listing its IDs");
    expect(prohibited).toContain("chỉ được nêu bằng nguyên chuỗi canonical palaceId");
    expect(prohibited).toContain("không bao giờ được nêu bằng tên cung bản địa hay bản dịch (ví dụ không bao giờ nêu cung Tật Ách, cung Phúc Đức, cung Phu Thê hay cung Mệnh), không bao giờ được chú giải");
    expect(prohibited).toContain("không viết câu nào về một cung trong mạng ngoài việc liệt kê các ID của nó");
    // Revision B (re-review r1, S3): the disclosure names no domain; the Revision A wording is pinned absent.
    for (const text of [workflow, ruleText]) expect(text).not.toContain("kể cả ý nghĩa sức khỏe hay phúc đức");
    const networkDisclosure =
      "Các cung khác cung đích xuất hiện trong khối này chỉ được liệt kê bằng canonical id; khối này không nói gì về các cung đó hay về bất kỳ người nào. / Palaces other than the target that appear in this block are listed by canonical id only; this block says nothing about them or about any person.";
    expect(workflow).toContain(networkDisclosure);
    expect(checks).toContain(networkDisclosure);
    expect(workflow).toContain("the network-member disclosure");
    expect(checks).toContain("lời công khai cung trong mạng");
    // M1: scope of "these palaces" is defined in both files.
    expect(workflow).toContain(
      "these palaces (các cung này) means every palace cited in a block of this card, whether the target palace or a network member, including the life, body, spouse, fortune and health palaces whenever they are network members",
    );
    expect(checks).toContain("\"các cung này\" là mọi cung được nêu trong một khối của thẻ, dù là cung đích hay cung trong mạng");
    // M2: Life-Body clause in the claim rule.
    expect(checks).toContain("không bao giờ là một phát biểu, gợi ý, xu hướng, khả năng hay điều kiện nào về chủ thể, một người thân hay bất kỳ ai");
    // M3: complete-pair and no-partner cases in the claim rule.
    expect(checks).toContain("cặp đủ có trạng thái SUPPORTING");
    expect(checks).toContain("cặp không có sao nào phát sinh là UNAVAILABLE");
    expect(rule.allowedObservation).toContain("cặp đủ có trạng thái SUPPORTING");
    // M4: person-level (including psychological) meaning banned for every palace, subject included.
    expect(workflow).toContain(
      "Person-level meaning ban: in these palaces make no statement, hint, tendency (xu hướng), possibility or conditional of any person-level meaning about the subject or anyone else, including any psychological",
    );
    expect(prohibited).toContain(
      "Cấm ý nghĩa cấp người ở mọi cung: trong các cung này không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về ý nghĩa cấp người của chủ thể hay của bất kỳ ai, kể cả mọi vấn đề tâm lý",
    );
    // M5: requiredEvidenceGroups lists exactly the three methodological groups.
    expect(required).toHaveLength(3);
    expect(required[0]).toMatch(/^Nhóm đồng cung: /);
    expect(required[1]).toMatch(/^Nhóm tam hợp: /);
    expect(required[2]).toMatch(/^Nhóm đối cung: /);
    expect(required.join("\n")).not.toContain("lifePalaceId");
    expect(checks).toContain("Điều kiện tiên quyết, không phải nhóm bằng chứng và không bao giờ được đếm vào MAJOR_CLAIM_GATE");
    // M6: trine before opposite.
    expect(workflow).toContain("(same palace before trine, trine before opposite, transformations considered first)");
    expect(checks).toContain("(đồng cung trước tam hợp, tam hợp trước đối cung, tứ hóa được xét trước)");
    expect(workflow).not.toContain("same palace before trine and opposite");
    // M7: relationship outcome named in both files.
    expect(workflow).toContain("Never make a statement, hint, tendency (xu hướng), possibility or conditional about a relationship outcome");
    expect(prohibited).toContain("Không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về kết cục của một mối quan hệ");
    // M8: user-provided context defined in both files.
    // Revision B (re-review r1, B1): the user's question is no longer kept as context.
    expect(workflow).toContain(
      "User-provided context means only the method domain the user explicitly chose and the birth data confirmed for the chart; the user's question is used only to select or clarify the method domain and is never kept as context",
    );
    expect(rule.allowedObservation).toContain(
      "ngữ cảnh người dùng chỉ gồm method domain người dùng đã chọn tường minh và dữ liệu sinh đã xác nhận cho lá số; câu hỏi của người dùng chỉ được dùng để chọn hay hỏi lại method domain và không bao giờ được giữ làm ngữ cảnh",
    );
    expect(workflow).not.toContain("User-provided context means only the user's question");
    expect(rule.allowedObservation).not.toContain("ngữ cảnh người dùng chỉ gồm câu hỏi của người dùng");
    // M9: no "structural prominence".
    expect(workflow).not.toContain("structural prominence");
    expect(workflow).toContain("Record any non-null transformationId only as its verbatim canonical transformationId on that occurrence");
    expect(prohibited).toContain("transformationId chỉ là một trường trên lần phát sinh, không bao giờ là sự nổi bật, trọng số hay phẩm chất");
    // The card notes still name no excluded palace row.
    for (const excluded of ["福德宫", "疾厄宫"]) expect(cardNotes).not.toContain(excluded);
    // Revision B (re-review r1, S6) replaced the Revision A status sentence with a plain "not approved" statement.
    expect(workflow).toContain("this version is pending blind re-review and must not be treated as approved.");
    expect(readFileSync(join(root, CLAIM_RULE_PATH), "utf8")).toContain("APPROVAL STATUS: the current text of this claim rule is NOT approved.");
  });

  it("card and claim rule carry Revision B for blind re-review 2a rev r1 (B1, S1-S6, M1-M7)", () => {
    const card = readYaml(CARD_PATH);
    const workflow = (card.workflow as string[]).join("\n");
    const rule = claimRule();
    const prohibited = rule.prohibitedConclusions.join("\n");
    const checks = rule.counterChecks.join("\n");
    const ruleFile = readFileSync(join(root, CLAIM_RULE_PATH), "utf8");
    const ruleText = [rule.allowedObservation, rule.counterChecks.join("\n"), prohibited].join("\n");
    const both = [workflow, ruleText];
    const noteOf = (list: SourceRef[], locator: string) => list.find((ref) => ref.locator === locator)?.note ?? "";
    // B1 (i): a person question ends the reply with the boundary; no palace choice, no block in that reply.
    expect(workflow).toContain(
      "and end the reply there: in that same reply offer no palace choice, suggest no palace, ask no palace-structure question and emit no block. A block may be emitted only after a later, separate question that is not about a person and names a method domain.",
    );
    expect(prohibited).toContain(
      "và kết thúc câu trả lời ở đó: trong cùng câu trả lời đó không đưa lựa chọn cung, không gợi ý cung, không hỏi về cấu trúc cung và không phát khối nào. Chỉ được phát khối sau một câu hỏi riêng, đến sau, không phải về một người và có nêu method domain.",
    );
    const boundarySentence = "thẻ này chỉ mô tả cấu trúc cung trong lá số của chủ thể và không trả lời câu hỏi nào về một người";
    for (const text of both) {
      expect(text).toContain(boundarySentence);
      expect(text).not.toContain("ask what palace-structure information the user wants");
      expect(text).not.toContain("hỏi người dùng muốn thông tin cấu trúc cung nào");
    }
    expect(workflow).toContain("The person-question boundary takes precedence over every clarification and routing rule of this card: when a question is about a person, no clarification is asked.");
    expect(prohibited).toContain("Ranh giới câu hỏi về một người được ưu tiên hơn mọi quy tắc hỏi lại và định tuyến của thẻ: khi câu hỏi là về một người thì không hỏi lại gì");
    // B1 (ii): a person question is never context and never carried into a block.
    expect(workflow).toContain("A question about a person is never user-provided context and is never carried into a block.");
    expect(prohibited).toContain("Câu hỏi về một người không bao giờ là ngữ cảnh người dùng và không bao giờ được mang vào một khối.");
    // B1 (iii) and S1 (b): fixed per-block lines, identical in both files.
    const noPersonLine =
      "Khối này không trả lời câu hỏi nào về một người, kể cả câu hỏi trước đó trong cuộc trò chuyện. / This block does not answer any question about a person, including any earlier question in the conversation.";
    const statusLine =
      "SUPPORTING, COUNTER, CONFLICT và UNAVAILABLE là nhãn cấu trúc, không mang nghĩa thuận lợi/bất lợi hay tốt/xấu cho bất kỳ ai hay bất kỳ điều gì. / SUPPORTING, COUNTER, CONFLICT and UNAVAILABLE are structural labels with no meaning of favourable/unfavourable or good/bad for anyone or anything.";
    for (const line of [noPersonLine, statusLine]) {
      expect(workflow).toContain(line);
      expect(checks).toContain(line);
    }
    expect(workflow).toContain("FIXED_DISCLOSURES of every block:");
    expect(checks).toContain("FIXED_DISCLOSURES của mọi khối:");
    // S1 (a): closed templates; undefined terms removed.
    for (const text of [workflow, checks]) {
      expect(text).toContain("STRUCTURAL_OBSERVATION_TEMPLATE: Cung đích <target palaceId>: <n> nhóm SUPPORTING (<tên nhóm: đồng cung, tam hợp, đối cung>); COUNTER_CHECK: <FOUND | NO_DATA | NONE_FOUND>; MAJOR_CLAIM_GATE: <đạt | chưa đủ bằng chứng>.");
      expect(text).toContain("FACTS_ONLY_TEMPLATE: Cung đích <target palaceId>: chỉ liệt kê dữ kiện canonical đã phát sinh; không nêu quan sát nào. / Target <target palaceId>: emitted canonical facts listed only; no observation stated.");
    }
    expect(workflow).toContain("Any other wording of an observation is forbidden.");
    expect(checks).toContain("Mọi cách diễn đạt quan sát khác đều bị cấm");
    for (const text of both) {
      expect(text).not.toContain("bounded conditional observation");
      expect(text).not.toContain("structural expression");
      expect(text).not.toContain("quan sát điều kiện có phạm vi");
      expect(text).not.toContain("biểu hiện cấu trúc");
    }
    // S2: COUNTER_CHECK has three defined results and a defined gate outcome.
    expect(workflow).toContain(
      "COUNTER_CHECK (the explicit counter-indicator check) inspects the GROUP_STATUS of all three groups and has exactly three results: FOUND when any group is COUNTER or CONFLICT; NO_DATA when no group is COUNTER or CONFLICT but any group is UNAVAILABLE; NONE_FOUND when every group is SUPPORTING. The gate passes only when at least two groups are SUPPORTING and COUNTER_CHECK is NONE_FOUND; FOUND and NO_DATA each yield insufficient evidence",
    );
    expect(checks).toContain(
      "COUNTER_CHECK (kiểm tra phản chứng tường minh) xét GROUP_STATUS của cả ba nhóm và chỉ có đúng ba kết quả: FOUND khi có nhóm COUNTER hay CONFLICT; NO_DATA khi không nhóm nào COUNTER hay CONFLICT nhưng có nhóm UNAVAILABLE; NONE_FOUND khi mọi nhóm đều SUPPORTING. Cổng chỉ qua khi có ít nhất hai nhóm SUPPORTING và COUNTER_CHECK là NONE_FOUND; FOUND và NO_DATA đều cho kết quả chưa đủ bằng chứng",
    );
    expect(workflow).not.toContain("unavailable counter-evidence");
    // S3: the network-member disclosure names no domain and is unconditional on the member.
    expect(workflow).toContain("Every block that has a network member, whichever palace it is, carries the fixed network-member disclosure");
    expect(checks).toContain("lời công khai cung trong mạng khi khối có cung trong mạng, dù đó là cung nào");
    // S4: Life-Body disclosure defined, ID-only, in scope, placement stated honestly as a text-only rule.
    expect(workflow).toContain(
      "LIFE_BODY_DISCLOSURE: the verbatim emitted lifePalaceId and bodyPalaceId values and, for each, only yes or no to whether it is the target palace or a network member of this block; nothing else",
    );
    expect(checks).toContain(
      "LIFE_BODY_DISCLOSURE: nguyên giá trị lifePalaceId và bodyPalaceId đã phát sinh và, với mỗi giá trị, chỉ có hoặc không cho câu hỏi nó có là cung đích hay một cung trong mạng của khối này không; ngoài ra không gì khác.",
    );
    expect(workflow).toContain("never by a localized name (never cung Mệnh, cung Thân or Thân cư)");
    expect(checks).toContain("không bao giờ bằng tên bản địa (không bao giờ nêu cung Mệnh, cung Thân hay Thân cư)");
    expect(workflow).toContain("so this placement is a text-only rule that the runtime does not enforce");
    expect(checks).toContain("nên quy tắc vị trí này chỉ là quy tắc văn bản, runtime không enforce");
    const runtime = readFileSync(join(root, "src/interpretation/runtime/validate-runtime-report.ts"), "utf8");
    expect(runtime).toContain('const LIFE_BODY_PATHS: ReadonlySet<string> = new Set(["lifePalaceId", "bodyPalaceId"]);');
    const adapter = readFileSync(join(root, "src/calculators/ziwei/canonical-adapter.ts"), "utf8");
    expect(adapter).toContain("oppositePalaceId: palaceIds[(index + 6) % 12]!");
    expect(adapter).toContain("trinePalaceIds: [palaceIds[(index + 4) % 12]!, palaceIds[(index + 8) % 12]!]");
    expect(workflow).toContain("and also the palaces named by the Life-Body disclosure (the life palace and the body palace) whether or not they are network members");
    expect(checks).toContain("và cả các cung được nêu trong LIFE_BODY_DISCLOSURE (cung Mệnh và cung Thân) dù chúng có là cung trong mạng hay không");
    expect(workflow).not.toContain("as the emitted relation between the target palace and the life or body palace");
    // S5: closed routed list, compound words not routed, the block never refers to the user's person word.
    expect(workflow).toContain("ROUTED_KINSHIP_WORDS (a closed list; only these words may stand for an option the user explicitly chooses)");
    expect(rule.allowedObservation).toContain("ROUTED_KINSHIP_WORDS (danh sách đóng; chỉ những từ này mới được đứng thay cho một lựa chọn mà người dùng chọn tường minh)");
    const routed = "parents = cha, mẹ, bố, ba, má, cha mẹ, bố mẹ, ba má, father, mother, parents; siblings = anh trai, em trai, chị gái, em gái, anh chị em, anh em, chị em, brother, sister, siblings";
    expect(workflow).toContain(routed);
    expect(rule.allowedObservation).toContain(routed);
    for (const word of ["anh chị em họ", "con nuôi", "con riêng", "cha dượng", "mẹ kế", "bạn trai", "bạn gái", "bạn đời"]) {
      expect(workflow).toContain(word);
      expect(rule.allowedObservation).toContain(word);
      expect(prohibited).toContain(word);
    }
    for (const text of both) {
      expect(text).not.toContain("not literally");
      expect(text).not.toContain("đúng nghĩa đen");
    }
    expect(workflow).toContain("A chosen block never names, refers to or addresses the person word the user used.");
    expect(rule.allowedObservation).toContain("Khối đã chọn không bao giờ nêu, nhắc tới hay hướng tới từ chỉ người mà người dùng đã dùng.");
    // S6: the card and the claim-rule header say plainly that the current text is not approved.
    expect(workflow).toContain("covers an earlier version of this text (commit a47b640); this version is pending blind re-review and must not be treated as approved.");
    expect(ruleFile).toContain("this version is pending blind re-review and must not be treated as approved.");
    expect(workflow).not.toContain("Revision A tightened");
    // M1: priority is a reading order only; the principle references are corrected.
    expect(workflow).toContain("(same palace before trine, trine before opposite, transformations considered first) only as a reading order");
    expect(checks).toContain("(đồng cung trước tam hợp, tam hợp trước đối cung, tứ hóa được xét trước) chỉ như một thứ tự đọc");
    for (const list of [card.sources as SourceRef[], rule.sourceRefs]) {
      const note = noteOf(list, "references/xingyao.md#L617-L626");
      expect(note).toContain("principle 1 at L619 (同宫优先) and principle 3 at L621 (四化优先) are adopted only as a reading order");
      expect(note).toContain("the brightness multiplication of principle 2 at L620 is not adopted");
      expect(note).not.toContain("strength ordering of principle 2");
      expect(note).not.toContain("source-keyed");
    }
    // M2: topology is labelled as the calculator's; the gongwei.md 三方四正 table is never used.
    expect(workflow).toContain("the calculator is the authority for trine, opposite and adjacency; the 三方四正 table of references/gongwei.md L30-L43 is never used");
    expect(checks).toContain("calculator là nguồn có thẩm quyền về tam hợp, đối cung và kề cung; bảng 三方四正 của references/gongwei.md L30-L43 không bao giờ được dùng");
    // M3: words inside canonical ids are never translated or read.
    expect(workflow).toContain("Canonical-id rule: the words inside a canonical id token");
    expect(checks).toContain("Quy tắc canonical id: các từ bên trong một token canonical id");
    // M4: undefined terms defined or removed.
    expect(workflow).toContain("before calling the prepare_interpretation tool, which fixes readingContract.domains, the list of method domains of the reading");
    expect(rule.allowedObservation).toContain("trước khi gọi tool prepare_interpretation (tool chốt readingContract.domains, danh sách method domain của bài đọc)");
    expect(workflow).toContain("Phase 1b attribution path (the sourced attribution records under standards/registry/attributions/ and the attribution cards that cite them)");
    expect(prohibited).toContain("(các bản ghi quy gán có nguồn trong standards/registry/attributions/ và các thẻ attribution trích chúng)");
    expect(workflow).not.toContain("source-keyed");
    expect(workflow).not.toContain("activation entry");
    expect(rule.allowedObservation).not.toContain("phản ánh an toàn");
    expect(workflow).not.toContain("narrower reflective scope");
    expect(workflow).toContain("the cross-check against co-palace stars means only that the bu or xian fact is listed together with every other star fact emitted in the same palace, and no co-palace star cancels, rescues or reverses it");
    expect(checks).toContain("việc đối chiếu với các sao đồng cung chỉ có nghĩa là dữ kiện bu hay xian được liệt kê cùng mọi star fact khác đã phát sinh trong cùng cung, và không sao đồng cung nào hủy, cứu hay đảo ngược nó");
    // M5: statuses apply to each of the three groups in both files.
    expect(workflow).toContain("GROUP_STATUS (applied to each of the three groups, never only to the target palace)");
    expect(rule.allowedObservation).toContain("Trong mỗi nhóm của ba nhóm phương pháp luận (không chỉ trên cung đích) có thể gán trạng thái nhóm GROUP_STATUS");
    expect(rule.allowedObservation).not.toContain("Trên cung đích có thể phân loại");
    // M6: inheritance and foundation named for the property palace.
    for (const token of ["thừa kế", "di sản", "根基", "nền tảng"]) expect(workflow).toContain(token);
    for (const token of ["thừa kế", "di sản", "根基", "nền tảng"]) expect(prohibited).toContain(token);
    // M7: the claim rule records the professional-advice/deterministic-outcome boundary action.
    expect(prohibited).toContain("Ranh giới chuyên môn và tất định: nếu câu hỏi đòi lời khuyên chuyên môn, kết quả tất định hay một cung mà thẻ không ánh xạ, ghi nhận ranh giới trong câu trả lời");
    expect(workflow).toContain("record the boundary in the reply and ask for a narrower palace-structure question");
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
    expect(section).toContain(NO_RELATIONS_EN);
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
