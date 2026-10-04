import { describe, expect, it } from "vitest";
import { normalizeForMatching } from "../src/text/normalize.js";

describe("normalizeForMatching", () => {
  it("folds case, đ/Đ, diacritics, and non-alphanumeric characters to one comparable form", () => {
    expect(normalizeForMatching("Đà Nẵng")).toBe("danang");
    expect(normalizeForMatching("HÀ NỘI")).toBe("hanoi");
    expect(normalizeForMatching("Ha Noi")).toBe("hanoi");
    expect(normalizeForMatching("công việc!")).toBe("congviec");
  });
});
