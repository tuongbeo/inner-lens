// test/liuyao-view-model.test.ts
import { describe, expect, it } from "vitest";
import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { createLiuyaoViewModel, type LiuyaoViewModel } from "../src/presentation/liuyao-view-model.js";
import { calculateLiuyao } from "../src/tools/liuyao.js";

async function pureQianRawProfile() {
  const result = await new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: { subjectName: "Nguyễn An", lines: [7, 7, 7, 7, 7, 7], question: "Tôi có nên đổi việc không?" },
  });
  return result;
}

describe("createLiuyaoViewModel", () => {
  it("translates each line's Nạp Giáp stem/branch and passes Lục Thân/Lục Thú through", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.lines[0].naJia.stem.translated).toBe("Giáp");
    expect(vm.lines[0].naJia.branch.translated).toBe("Tý");
    expect(vm.lines[0].naJia.fiveElement.translated).toBe("Thủy");
    expect(vm.lines[0].liuQin).toBe("Tử Tôn");
    expect(vm.lines[0].liuShou).toBeNull();
  });

  it("translates the palace's trigram name and element into Vietnamese", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.palace.trigramName).toMatchObject({ source: "Qian", translated: "Càn", isTranslated: true });
    expect(vm.palace.element).toMatchObject({ source: "metal", translated: "Kim", isTranslated: true });
    expect(vm.plainText).toContain("Cung: Càn (Kim)");
    expect(vm.plainText).not.toContain("Qian");
    expect(vm.plainText).not.toContain("metal");
  });

  it("leaves castingSummary null with no casting time", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.castingSummary).toBeNull();
  });

  it("marks isShi/isYing on the display lines", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.lines.filter((l) => l.isShi)).toHaveLength(1);
    expect(vm.lines.filter((l) => l.isYing)).toHaveLength(1);
  });

  it("carries the Hán-Việt hexagram name and King Wen number", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.primary).toMatchObject({ kingWenNumber: 1, nameHanViet: "Thuần Càn" });
    expect(vm.changed).toBeNull();
  });

  it("never leaves a raw Hán character in the plain text", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm.plainText).not.toMatch(/[一-鿿]/);
  });

  it("rejects a profile missing lines", () => {
    expect(() => createLiuyaoViewModel({})).toThrow(/lines/);
  });
  it("has no structured cast time for a manual cast without a casting time", async () => {
    const vm = createLiuyaoViewModel(await pureQianRawProfile());
    expect(vm).not.toHaveProperty("cast");
  });

  it("carries the local time the user cast at and its timezone for a timed cast", async () => {
    const response = await calculateLiuyao({
      subjectName: "Nguyễn An", lines: [9, 7, 7, 8, 8, 6] as never, question: "Tôi có nên đổi việc không?", confirmedQuestion: true,
      castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "civil",
    });
    const vm = (response.structuredContent as { viewModel: LiuyaoViewModel }).viewModel;
    expect(vm.cast).toMatchObject({ localDateTime: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh" });
    expect(vm.castingSummary).toContain("2026-11-03");
  });
  it("keeps the time the user cast at and reports the solar-corrected time separately", async () => {
    const timed = async (extra: Record<string, unknown>) => {
      const response = await calculateLiuyao({
        subjectName: "Nguyễn An", lines: [9, 7, 7, 8, 8, 6] as never, question: "Tôi có nên đổi việc không?", confirmedQuestion: true,
        castAtLocal: "2026-11-20T09:30:00", timezone: "Asia/Ho_Chi_Minh", ...extra,
      } as never);
      return (response.structuredContent as { viewModel: LiuyaoViewModel }).viewModel;
    };
    const solar = await timed({ longitude: 105.85, timeBasis: "apparent-solar" });
    expect(solar.cast).toMatchObject({ localDateTime: "2026-11-20T09:30:00", timezone: "Asia/Ho_Chi_Minh", correctedLocalDateTime: "2026-11-20T09:47:30" });
    const civil = await timed({ timeBasis: "civil" });
    expect(civil.cast).toEqual({ localDateTime: "2026-11-20T09:30:00", timezone: "Asia/Ho_Chi_Minh" });
  });

  it("carries the traditional date when normalization moved the day boundary", async () => {
    const response = await calculateLiuyao({
      subjectName: "Nguyễn An", lines: [9, 7, 7, 8, 8, 6] as never, question: "Tôi có nên đổi việc không?", confirmedQuestion: true,
      castAtLocal: "2026-11-03T23:45:00", timezone: "Asia/Ho_Chi_Minh", timeBasis: "civil", dayBoundaryConvention: "zi-hour-start",
    } as never);
    const vm = (response.structuredContent as { viewModel: LiuyaoViewModel }).viewModel;
    expect(vm.castingSummary).toContain("Ngày truyền thống hiệu lực");
    expect(vm.cast?.traditionalDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
