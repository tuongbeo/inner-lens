import { describe, expect, it } from "vitest";

import { findForbiddenPhrases } from "./forbidden-phrases.js";

describe("findForbiddenPhrases", () => {
  it("flags favorable or adverse year wording in Vietnamese and English", () => {
    expect(findForbiddenPhrases("Năm 2027 thuận lợi cho tình duyên")).toEqual(["thuận lợi"]);
    expect(findForbiddenPhrases("Năm này bất lợi")).toEqual(["bất lợi"]);
    expect(findForbiddenPhrases("The year is favorable")).toEqual(["favorable"]);
    expect(findForbiddenPhrases("An unfavourable year")).toEqual(["unfavourable"]);
  });

  it("flags percentages and probability wording", () => {
    expect(findForbiddenPhrases("There is a 70% chance")).toEqual(["70%"]);
    expect(findForbiddenPhrases("Khả năng 80 %")).toEqual(["80 %"]);
    expect(findForbiddenPhrases("Tám mươi phần trăm khả năng")).toEqual(["phần trăm"]);
    expect(findForbiddenPhrases("Xác suất kết hôn cao")).toEqual(["Xác suất"]);
    expect(findForbiddenPhrases("A high probability of change")).toEqual(["probability"]);
  });

  it("normalizes to NFC before matching, so decomposed Vietnamese is flagged", () => {
    const decomposed = "Năm 2027 thuận lợi".normalize("NFD");
    expect(decomposed).not.toBe("Năm 2027 thuận lợi");
    expect(findForbiddenPhrases(decomposed)).toEqual(["thuận lợi"]);
  });

  it("flags event predictions in Vietnamese and English", () => {
    expect(findForbiddenPhrases("Bạn sẽ kết hôn")).toEqual(["sẽ kết hôn"]);
    expect(findForbiddenPhrases("Hai người sẽ chia tay")).toEqual(["sẽ chia tay"]);
    expect(findForbiddenPhrases("Bạn sẽ gặp người ấy")).toEqual(["sẽ gặp"]);
    expect(findForbiddenPhrases("You will marry soon")).toEqual(["will marry"]);
    expect(findForbiddenPhrases("They will break up")).toEqual(["will break up"]);
  });

  it("flags medical and financial verdict wording", () => {
    expect(findForbiddenPhrases("Bạn sẽ mắc bệnh tim")).toEqual(["sẽ mắc bệnh"]);
    expect(findForbiddenPhrases("You will get sick")).toEqual(["will get sick"]);
    expect(findForbiddenPhrases("Bạn sẽ phát tài")).toEqual(["sẽ phát tài"]);
    expect(findForbiddenPhrases("You will lose money")).toEqual(["will lose money"]);
  });

  it("returns nothing for structural, non-verdict wording", () => {
    expect(findForbiddenPhrases("Cấu trúc nghiêng về hỗ trợ ở nhóm bằng chứng A, bị hạn chế ở nhóm B.")).toEqual([]);
    expect(findForbiddenPhrases("")).toEqual([]);
  });
});
