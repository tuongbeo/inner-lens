import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createZiweiViewModel } from "../src/presentation/ziwei-view-model.js";
import { renderZiweiSvg } from "../src/presentation/ziwei-svg.js";

async function canonicalRaw() {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { subjectName: "Nguyễn An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", place: "Hà Nội", gender: "M" },
  });
  return result;
}

async function canonicalDisplay() {
  return structuredClone((await canonicalRaw()).display) as any;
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

  it("adds a Vietnamese lunarVi date beside the unchanged Han lunar string", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    expect(view.dates.lunar).toBe("一九九〇年腊月十七");
    expect(view.dates.lunarVi).toBe("17 tháng Chạp năm 1990");
    const dateLine = view.plainText.split("\n")[1]!;
    expect(dateLine).toContain("Âm lịch: 17 tháng Chạp năm 1990");
    const lunarSegment = /Âm lịch: ([^;]*)/.exec(dateLine)![1]!;
    expect(lunarSegment).not.toMatch(/[㐀-鿿]/);
  });

  it("adds a Vietnamese chineseVi Can Chi beside the unchanged Han chinese string", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    expect(view.dates.chinese).toBe("庚午 己丑 壬寅 庚戌");
    expect(view.dates.chineseVi).toBe("Canh Ngọ, Kỷ Sửu, Nhâm Dần, Canh Tuất");
    expect(view.dates.chineseVi).not.toMatch(/[㐀-鿿]/);
    const dateLine = view.plainText.split("\n")[1]!;
    const segment = /Can Chi \(năm, tháng, ngày, giờ\): (.*)$/.exec(dateLine)![1]!;
    expect(segment).toBe(view.dates.chineseVi);
    expect(segment).not.toMatch(/[㐀-鿿]/);
    expect(dateLine).not.toMatch(/[㐀-鿿]/);
  });

  it("sets chineseVi to null and omits the Can Chi segment when the Han string is unparsable", async () => {
    const display = await canonicalDisplay();
    display.dates.chinese = "không rõ";
    const view = createZiweiViewModel(display);
    expect(view.dates.chineseVi).toBeNull();
    expect(view.dates.chinese).toBe("không rõ");
    expect(view.plainText).not.toContain("Can Chi");
    expect(view.plainText.split("\n")[1]).toMatch(/^Dương lịch: [^;]+; Âm lịch: [^;]+$/);
    const display2 = await canonicalDisplay();
    display2.dates.chinese = "庚午 丁丑 辛未";
    const legacy = createZiweiViewModel(display2);
    expect(legacy.plainText.split("\n")[1]).not.toMatch(/[㐀-鿿]/);
  });

  it("shows only the solar date on the first date line when lunarVi and chineseVi are both null", async () => {
    const display = await canonicalDisplay();
    display.dates.lunar = "không rõ";
    display.dates.chinese = "không rõ";
    const view = createZiweiViewModel(display);
    expect(view.dates.lunarVi).toBeNull();
    expect(view.dates.chineseVi).toBeNull();
    expect(view.plainText.split("\n")[1]).toBe(`Dương lịch: ${view.dates.solar}`);
  });

  it("sets lunarVi to null and omits the Âm lịch segment when the lunar string is unparsable", async () => {
    const display = await canonicalDisplay();
    display.dates.lunar = "không rõ";
    const view = createZiweiViewModel(display);
    expect(view.dates.lunarVi).toBeNull();
    expect(view.plainText).not.toContain("Âm lịch");
    expect(view.plainText.split("\n")[1]).toMatch(/^Dương lịch: [^;]+; Can Chi \(năm, tháng, ngày, giờ\): \S/);
    const display2 = await canonicalDisplay();
    display2.dates.lunar = "一九九〇年腊月三十一";
    expect(createZiweiViewModel(display2).plainText).not.toContain("一九九〇年腊月三十一");
  });

  it("translates stem/branch, five-elements class, and soul/body main stars to Hán-Việt", async () => {
    const view = createZiweiViewModel(await canonicalRaw());
    const soulPalace = view.palaces.find((palace) => palace.isSoulPalace);
    expect(soulPalace?.heavenlyStem).toBe("Kỷ");
    expect(soulPalace?.earthlyBranch).toBe("Mão");
    expect(view.identity.fiveElementsClass).toBe("Thổ Ngũ Cục");
    expect(view.identity.soulMainStar).toBe("Phá Quân");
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
    const raw = await canonicalDisplay();
    const expectedNames = [
      "天厨", "天月", "蜚廉", "天喜", "咸池", "恩光", "天德", "凤阁", "台辅", "寡宿", "阴煞", "年解",
      "天贵", "天寿", "破碎", "解神", "天福", "截路", "三台", "八座", "天空", "空亡", "孤辰", "天刑",
      "天伤", "红鸾", "天才", "龙池", "华盖", "旬空", "天使", "天巫", "天官", "月德", "天姚", "封诰",
      "天哭", "天虚",
    ];
    raw.palaces[0].adjectiveStars = expectedNames.map((name) => ({ name, type: "adjective", scope: "origin", brightness: "" }));
    const view = createZiweiViewModel(raw);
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
    const raw = await canonicalDisplay();
    raw.palaces[0].majorStars[0].name = "Unknown Star";
    raw.palaces[0].majorStars[0].brightness = "Unknown Brightness";
    const star = createZiweiViewModel(raw).palaces[0]!.majorStars[0]!;
    expect(star.name).toEqual({ source: "Unknown Star", translated: "Unknown Star", isTranslated: false });
    expect(star.brightness).toEqual({ source: "Unknown Brightness", translated: "Unknown Brightness", isTranslated: false });
  });

  it("tolerates a missing changsheng12, decadal, or Nạp Âm instead of failing the whole chart closed", async () => {
    const raw = await canonicalDisplay();
    delete raw.palaces[0].changsheng12;
    delete raw.palaces[0].decadal;
    delete raw.identity.mingNaYin;
    const view = createZiweiViewModel(raw);
    expect(view.palaces[0]!.changsheng12).toEqual({ source: "", translated: "", isTranslated: false });
    expect(view.palaces[0]!.decadal).toEqual({ ageRange: [0, 0], heavenlyStem: "", earthlyBranch: "" });
    expect(view.identity.mingNaYin).toBe("");
  });

  it("fails closed for partial, duplicate, or unconfirmed identity data", async () => {
    const partial = await canonicalDisplay();
    partial.palaces.pop();
    expect(() => createZiweiViewModel(partial)).toThrow("exactly 12 palaces");
    const duplicate = await canonicalDisplay();
    duplicate.palaces[1].index = duplicate.palaces[0].index;
    expect(() => createZiweiViewModel(duplicate)).toThrow("unique integers");
    const unnamed = await canonicalDisplay();
    delete unnamed.input.subjectName;
    expect(createZiweiViewModel(unnamed).subject.label).toBe("Đương số chưa nêu tên");
    expect(() => createZiweiViewModel({ system: "bazi" })).toThrow("input is missing");
  });

  it("adds Vietnamese star and palace names to yearlyMutagens while keeping the raw values", async () => {
    const raw = await canonicalRaw();
    const view = createZiweiViewModel(raw);
    const rawMutagens = (raw.display as any).yearlyMutagens as Array<{ star: string; palace: string }>;
    expect(view.yearlyMutagens.length).toBe(rawMutagens.length);
    view.yearlyMutagens.forEach((item, i) => {
      expect(item.star).toBe(rawMutagens[i]!.star);
      expect(item.palace).toBe(rawMutagens[i]!.palace);
      expect(item.starName).toEqual(expect.objectContaining({ source: item.star, isTranslated: true }));
      expect(item.palaceName).toEqual(expect.objectContaining({ source: item.palace, isTranslated: true }));
      expect(item.starName.translated).not.toMatch(/[一-鿿]/);
      expect(item.palaceName.translated).not.toMatch(/[一-鿿]/);
    });
  });

  it("words empty palaces in plainText", async () => {
    const raw = await canonicalRaw();
    const palaces = (raw.display as any).palaces as Array<Record<string, any>>;
    const noMajor = palaces.find((palace) => palace.majorStars.length > 0 && palace.minorStars.length > 0)!;
    noMajor.majorStars = [];
    const empty = palaces.find((palace) => palace !== noMajor)!;
    empty.majorStars = [];
    empty.minorStars = [];
    empty.adjectiveStars = [];
    const lines = createZiweiViewModel(raw).plainText.split("\n");
    const lineOf = (palace: Record<string, any>) => lines.find((line) => line.startsWith(`${palace.index + 1}. `))!;
    expect(lineOf(noMajor)).toContain("Vô chính diệu;");
    expect(lineOf(empty)).toContain(": Không có sao —");
    expect(lines.some((line) => line.includes("Không có sao hiển thị"))).toBe(false);
  });

  it("translates every star name for a sweep of charts", async () => {
    const calculator = new ZiweiCalculator();
    const sources = new Map<string, string>();
    for (const birthDate of ["1991-09-01", "1985-03-15", "2000-12-20", "1978-07-07"]) {
      for (const gender of ["M", "F"] as const) {
        for (let hour = 0; hour < 24; hour += 4) {
          const raw = await calculator.calculate({
            system: "ziwei",
            birth: { subjectName: "Sweep", birthDate, birthTime: `${String(hour).padStart(2, "0")}:30`, timezone: "Asia/Ho_Chi_Minh", gender },
          });
          const vm = createZiweiViewModel(raw);
          const han = /[㐀-鿿]/;
          expect(vm.plainText).not.toMatch(han);
          expect(renderZiweiSvg(vm).svg.replace(/data-palace-name="[^"]*"/g, "")).not.toMatch(han);
          for (const palace of vm.palaces) {
            expect(palace.name.isTranslated).toBe(true);
            expect(palace.name.translated).not.toMatch(han);
            for (const star of [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]) {
              expect({ source: star.name.source, isTranslated: star.name.isTranslated }).toEqual({ source: star.name.source, isTranslated: true });
              expect(star.name.translated).not.toMatch(/[㐀-鿿]/);
              sources.set(star.name.source, star.name.translated);
            }
          }
        }
      }
    }
    expect(sources.get("龙德")).toBe("Long Đức");
    expect(sources.get("大耗")).toBe("Đại Hao");
    expect(sources.get("劫杀")).toBe("Kiếp Sát");
    expect(sources.get("截空")).toBe("Triệt Không");
  }, 60_000);
});
