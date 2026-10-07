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

  // Final review I2: spec §4.5(5) also bans specific dates; the lint had no date pattern.
  it.each(["năm 2026", "2027", "ngày 15", "tháng 3", "1/9", "01-09-1991", "1991-09-01", "2026年", "3月", "15日"])(
    "rejects a specific date or year %s",
    (fragment) => {
      expect(lintAttributionText(`Theo 《子平真詮》, cách này thường được gán với ${fragment}.`)).toEqual(
        expect.arrayContaining([expect.stringMatching(/specific date/)]),
      );
    },
  );

  it.each(["Chính Quan lộ can tháng", "can năm và can giờ", "nguyệt lệnh", "lệnh tháng", "月令", "年干", "日時次之"])(
    "does not flag pillar vocabulary without a number: %s",
    (fragment) => {
      expect(lintAttributionText(`Theo 《子平真詮》, ${fragment} thường được gán với khuôn phép.`)).toEqual([]);
    },
  );
});
