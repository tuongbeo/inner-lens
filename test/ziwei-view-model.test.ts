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
    expect(view.plainText).toContain("Tiểu Hạn: 12, 24, 36, 48, 60, 72, 84, 96, 108, 120");
  });

  it("translates every remaining adjective/decorative star iztro can place in a natal chart", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    const allStars = view.palaces.flatMap((palace) => [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]);
    const bySource = Object.fromEntries(allStars.map((star) => [star.name.source, star.name.translated]));
    expect(bySource["天厨"]).toBe("Thiên Trù");
    expect(bySource["天月"]).toBe("Thiên Nguyệt");
    expect(bySource["蜚廉"]).toBe("Phi Liêm");
    expect(bySource["天喜"]).toBe("Thiên Hỷ");
    expect(bySource["咸池"]).toBe("Hàm Trì");
    expect(bySource["恩光"]).toBe("Ân Quang");
    expect(bySource["天德"]).toBe("Thiên Đức");
    expect(bySource["凤阁"]).toBe("Phụng Các");
    expect(bySource["台辅"]).toBe("Đài Phụ");
    expect(bySource["寡宿"]).toBe("Quả Tú");
    expect(bySource["阴煞"]).toBe("Âm Sát");
    expect(bySource["年解"]).toBe("Niên Giải");
    expect(bySource["天贵"]).toBe("Thiên Quý");
    expect(bySource["天寿"]).toBe("Thiên Thọ");
    expect(bySource["破碎"]).toBe("Phá Toái");
    expect(bySource["解神"]).toBe("Giải Thần");
    expect(bySource["天福"]).toBe("Thiên Phúc");
    expect(bySource["截路"]).toBe("Triệt Lộ");
    expect(bySource["三台"]).toBe("Tam Thai");
    expect(bySource["八座"]).toBe("Bát Tọa");
    expect(bySource["天空"]).toBe("Thiên Không");
    expect(bySource["空亡"]).toBe("Không Vong");
    expect(bySource["孤辰"]).toBe("Cô Thần");
    expect(bySource["天刑"]).toBe("Thiên Hình");
    expect(bySource["天伤"]).toBe("Thiên Thương");
    expect(bySource["红鸾"]).toBe("Hồng Loan");
    expect(bySource["天才"]).toBe("Thiên Tài");
    expect(bySource["龙池"]).toBe("Long Trì");
    expect(bySource["华盖"]).toBe("Hoa Cái");
    expect(bySource["旬空"]).toBe("Tuần Không");
    expect(bySource["天使"]).toBe("Thiên Sứ");
    expect(bySource["天巫"]).toBe("Thiên Vu");
    expect(bySource["天官"]).toBe("Thiên Quan");
    expect(bySource["月德"]).toBe("Nguyệt Đức");
    expect(bySource["天姚"]).toBe("Thiên Diêu");
    expect(bySource["封诰"]).toBe("Phong Cáo");
    expect(bySource["天哭"]).toBe("Thiên Khốc");
    expect(bySource["天虚"]).toBe("Thiên Hư");
  });

  it("preserves unknown engine values and explicitly marks them untranslated", async () => {
    const raw = structuredClone(await canonicalRaw()) as any;
    raw.palaces[0].majorStars[0].name = "Unknown Star";
    raw.palaces[0].majorStars[0].brightness = "Unknown Brightness";
    const star = createZiweiViewModel(raw).palaces[0]!.majorStars[0]!;
    expect(star.name).toEqual({ source: "Unknown Star", translated: "Unknown Star", isTranslated: false });
    expect(star.brightness).toEqual({ source: "Unknown Brightness", translated: "Unknown Brightness", isTranslated: false });
  });

  it("tolerates a missing changsheng12, decadal, or Nạp Âm instead of failing the whole chart closed", async () => {
    const raw = structuredClone(await canonicalRaw()) as any;
    delete raw.palaces[0].changsheng12;
    delete raw.palaces[0].decadal;
    delete raw.identity.mingNaYin;
    const view = createZiweiViewModel(raw);
    expect(view.palaces[0]!.changsheng12).toEqual({ source: "", translated: "", isTranslated: false });
    expect(view.palaces[0]!.decadal).toEqual({ ageRange: [0, 0], heavenlyStem: "", earthlyBranch: "" });
    expect(view.identity.mingNaYin).toBe("");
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
