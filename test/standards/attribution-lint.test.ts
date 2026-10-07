import { describe, expect, it } from "vitest";
import { lintAttributionText } from "../../src/standards/attribution-lint.js";

describe("lintAttributionText", () => {
  it("accepts a source-attributed, hedged sentence", () => {
    expect(lintAttributionText("Theo 《子平真詮》, Chính Quan lộ can tháng thường được gán với vai trò có khuôn phép trong công việc.")).toEqual([]);
  });

  it("rejects text that does not start with the attribution opener", () => {
    expect(lintAttributionText("Chính Quan lộ can tháng thường được gán với công việc.").length).toBeGreaterThan(0);
  });

  it.each(["85%", "8/10", "9 điểm", "điểm 7"])("rejects score-like text %s", (fragment) => {
    expect(lintAttributionText(`Theo 《子平真詮》, cấu trúc này ${fragment}.`).length).toBeGreaterThan(0);
  });

  it.each(["Bạn chắc chắn sẽ thăng chức", "nhất định thành công", "sẽ thành công", "đảm bảo"])(
    "rejects certainty phrase %s",
    (fragment) => {
      expect(lintAttributionText(`Theo 《子平真詮》, ${fragment}.`).length).toBeGreaterThan(0);
    },
  );

  it.each(["bệnh", "kiện tụng", "đầu tư", "tử vong", "tù", "tự tử", "tai nạn"])(
    "rejects protected-claim keyword %s",
    (keyword) => {
      expect(lintAttributionText(`Theo 《子平真詮》, cách này thường gắn với ${keyword}.`).length).toBeGreaterThan(0);
    },
  );

  it("does not flag protected keywords inside unrelated words", () => {
    expect(lintAttributionText("Theo 《子平真詮》, cách này thường gắn với sự tập trung trong công việc.")).toEqual([]);
  });
});
