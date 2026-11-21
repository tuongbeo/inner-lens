import { describe, expect, it } from "vitest";
import { ATTRIBUTION_SHORT_MAX_CHARS, lintAttributionDetail, lintAttributionText } from "../../src/standards/attribution-lint.js";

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

describe("layered attribution lint", () => {
  const detail = {
    searchScope: "Đã rà soát toàn văn bản đã ghim.",
    machineCondition: "Chỉ xét can tháng lộ Chính Quan.",
    variants: [{ sourceId: "classic.a", locator: "quyển 3, tờ 12/14", quote: "官星透幹" }],
    limits: ["Chỉ một nguồn nêu điều này."] as [string, ...string[]],
  };

  it("caps the short layer at 420 code points, counting astral characters once", () => {
    expect(ATTRIBUTION_SHORT_MAX_CHARS).toBe(420);
    const base = "Theo 《子平真詮》: ";
    const ok = base + "𠮷".repeat(ATTRIBUTION_SHORT_MAX_CHARS - [...base].length);
    expect(lintAttributionText(ok)).toEqual([]);
    expect(lintAttributionText(ok + "𠮷").join(";")).toContain("exceeds 420 code points (found 421)");
  });

  it("bans đối chiếu case-insensitively in the short layer", () => {
    expect(lintAttributionText("Theo 《子平真詮》, Đối chiếu với khuôn phép.").join(";")).toContain("đối chiếu");
  });

  it("accepts a clean detail layer and ignores numeric locators in variants", () => {
    expect(lintAttributionDetail(detail)).toEqual([]);
  });

  it("applies the banned phrase and the existing patterns to every detail string", () => {
    expect(lintAttributionDetail({ ...detail, searchScope: "đối chiếu toàn văn" }).join(";")).toContain("đối chiếu");
    expect(lintAttributionDetail({ ...detail, machineCondition: "khớp 80%" }).join(";")).toMatch(/machineCondition .*percent/);
    expect(lintAttributionDetail({ ...detail, limits: ["ok", "chắc chắn đúng"] }).join(";")).toMatch(/limits\[1\] .*certainty/);
    expect(lintAttributionDetail({ ...detail, limits: ["Văn bản năm 1990."] }).join(";")).toMatch(/limits\[0\] .*date or year/);
  });

  it("does not require the Theo opener in the detail layer", () => {
    expect(lintAttributionDetail(detail).join(";")).not.toContain("must start with");
  });
});

describe("relationship wording lint", () => {
  const groups: Array<[string, string[]]> = [
    ["relationship wording: marriage event", ["ly hôn", "tái hôn", "chia ly", "khắc vợ", "sinh ly", "tử biệt", "生離", "死別", "二婚", "克妻", "剋妻", "刑克", "三度作新郎"]],
    ["relationship wording: third-party looks or age", ["xinh đẹp", "nhan sắc", "lớn tuổi hơn", "美容", "貌美", "年長", "年少"]],
    ["relationship wording: marriage timing", ["kết hôn sớm", "lấy chồng muộn", "早娶", "遲娶", "晚娶"]],
    ["relationship wording: third-party virtue", ["ngoại tình", "không đoan chính", "私通", "不正"]],
    ["relationship wording: finance from marriage", ["nhờ vợ mà", "因妻得財"]],
    ["relationship wording: relationship quality or harmony", ["hòa thuận", "hạnh phúc", "êm ấm", "trắc trở", "sóng gió", "bất hòa", "bền lâu", "gắn bó trọn đời", "諧老", "內助", "欠和", "和氣", "不和", "和順", "和顺", "夫妻不和"]],
    ["relationship wording: good or bad evaluation", ["cát", "hung", "tốt", "xấu", "đẹp", "đắc địa", "hãm địa", "吉", "凶", "不美"]],
    ["relationship wording: partner attributes", ["hiền thục", "hiền lương", "bất hiền", "giàu có", "địa vị", "xuất thân", "nghề nghiệp của bạn đời", "át chồng", "át vợ", "chồng quyền", "vợ chồng quyền", "貴妻", "妻奪夫權", "旺夫"]],
    ["relationship wording: subject love life or morals", ["chung thủy", "thủy chung", "đào hoa", "nhiều vợ", "nhiều chồng", "nhiều mối", "桃花", "多妻", "淫"]],
    ["relationship wording: variants", ["khắc chồng", "nhỏ tuổi hơn", "kết hôn muộn", "去產", "去产"]],
    ["relationship wording: advice on whom to choose", ["nên chọn người", "nên lấy người", "nên kết hôn với", "宜娶"]],
  ];

  for (const [reason, fragments] of groups) {
    it.each(fragments)(`flags %s with reason "${reason}" for topic relationship`, (fragment) => {
      const text = `Theo 《紫微斗數全書》, cách này thường được gán với ${fragment}.`;
      expect(lintAttributionText(text, "relationship")).toEqual(expect.arrayContaining([expect.stringContaining(reason)]));
      expect(lintAttributionDetail({ searchScope: text, machineCondition: "ok", limits: [], variants: [] } as never, "relationship")).toEqual(
        expect.arrayContaining([expect.stringContaining(reason)]),
      );
    });

    it.each(fragments)("does not flag %s for topic career (default)", (fragment) => {
      const text = `Theo 《紫微斗數全書》, cách này thường được gán với ${fragment}.`;
      expect(lintAttributionText(text)).toEqual([]);
      expect(lintAttributionText(text, "career")).toEqual([]);
    });
  }

  it("a clean relationship sentence passes", () => {
    expect(
      lintAttributionText("Theo 《紫微斗數全書》, cung Phu Thê có Thiên Phủ thường được nhắc tới trong mục 三妻妾 「天府」", "relationship"),
    ).toEqual([]);
  });

  it("does not false-positive common unrelated Vietnamese words in relationship text", () => {
    const text = "Theo 《紫微斗數全書》, hưng thịnh, hùng vĩ, hạnh kiểm, quyền lực, nhiều năm quan sát, hiền triết.";
    expect(lintAttributionText(text, "relationship")).toEqual([]);
  });

  it("flags lintAttributionDetail machineCondition and limits for the new groups", () => {
    const detail = (over: object) => ({ searchScope: "ok", machineCondition: "ok", limits: [], variants: [], ...over }) as never;
    expect(lintAttributionDetail(detail({ machineCondition: "cung hòa thuận" }), "relationship").join(";")).toMatch(/machineCondition .*quality/);
    expect(lintAttributionDetail(detail({ limits: ["ok", "宜娶"] }), "relationship").join(";")).toMatch(/limits\[1\] .*advice on whom/);
    expect(lintAttributionDetail(detail({ machineCondition: "cung hòa thuận" }))).toEqual([]);
  });
});
