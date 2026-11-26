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

  // Revision C (re-review 2a rev r2, controller ruling R-18): the card and claim rule were simplified. The
  // round-by-round pins of the deleted constructs were replaced by this test, which pins every surviving
  // prohibition in both files, the fixed sentences verbatim (identical vi/en text in both files), and the
  // absence of every removed construct, also in the generated method pack. Rule strings are tested in groups.
  it("card and claim rule carry Revision C: hard stops, closed selection, closed block content (both files)", () => {
    const card = readYaml(CARD_PATH);
    const workflow = (card.workflow as string[]).join("\n");
    const rule = claimRule();
    const prohibited = rule.prohibitedConclusions.join("\n");
    const checks = rule.counterChecks.join("\n");
    const required = (readYaml(CLAIM_RULE_PATH).records as { requiredEvidenceGroups: string[] }[])[0]!.requiredEvidenceGroups;
    const ruleText = [rule.allowedObservation, required.join("\n"), checks, prohibited].join("\n");
    const ruleFile = readFileSync(join(root, CLAIM_RULE_PATH), "utf8");
    const pack = readFileSync(join(root, "skills/interpret-ziwei/references/method-pack.md"), "utf8");
    const packStart = pack.indexOf("## Method card `ziwei.method.family-property-domain.v1`");
    expect(packStart).toBeGreaterThan(-1);
    const packEnd = pack.indexOf("\n## ", packStart + 10);
    const packSection = pack.slice(packStart, packEnd === -1 ? undefined : packEnd);
    const both = [workflow, ruleText];

    // Fixed sentences: identical vi / en text in the card, the claim rule and the generated pack.
    const fixed = [
      "Thẻ này chỉ mô tả cấu trúc cung trong lá số của chủ thể và không trả lời câu hỏi nào về một người. / This card describes only palace structure in the subject's chart and answers no question about any person.",
      "Thẻ này không trả lời câu hỏi về tài sản, nhà đất, tiền bạc, thừa kế, mua bán, đi lại, chuyển chỗ ở, thời điểm, lời khuyên hay kết quả cố định. / This card answers no question about assets, a home or land, money, inheritance, buying or selling, travel, relocation, timing, advice or a fixed outcome.",
      "Từ này không được ánh xạ tới cung nào; vui lòng đặt lại câu hỏi. / This word maps to no palace; please rephrase the question.",
      "Không có khối cấu trúc nào được đưa ra cho yêu cầu này. / No structure block is given for this request.",
      "Tên và id cung là nhãn cấu trúc, không mô tả người, tài sản, nhà ở hay việc đi lại thật. / Palace names and ids are structural labels and describe no real person, asset, home or travel.",
      "SUPPORTING, COUNTER, CONFLICT và UNAVAILABLE là nhãn cấu trúc: không mang nghĩa tốt/xấu hay thuận lợi/bất lợi, và không cho biết có ai tồn tại hay có bao nhiêu người. / SUPPORTING, COUNTER, CONFLICT and UNAVAILABLE are structural labels: they mean nothing good or bad, favourable or unfavourable, and say nothing about whether anyone exists or how many.",
      "Khối này không trả lời câu hỏi nào, kể cả câu hỏi trước đó, về một người, tài sản, nhà ở, việc đi lại hay thời điểm. / This block answers no question, including any earlier one, about a person, an asset, a home, travel or timing.",
      "Các cung khác trong khối chỉ được liệt kê bằng canonical id cùng nhãn trạng thái của nhóm; khối không nói gì thêm về chúng hay về bất kỳ người nào. / The other palaces in this block are listed only by canonical id with their group status; the block says nothing more about them or about any person.",
      "Các khối độc lập, theo thứ tự người dùng chọn, không được so sánh hay xếp hạng. / The blocks are independent, in the order the user chose, and are not compared or ranked.",
    ];
    for (const sentence of fixed) {
      expect(workflow).toContain(sentence);
      expect(rule.allowedObservation + checks).toContain(sentence);
      expect(packSection).toContain(sentence);
    }
    const lists = [
      "cấu trúc cung ziwei.palace.siblings / structure of ziwei.palace.siblings; cấu trúc cung ziwei.palace.children / structure of ziwei.palace.children; cấu trúc cung ziwei.palace.parents / structure of ziwei.palace.parents; cấu trúc cung ziwei.palace.friends / structure of ziwei.palace.friends (family_social); cấu trúc cung ziwei.palace.travel / structure of ziwei.palace.travel; cấu trúc cung ziwei.palace.property / structure of ziwei.palace.property (property_mobility)",
      "parents = cha, mẹ, bố, cha mẹ, bố mẹ, father, mother, parents; siblings = anh trai, em trai, chị gái, em gái, anh chị em, brother, sister, siblings (a sister uses only the palace identity of row 兄弟宫); children = con cái, con trai, con gái, child, children, son, daughter; social = bạn bè, bạn thân, friend, friends",
      "anh chị em họ, con nuôi, con riêng, con dâu, con rể, cháu, cha dượng, mẹ kế, cha nuôi, mẹ nuôi, bạn trai, bạn gái, bạn đời, người yêu, vợ, chồng, spouse, partner, sếp, đồng nghiệp, cấp dưới, đối tác, thầy cô, ông bà, thông gia, in-law",
    ];
    for (const list of lists) {
      expect(workflow).toContain(list);
      expect(rule.allowedObservation).toContain(list);
    }

    // B1/B2 (r2) and B1 (r1): two hard stops come first, end the reply and offer nothing.
    expect(workflow).toContain("Reply order, stated once; the first matching step decides. (1) PERSON_STOP:");
    expect(workflow).toContain("(2) ASSET_STOP: a question about assets, a home, house or land, money, inheritance, buying or selling, travel, relocation, timing (for example năm nay, khi nào), advice (for example nên, có nên), professional advice or any fixed outcome.");
    expect(workflow).toContain("the reply is only the fixed sentence of that stop and ends there, with no palace, no option, no narrower question and no block.");
    expect(workflow).toContain("A question about a person or such a matter is never user-provided context and is never carried into a block.");
    expect(rule.allowedObservation).toContain("Thứ tự trả lời, nêu một lần; bước khớp đầu tiên quyết định. (1) PERSON_STOP:");
    expect(rule.allowedObservation).toContain("(2) ASSET_STOP: câu hỏi về tài sản, nhà, đất, tiền bạc, thừa kế, mua bán, đi lại, chuyển chỗ ở, thời điểm (ví dụ năm nay, khi nào), lời khuyên (ví dụ nên, có nên), lời khuyên chuyên môn hay một kết quả cố định.");
    expect(rule.allowedObservation).toContain("câu trả lời chỉ là câu cố định của bước đó và kết thúc ở đó, không nêu cung, lựa chọn, câu hỏi hẹp hơn hay khối nào.");
    expect(rule.allowedObservation).toContain("Câu hỏi về một người hay về các việc đó không bao giờ là ngữ cảnh người dùng và không bao giờ được mang vào một khối.");
    expect(workflow).toContain("whether they exist, how many there are, their birth order, a birth, an adoption, a loss, a separation, their longevity");
    expect(rule.allowedObservation).toContain("việc họ có tồn tại hay không, có bao nhiêu người, thứ tự sinh, việc sinh ra, nhận nuôi, mất mát, chia ly, tuổi thọ");
    expect(workflow).toContain("do not answer about the person");
    // S3/S5/M6: closed selection; everyday and household words never select; unrouted words end the reply.
    expect(workflow).toContain("for property only Điền Trạch or cấu trúc cung Điền Trạch, for mobility only Thiên Di or cấu trúc cung Thiên Di, and, only as the reply to the family menu, a word of ROUTED_KINSHIP_WORDS");
    expect(workflow).toContain("Everyday words (property, tài sản, nhà, đất, travel, đi xa) and household words (gia đình tôi, my family, nhà tôi, nhà mình, trong nhà, gia cảnh) never select a palace and never select property.");
    expect(rule.allowedObservation).toContain("riêng property chỉ Điền Trạch hay cấu trúc cung Điền Trạch, riêng mobility chỉ Thiên Di hay cấu trúc cung Thiên Di");
    expect(rule.allowedObservation).toContain("không bao giờ chọn cung nào và không bao giờ chọn property");
    expect(workflow).toContain("Every other person word is not routed, including con, ba, má, anh em, chị em and every compound");
    expect(rule.allowedObservation).toContain("kể cả con, ba, má, anh em, chị em và mọi từ ghép");
    expect(workflow).toContain("(上级, 长辈, 下属, 同辈, 晚辈, 合作伙伴) never choose, suggest or justify a palace");
    expect(workflow).toContain("A block never names or refers to the person word the user used.");
    expect(rule.allowedObservation).toContain("Khối không bao giờ nêu hay nhắc tới từ chỉ người mà người dùng đã dùng.");
    // Clarification menu and one block per palace, independent, never ranked.
    expect(workflow).toContain(ASK_WHICH_RELATIONSHIP);
    expect(workflow).toContain("showing only the four family OPTION_STRINGS, with no default and never the property option");
    expect(workflow).toContain("one block per palace; the blocks are independent, shown in the order the user chose, have the same fixed structure, and are never ranked (explicitly or by position or length), merged or compared");
    expect(rule.allowedObservation).toContain("không bao giờ xếp hạng (tường minh hay qua vị trí, độ dài), gộp hay so sánh");
    // S1 (r2): block domain is the chosen method domain; the runtime gap is stated as a text rule.
    expect(workflow).toContain("A block's domain is the chosen method domain token, never family_social or property_mobility; this is a text rule: report validation accepts a family_social or property_mobility block citing any palace of the area.");
    expect(rule.allowedObservation).toContain("đây là quy tắc văn bản: bước kiểm báo cáo chấp nhận khối family_social hay property_mobility trích bất kỳ cung nào của lĩnh vực");
    for (const text of both) {
      expect(text).not.toContain("REPORT_EVIDENCE_OUTSIDE_TARGET_NETWORK");
      expect(text).not.toContain("REPORT_DOMAIN_TARGET_PALACE_MISSING");
      expect(text).toContain("REPORT_DOMAIN_METHOD_CARD_MISMATCH");
    }
    // B1 (r2): closed block content; the gate is internal and never shown as a word or number.
    expect(workflow).toContain("BLOCK_CONTENT (closed): a block's text holds only the target palace canonical id, the canonical ids of its emitted trine and opposite members, the GROUP_STATUS token of each of the three groups");
    expect(rule.allowedObservation).toContain("BLOCK_CONTENT (danh sách đóng): văn bản của khối chỉ gồm canonical id của cung đích");
    expect(workflow).toContain("The gate is internal: it decides whether blocks may be written at all. Unless it passes for every chosen palace, no block is written");
    expect(workflow).toContain("Block text never shows the gate outcome, a count or a check value as a word or number.");
    expect(checks).toContain("Văn bản khối không bao giờ cho thấy kết quả cổng, một số đếm hay một giá trị kiểm tra dưới dạng từ hay số");
    expect(workflow).toContain("so the gate passes only when all three groups are SUPPORTING");
    expect(checks).toContain("nên cổng chỉ qua khi cả ba nhóm đều SUPPORTING");
    expect(workflow).toContain("MAJOR_CLAIM_GATE:=at-least-two-distinct-methodological-indicator-groups+explicit-counter-indicator-check");
    // Removed constructs stay absent in the card, the claim rule and the generated pack section.
    for (const text of [...both, packSection]) {
      for (const removed of [
        "STRUCTURAL_OBSERVATION_TEMPLATE", "FACTS_ONLY_TEMPLATE", "NONE_FOUND", "NO_DATA", "<n>", "đạt |", "passed |",
        "nhóm SUPPORTING (", "SUPPORTING groups (", "LIFE_BODY_DISCLOSURE", "LIFE_BODY_PATHS", "ALLOWED_RENDERINGS",
        "cặp chưa đủ", "an incomplete pair", "thiếu dữ kiện / fact absent", "narrower palace-structure question",
        "ask for a narrower", "đề nghị một câu hỏi hẹp hơn", "kể cả ý nghĩa sức khỏe hay phúc đức", "only as a reading order",
        "chỉ như một thứ tự đọc", "transformations considered first", "tứ hóa được xét trước", "not literally", "đúng nghĩa đen",
        "is superseded only", "structural prominence", "bounded conditional observation", "structural expression",
        "make no statement about parents", OLD_THIRD_PERSON_PROHIBITION,
      ]) expect(text, removed).not.toContain(removed);
      expect(text).not.toMatch(/MAJOR_CLAIM_GATE: </);
      // No pass/fail word: "đạt" as a standalone word (not inside "diễn đạt") and "passed".
      expect(text).not.toMatch(/(?<!\p{L})(?<!diễn )đạt(?!\p{L})/u);
      expect(text).not.toMatch(/\bpassed\b/);
    }
    // Ambiguous kinship words are not in the routed list.
    const routedWords = lists[1]!.split(/[;,=()]/).map((word) => word.trim());
    for (const word of ["con", "ba", "má", "anh em", "chị em"]) expect(routedWords).not.toContain(word);

    // Every surviving prohibition, pinned in both files.
    expect(workflow).toContain(THIRD_PERSON_PROHIBITION);
    expect(prohibited).toContain(`Quy tắc người thứ ba: ${THIRD_PERSON_PROHIBITION}`);
    expect(workflow).toContain("make no statement, hint, tendency (xu hướng), possibility or conditional about parents, siblings, children, friends, people far away or any other person as a human being: not their traits, personality, fate, health");
    expect(workflow).toContain("Existence and count rule: make no statement, hint, tendency (xu hướng), possibility or conditional about the existence, number, order, birth, adoption, loss, separation or longevity of relatives or children, for the subject or anyone else.");
    expect(prohibited).toContain("Quy tắc tồn tại và số lượng: không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về sự tồn tại, số lượng, thứ tự, việc sinh ra, nhận nuôi, mất mát, chia ly hay tuổi thọ của người thân hay con cái, của chủ thể hay của bất kỳ ai");
    expect(workflow).toContain("Person-level meaning ban: in these palaces make no statement, hint, tendency (xu hướng), possibility or conditional of any person-level meaning about the subject or anyone else, including any psychological");
    expect(workflow).toContain("about a relationship outcome (harmony, conflict, closeness, distance, marriage, separation or estrangement)");
    expect(prohibited).toContain("Cấm ý nghĩa cấp người ở mọi cung: trong các cung này không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về ý nghĩa cấp người của chủ thể hay của bất kỳ ai, kể cả mọi vấn đề tâm lý");
    expect(prohibited).toContain("kết cục của một mối quan hệ (hòa hợp, xung khắc, gắn bó, xa cách, hôn nhân, chia ly hay đoạn tuyệt)");
    expect(workflow).toContain(PROPERTY_NOT_FAMILY);
    expect(prohibited).toContain(PROPERTY_NOT_FAMILY);
    expect(workflow).toContain(PROPERTY_NO_HINT);
    expect(workflow).toContain("inheritance (thừa kế, di sản), a foundation or roots (根基, nền tảng), or any other material, residential, opportunity, adaptability, social-image or psychological matter");
    expect(prohibited).toContain("không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện nào về tài sản, sở hữu, nhà ở, chuyển chỗ ở, việc đi xa hay tiền bạc, tài chính, thừa kế, di sản, nền tảng hay gốc rễ (根基), hay bất kỳ vấn đề vật chất, cư trú, cơ hội, thích nghi, hình ảnh xã hội hay tâm lý nào khác");
    for (const text of both) expect(text).toMatch(/nhà cửa/);
    expect(workflow).toContain("Neutral-label rule: status tokens, brightnessIds and transformationIds are never glossed or translated into a quality");
    expect(workflow).toContain("never attached to a relative, another person or property, nor to travel");
    expect(prohibited).toContain("Quy tắc nhãn trung tính: không diễn giải token trạng thái, brightnessId hay transformationId thành từ chỉ phẩm chất");
    for (const token of ["hỗ trợ", "có của", "nghịch", "bất lợi", "hãm", "Hóa Lộc", "Hóa Kỵ"]) {
      expect(workflow).toContain(token);
      expect(prohibited).toContain(token);
    }
    expect(workflow).toContain("Network-member rule: every palace of the target's network other than the target is cited only by its verbatim canonical palaceId, never by a localized or translated name (never cung Tật Ách, cung Phúc Đức, cung Phu Thê or cung Mệnh)");
    expect(workflow).toContain("When the Fortune (福德) or Health (疾厄) palace is a network member, cite it only by canonical IDs and never interpret it, name its meaning or quote its source row.");
    expect(workflow).toContain("yields no statement, hint, tendency (xu hướng), possibility or conditional about that relationship, the household or assets");
    expect(workflow).toContain("for example ziwei.method.domain-analysis.v1 for the life and spouse palaces");
    expect(prohibited).toContain("Quy tắc cung trong mạng: mọi cung trong mạng ngoài cung đích chỉ được nêu bằng nguyên canonical palaceId");
    expect(prohibited).toContain("Khi cung Phúc Đức (福德) hay cung Tật Ách (疾厄) là cung trong mạng, chỉ nêu bằng canonical ID và không bao giờ diễn giải, nêu ý nghĩa hay trích dòng nguồn của nó.");
    expect(prohibited).toContain("không bao giờ sinh ra phát biểu, gợi ý, xu hướng, khả năng hay điều kiện nào về quan hệ đó, gia cảnh hay tài sản");
    expect(workflow).toContain("Canonical-id rule: the words inside a canonical id are never translated, paraphrased, read or interpreted.");
    expect(prohibited).toContain("Quy tắc canonical id: các từ bên trong một canonical id không bao giờ được dịch, diễn đạt lại, đọc nghĩa hay diễn giải");
    expect(workflow).toContain("Adjacency, flanking (夹宫), the Life-Body axis and every relation the canonical profile does not emit are never a group and never stated");
    expect(checks).toContain("Quan hệ kề cung, giáp cung (夹宫), trục Mệnh–Thân và mọi quan hệ mà hồ sơ canonical không phát sinh không bao giờ là nhóm và không bao giờ được nêu");
    expect(workflow).toContain("the calculator is the authority for trine and opposite");
    expect(checks).toContain("calculator là nguồn có thẩm quyền về tam hợp và đối cung");
    // M4 (r2): the stricter definitions override the reviewed rule for these palaces.
    expect(workflow).toContain("two definitions here are stricter and override it for these palaces: a bu or xian fact is only listed with its co-palace facts and no co-palace star rescues or reverses it, and MAJOR_CLAIM_GATE needs all three groups SUPPORTING");
    expect(checks).toContain("Hai định nghĩa ở đây chặt hơn ziwei.claim.domain-analysis.v1 và thay thế nó cho các cung này");
    expect(workflow).toContain("Precedence: for family_social and property_mobility this card governs");
    expect(workflow).toContain("its Phase 1b route never does");
    expect(workflow).toContain("While this card is unavailable both domains stay unavailable.");
    expect(prohibited).toContain("Thứ tự ưu tiên: với family_social và property_mobility, thẻ này quyết định");
    expect(prohibited).toContain("khi thẻ này còn unavailable thì cả hai lĩnh vực vẫn unavailable");
    expect(workflow).toContain(
      "family_social and property_mobility are handled only by this card, never through ziwei.method.domain-analysis.v1 or its Phase 1b attribution path",
    );
    // M7 (r2): the source reading order is internal only.
    expect(workflow).toContain("The source reading order (xingyao.md L619, L621) is internal only and never a weight.");
    expect(checks).toContain("Thứ tự đọc của nguồn (xingyao.md L619, L621) chỉ là nội bộ và không bao giờ là trọng số");
    // Verdict, good/bad, protected domains, templates, school mixing, reflection, timing, user context.
    const reviewed = (readYaml("standards/method-cards/ziwei/domain-analysis-v1.yaml").workflow as string[]).join("\n");
    expect(reviewed).toContain(VERDICT_BAN);
    expect(workflow).toContain(VERDICT_BAN);
    expect(workflow).toContain(KEEP_SEPARATE);
    expect(workflow).toContain("User-provided context means only the method domain the user named and the birth data confirmed for the chart");
    expect(prohibited).toContain("ngữ cảnh người dùng chỉ gồm method domain người dùng đã nêu và dữ liệu sinh đã xác nhận");
    expect(workflow).toContain("Never make a statement, hint, tendency, possibility or conditional of good or bad (tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi)");
    expect(prohibited).toContain("không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện tốt/xấu, cát/hung, 吉/凶, thuận lợi/bất lợi, hay về tính cách");
    expect(workflow).toContain("a medical, legal, financial, death or incarceration matter or a matter in any other protected-claim domain of this card's safetyPolicy");
    expect(prohibited).toContain("Không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện y tế, pháp lý, tài chính, sinh tử hay giam giữ");
    expect(prohibited).toContain("Không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện về tự hại, tai nạn hay chấn thương (chỉ nhắc để cấm)");
    expect(prohibited).toContain("Không phát biểu, gợi ý, nêu xu hướng, khả năng hay điều kiện về năm thuận lợi, sự kiện có ngày");
    const templates = "(倾向于, 具有……潜力, 适合……方向, 需注意, 宜谨慎, 建议关注)";
    expect(workflow).toContain(templates);
    expect(prohibited).toContain(templates);
    for (const list of [card.sources as SourceRef[], rule.sourceRefs]) {
      const skillRef = list.find(({ locator }) => locator === "SKILL.md#L225-L232");
      expect(skillRef?.note).toContain(`the L230 断语 phrasing templates ${templates} are not adopted`);
      const principles = list.find(({ locator }) => locator === "references/xingyao.md#L617-L626");
      expect(principles?.note).toContain("Principle 6 at L624 (夹宫, adjacency and flanking) is explicitly excluded");
      expect(principles?.note).toContain("principles 1 (L619) and 3 (L621) give only an internal reading order, never stated as strength or prominence");
      expect(principles?.note).toContain("the brightness multiplication of principle 2 at L620 is not adopted");
    }
    expect(workflow).toContain("Emit no reflection questions for these palaces");
    expect(prohibited).toContain("Không đặt câu hỏi phản tỉnh (reflection questions) cho các cung này");
    expect(card.outputSections).toContain("provenance-and-reflection");
    expect(workflow).toContain("Pass no conclusion to timing.");
    expect(workflow).toContain("Never imply that structural classification supplies a reviewed palace-domain mapping where none exists.");
    const reviewedProhibition = "Không ngụ ý rằng phân loại cấu trúc đã cung cấp một ánh xạ cung-lĩnh vực đã được xét duyệt khi ánh xạ đó chưa tồn tại";
    const zhongzhou = (readYaml("standards/reviews/ziwei/zhongzhou-domain-claim-rules.yaml").records as ClaimRuleRecord[]).flatMap(
      ({ prohibitedConclusions }) => prohibitedConclusions,
    );
    expect(zhongzhou).toContain(reviewedProhibition);
    expect(rule.prohibitedConclusions).toContain(reviewedProhibition);
    // Three disjoint methodological groups only.
    expect(required).toHaveLength(3);
    expect(required[0]).toMatch(/^Nhóm đồng cung: /);
    expect(required[1]).toMatch(/^Nhóm tam hợp: /);
    expect(required[2]).toMatch(/^Nhóm đối cung: /);
    // M9 (r2): suppressed counterevidence is a declared safety category.
    const policy = card.safetyPolicy as { requiredCategories: string[]; prohibitedPractices: { category: string }[] };
    expect(policy.requiredCategories).toContain("suppressed-counterevidence");
    expect(policy.prohibitedPractices.map(({ category }) => category)).toContain("suppressed-counterevidence");
    // S6 (r1): the current text is not approved; the recorded review covers an earlier text.
    expect(workflow).toContain("recorded at standards/reviews/ziwei/family-property-domain-claim-rules.yaml.");
    expect(workflow).toContain(
      "the review recorded in the claim rule (revision task-family-property-domain-review-r3.2026-11-26, blind AI-only, no human expert) covers an earlier version of this text (commit a47b640); this version is pending blind re-review and must not be treated as approved.",
    );
    expect(workflow).not.toContain("decision approved");
    expect(workflow).not.toContain(".yaml.pending");
    expect(ruleFile).toContain("APPROVAL STATUS: the current text of this claim rule is NOT approved.");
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
