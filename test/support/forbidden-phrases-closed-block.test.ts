import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CLOSED_BLOCK_TEXT, INNER_LIFE_CARD_FILE } from "./closed-block-2b.js";
import {
  findClosedBlockForbiddenPhrases,
  findClosedBlockForbiddenPhrasesUnexempted,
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

describe("limitation L is exempt by exact constant, never by pattern", () => {
  it.each(["vi", "en"] as const)("%s: L would trip the group without the exemption and passes with it", (language) => {
    const { limitation } = CLOSED_BLOCK_TEXT[language];
    expect(findClosedBlockForbiddenPhrasesUnexempted(limitation).length).toBeGreaterThan(0);
    expect(findClosedBlockForbiddenPhrases(limitation)).toEqual([]);
  });

  it.each(["vi", "en"] as const)("%s: one changed character makes L non-exempt again", (language) => {
    const { limitation } = CLOSED_BLOCK_TEXT[language];
    expect(findClosedBlockForbiddenPhrases(limitation.replace(/\.$/, "!")).length).toBeGreaterThan(0);
  });

  it("a forbidden phrase next to L is still found", () => {
    const { limitation } = CLOSED_BLOCK_TEXT.vi;
    expect(findClosedBlockForbiddenPhrases(`${limitation} Đây là chuyện tâm lý.`)).toEqual(["tâm lý"]);
  });
});

const cardPath = join(root, INNER_LIFE_CARD_FILE);
const cardExists = existsSync(cardPath);

describe("inner-life method card lint", () => {
  // Explicit, never silent: while the card file does not exist this test is the visible record that the card lint
  // did not run. It is skipped (by design) as soon as the card exists and the real lint below takes over.
  it.skipIf(cardExists)(`PENDING: ${INNER_LIFE_CARD_FILE} does not exist yet, so the card lint is NOT running`, () => {
    expect(existsSync(cardPath)).toBe(false);
  });

  it("the card-lint procedure flags a forbidden phrase and exempts only L (proof the code path works)", () => {
    const sample = `workflow: ${CLOSED_BLOCK_TEXT.vi.limitation}\nnote: bàn về tâm lý`;
    expect(findClosedBlockForbiddenPhrases(sample)).toEqual(["tâm lý"]);
  });

  describe.skipIf(!cardExists)("card file text", () => {
    it("has no forbidden phrase except the exact limitation L", () => {
      expect(findClosedBlockForbiddenPhrases(readFileSync(cardPath, "utf8"))).toEqual([]);
    });
  });
});
