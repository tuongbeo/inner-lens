import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createZiweiViewModel } from "../src/presentation/ziwei-view-model.js";

async function canonicalRaw() {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { subjectName: "Nguyễn An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", place: "Hà Nội", gender: "M" },
  });
  return result.rawProfile;
}

describe("createZiweiViewModel", () => {
  it("maps a complete chart to twelve deterministic display palaces", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    expect(view.kind).toBe("ziwei-view-model");
    expect(view.subject).toEqual({ label: "Nguyễn An", gender: "M" });
    expect(view.palaces).toHaveLength(12);
    expect(new Set(view.palaces.map((palace) => `${palace.position.row}:${palace.position.column}`)).size).toBe(12);
    for (const palace of view.palaces) {
      for (const star of [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]) {
        expect(star).toEqual(expect.objectContaining({
          name: expect.objectContaining({ source: expect.any(String), translated: expect.any(String), isTranslated: expect.any(Boolean) }),
          brightness: expect.objectContaining({ source: expect.any(String), translated: expect.any(String), isTranslated: expect.any(Boolean) }),
          type: expect.any(String), scope: expect.any(String),
        }));
      }
    }
    const stars = view.palaces.flatMap((palace) => palace.majorStars);
    const liemTrinh = stars.find((star) => star.name.source === "廉贞");
    const thienTuong = stars.find((star) => star.name.source === "天相");
    expect(liemTrinh?.brightness.translated).toBe("Bình");
    expect(thienTuong?.brightness.translated).toBe("Miếu");
    expect(view.plainText).toContain("Nguyễn An");
    expect(view.plainText.split("\n")).toHaveLength(16);
  });

  it("translates stem/branch, five-elements class, and soul/body main stars to Hán-Việt", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    const soulPalace = view.palaces.find((palace) => palace.isSoulPalace);
    expect(soulPalace?.heavenlyStem).toBe("Kỷ");
    expect(soulPalace?.earthlyBranch).toBe("Mão");
    expect(view.identity.fiveElementsClass).toBe("Thổ Ngũ Cục");
    expect(view.identity.soulMainStar).toBe("Văn Khúc");
    expect(view.identity.bodyMainStar).toBe("Hỏa Tinh");
    expect(view.plainText).toContain("(Kỷ Mão)");
    expect(view.identity.mingNaYin).toBe("Lộ Bàng Thổ");
    expect(view.plainText).toContain("Nạp Âm: Lộ Bàng Thổ");
  });

  it("translates the auxiliary soft/tough/special stars, not just the fourteen major stars", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    const allStars = view.palaces.flatMap((palace) => [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]);
    const bySource = Object.fromEntries(allStars.map((star) => [star.name.source, star.name.translated]));
    expect(bySource["天钺"]).toBe("Thiên Việt");
    expect(bySource["陀罗"]).toBe("Đà La");
    expect(bySource["禄存"]).toBe("Lộc Tồn");
    expect(bySource["天马"]).toBe("Thiên Mã");
    expect(bySource["地劫"]).toBe("Địa Kiếp");
    expect(bySource["擎羊"]).toBe("Kình Dương");
    expect(bySource["天魁"]).toBe("Thiên Khôi");
    expect(bySource["地空"]).toBe("Địa Không");
  });

  it("surfaces Đại Vận, Trường Sinh, and Tiểu Hạn per palace", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    const soulPalace = view.palaces.find((palace) => palace.isSoulPalace)!;
    expect(soulPalace.changsheng12.translated).toBe("Tử");
    expect(soulPalace.decadal).toEqual({ ageRange: [5, 14], heavenlyStem: "Kỷ", earthlyBranch: "Mão" });
    expect(soulPalace.tieuHan).toEqual([12, 24, 36, 48, 60, 72, 84, 96, 108, 120]);
    expect(view.plainText).toContain("Đại Vận 5–14 (Kỷ Mão)");
    expect(view.plainText).toContain("Trường Sinh: Tử");
  });

  it("preserves unknown engine values and explicitly marks them untranslated", async () => {
    const raw = structuredClone(await canonicalRaw()) as any;
    raw.palaces[0].majorStars[0].name = "Unknown Star";
    raw.palaces[0].majorStars[0].brightness = "Unknown Brightness";
    const star = createZiweiViewModel(raw).palaces[0]!.majorStars[0]!;
    expect(star.name).toEqual({ source: "Unknown Star", translated: "Unknown Star", isTranslated: false });
    expect(star.brightness).toEqual({ source: "Unknown Brightness", translated: "Unknown Brightness", isTranslated: false });
  });

  it("fails closed for partial, duplicate, or unconfirmed identity data", async () => {
    const partial = structuredClone(await canonicalRaw()) as any;
    partial.palaces.pop();
    expect(() => createZiweiViewModel(partial)).toThrow("exactly 12 palaces");
    const duplicate = structuredClone(await canonicalRaw()) as any;
    duplicate.palaces[1].index = duplicate.palaces[0].index;
    expect(() => createZiweiViewModel(duplicate)).toThrow("unique integers");
    const unnamed = structuredClone(await canonicalRaw()) as any;
    delete unnamed.input.subjectName;
    expect(createZiweiViewModel(unnamed).subject.label).toBe("Đương số chưa nêu tên");
    expect(() => createZiweiViewModel({ system: "bazi" })).toThrow("input is missing");
  });
});
