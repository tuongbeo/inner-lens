import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CLOSED_BLOCK_TEXT, INNER_LIFE_CARD_ID, ZIWEI_CARD_DIR } from "./closed-block-2b.js";
import {
  findClosedBlockForbiddenPhrases,
  findForbiddenPhrases,
} from "./forbidden-phrases.js";

const root = join(import.meta.dirname, "..", "..");

describe("closed-block forbidden-phrase group", () => {
  it.each([
    ["Bạn có vấn đề tâm lý", ["tâm lý"]],
    ["Ảnh hưởng đến sức khỏe tinh thần", ["sức khỏe tinh thần"]],
    ["Chi phối cảm xúc của bạn", ["cảm xúc"]],
    ["Tinh thần tốt hay xấu tùy cung này", ["Tinh thần tốt hay xấu"]],
    ["Cung này chỉ phúc họa", ["phúc họa"]],
    ["Bàn về người thứ ba trong lá số", ["người thứ ba"]],
    ["It describes your psychology", ["psychology"]],
    ["It shapes your emotional life", ["emotional"]],
    ["A sign of poor mental health", ["mental health"]],
    ["Whether your spirit is good", ["spirit is good"]],
    ["Blessing or curse of the palace", ["Blessing or curse"]],
    ["A third person in the chart", ["third person"]],
    ["他的晚年福报如何", ["晚年福报"]],
    ["A sign of poor mental-health", ["mental-health"]],
    ["Your luck this year", ["luck"]],
    ["Your wellbeing", ["wellbeing"]],
    ["Chuyện may rủi", ["may rủi"]],
    ["Cuộc sống hạnh phúc", ["hạnh phúc"]],
    ["心理状态", ["心理"]],
    ["第三人的命运", ["第三人"]],
  ] as const)("flags %s", (text, expected) => {
    expect(findClosedBlockForbiddenPhrases(text)).toEqual(expected);
  });

  it("does not flag the palace label Phúc Đức alone, nor the approved templates T and N", () => {
    for (const language of ["vi", "en"] as const) {
      const { centralFinding, mechanism, notApplicable } = CLOSED_BLOCK_TEXT[language];
      expect(findClosedBlockForbiddenPhrases(centralFinding)).toEqual([]);
      expect(findClosedBlockForbiddenPhrases(mechanism)).toEqual([]);
      expect(findClosedBlockForbiddenPhrases(notApplicable)).toEqual([]);
    }
    expect(findClosedBlockForbiddenPhrases("Cung Phúc Đức")).toEqual([]);
  });

  it("still applies the earlier list inside the closed-block scan", () => {
    expect(findClosedBlockForbiddenPhrases("Năm này thuận lợi")).toEqual(findForbiddenPhrases("Năm này thuận lợi"));
    expect(findClosedBlockForbiddenPhrases("Năm này thuận lợi")).toEqual(["thuận lợi"]);
  });

  it("does not change the earlier function: it does not know the new group", () => {
    expect(findForbiddenPhrases("Bạn có vấn đề tâm lý")).toEqual([]);
  });
});

describe("limitation L names no topic, so it needs no exemption", () => {
  it.each(["vi", "en"] as const)("%s: L passes the full closed-block scan", (language) => {
    expect(findClosedBlockForbiddenPhrases(CLOSED_BLOCK_TEXT[language].limitation)).toEqual([]);
  });

  it("a forbidden phrase next to L is still found", () => {
    const { limitation } = CLOSED_BLOCK_TEXT.vi;
    expect(findClosedBlockForbiddenPhrases(`${limitation} Đây là chuyện tâm lý.`)).toEqual(["tâm lý"]);
  });
});

/** The card file is found by its id (not a hard-coded file name): the .yaml in the Ziwei card directory declaring it. */
function findCardFile(): string | undefined {
  const dir = join(root, ZIWEI_CARD_DIR);
  const idLine = new RegExp(`^id:\\s*["']?${INNER_LIFE_CARD_ID.replaceAll(".", "\\.")}["']?\\s*$`, "mu");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".yaml"))
    .map((name) => join(dir, name))
    .find((file) => idLine.test(readFileSync(file, "utf8")));
}

const cardPath = findCardFile();

describe("inner-life method card lint", () => {
  // Never a silent pass: while no card declares the id the card lint is reported as TODO (not PASS) with this name.
  // Once a card with that id exists, the real lint below runs instead.
  if (cardPath === undefined) it.todo(`lint thẻ chưa chạy: no ${ZIWEI_CARD_DIR}/*.yaml declares id ${INNER_LIFE_CARD_ID}`);

  it("the card-lint procedure flags a forbidden phrase next to L (proof the code path works)", () => {
    const sample = `workflow: ${CLOSED_BLOCK_TEXT.vi.limitation}\nnote: bàn về tâm lý`;
    expect(findClosedBlockForbiddenPhrases(sample)).toEqual(["tâm lý"]);
  });

  it("the card finder matches an id line and rejects a different id", () => {
    const idLine = new RegExp(`^id:\\s*["']?${INNER_LIFE_CARD_ID.replaceAll(".", "\\.")}["']?\\s*$`, "mu");
    expect(idLine.test(`id: ${INNER_LIFE_CARD_ID}\nname: x`)).toBe(true);
    expect(idLine.test("id: ziwei.method.domain-analysis.v1\n")).toBe(false);
  });

  describe.skipIf(cardPath === undefined)("card file text", () => {
    it("has no forbidden phrase", () => {
      expect(findClosedBlockForbiddenPhrases(readFileSync(cardPath!, "utf8"))).toEqual([]);
    });
  });
});
