import { describe, expect, it } from "vitest";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createZiweiViewModel } from "../src/presentation/ziwei-view-model.js";
import { renderZiweiSvg } from "../src/presentation/ziwei-svg.js";

async function view(subjectName = "Nguyễn An") {
  const result = await new ZiweiCalculator().calculate({ system: "ziwei", birth: { subjectName, birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" } });
  return createZiweiViewModel(result);
}

describe("renderZiweiSvg", () => {
  it("renders twelve stable palace groups and a central metadata panel", async () => {
    const rendered = renderZiweiSvg(await view());
    expect(rendered.svg.match(/data-palace-index=/g)).toHaveLength(12);
    for (let index = 0; index < 12; index++) expect(rendered.svg).toContain(`id="ziwei-palace-${index}"`);
    expect(rendered.svg).toContain('id="ziwei-central-metadata"');
    // The palace named Mệnh does not repeat its name as a badge; the body palace is marked THÂN.
    expect(rendered.svg).not.toContain("MỆNH");
    expect(rendered.svg).toContain("THÂN");
    expect(rendered.svg).toMatch(/Liêm Trinh · Bình/);
    expect(rendered.svg).toMatch(/Thiên Tướng · Miếu/);
    for (const label of ["Lộc", "Quyền", "Khoa", "Kỵ"]) expect(rendered.svg).toContain(label);
    expect(rendered.svg).toContain("ĐV 5–14");
    expect(rendered.svg).toContain("TS: Tử");
    expect(rendered.svg).toContain("Nạp Âm: Lộ Bàng Thổ");
    expect(rendered.svg).toContain("Kỷ Mão");
  });

  function palaceGroupSvg(svg: string, index: number): string {
    const match = svg.match(new RegExp(`<g id="ziwei-palace-${index}"[\\s\\S]*?</g>`));
    expect(match).not.toBeNull();
    return match![0];
  }

  it("prints MỆNH only on a palace whose name is not Mệnh", async () => {
    const vm = structuredClone(await view());
    const other = vm.palaces.find((palace) => palace.name.translated !== "Mệnh" && !palace.isBodyPalace)!;
    other.isSoulPalace = true;
    const group = palaceGroupSvg(renderZiweiSvg(vm).svg, other.index);
    expect(group).toContain("MỆNH");
    const named = vm.palaces.find((palace) => palace.name.translated === "Mệnh")!;
    named.isSoulPalace = false;
    expect(palaceGroupSvg(renderZiweiSvg(vm).svg, named.index)).not.toContain("MỆNH");
  });

  it("marks a palace without major stars in the svg", async () => {
    const vm = structuredClone(await view());
    const target = vm.palaces.find((palace) => palace.majorStars.length > 0 && palace.minorStars.length > 0)!;
    target.majorStars = [];
    expect(palaceGroupSvg(renderZiweiSvg(vm).svg, target.index)).toContain("Vô chính diệu");
    const untouched = vm.palaces.find((palace) => palace.index !== target.index && palace.majorStars.length > 0)!;
    expect(palaceGroupSvg(renderZiweiSvg(vm).svg, untouched.index)).not.toContain("Vô chính diệu");
  });

  it("says Không có sao for a palace with no stars", async () => {
    const vm = structuredClone(await view());
    const target = vm.palaces[0]!;
    target.majorStars = [];
    target.minorStars = [];
    target.adjectiveStars = [];
    const group = palaceGroupSvg(renderZiweiSvg(vm).svg, target.index);
    expect(group).toContain("Không có sao");
    expect(group).not.toContain("Vô chính diệu");
  });

  it("marks Tuần/Triệt/Không Vong on the palaces that carry them, not buried in the star list", async () => {
    const viewModel = await view();
    const rendered = renderZiweiSvg(viewModel);
    const voidNames = new Set(["Triệt Lộ", "Không Vong", "Tuần Không"]);
    const markedPalaces = viewModel.palaces.filter((palace) =>
      palace.adjectiveStars.some((star) => voidNames.has(star.name.translated))
    );
    expect(markedPalaces.length).toBeGreaterThan(0);
    for (const palace of markedPalaces) {
      const expected = palace.adjectiveStars.find((star) => voidNames.has(star.name.translated))!.name.translated;
      expect(rendered.svg).toMatch(new RegExp(`id="ziwei-palace-${palace.index}"[\\s\\S]*?${expected}`));
    }
    expect(rendered.svg).not.toContain("截路");
    expect(rendered.svg).not.toContain("空亡");
    expect(rendered.svg).not.toContain("旬空");
  });

  it("is accessible, responsive, self-contained, and escapes untrusted text", async () => {
    const rendered = renderZiweiSvg(await view('<img src=x onload="alert(1)">'));
    expect(rendered.svg).toContain('viewBox="0 0 960 720"');
    expect(rendered.svg).not.toMatch(/<svg[^>]+width=/);
    expect(rendered.svg).toContain('role="img"');
    expect(rendered.svg).toContain("<title id=");
    expect(rendered.svg).toContain("<desc id=");
    expect(rendered.svg).not.toContain("<script");
    expect(rendered.svg).not.toContain("<img");
    expect(rendered.svg).not.toMatch(/<[^>]+\sonload=/);
    expect(rendered.svg).not.toMatch(/(?:href|src)=["']https?:/);
    expect(rendered.svg).toContain("&lt;img src=x onload=&quot;alert(1)&quot;&gt;");
    expect(rendered.plainText).toContain("1. ");
    expect(rendered.plainText).toContain("12. ");
  });

  it("shows the Vietnamese lunar date in the center and never the Han lunar string", async () => {
    const rendered = renderZiweiSvg(await view());
    expect(rendered.svg).toContain("17 tháng Chạp năm 1990");
    expect(rendered.svg).not.toContain("一九九〇年腊月十七");
    const solarLine = />([^<]*17 tháng Chạp năm 1990)</.exec(rendered.svg)![1]!;
    expect(solarLine).not.toMatch(/[㐀-鿿]/);
  });

  it("omits the lunar part when lunarVi is null", async () => {
    const vm = await view();
    vm.dates.lunarVi = null;
    const rendered = renderZiweiSvg(vm);
    expect(rendered.svg).not.toContain("一九九〇年腊月十七");
    expect(rendered.svg).not.toContain("tháng Chạp");
    expect(rendered.svg).toContain(`>${vm.dates.solar}</text>`);
  });

  it("shows the Vietnamese Can Chi in the center and never the Han Can Chi string", async () => {
    const vm = await view();
    const rendered = renderZiweiSvg(vm);
    const line = "Canh Ngọ, Kỷ Sửu, Nhâm Dần, Canh Tuất";
    expect(vm.dates.chinese).toBe("庚午 己丑 壬寅 庚戌");
    expect(rendered.svg).toContain(`>${line}</text>`);
    expect(rendered.svg).not.toContain(vm.dates.chinese);
    expect(rendered.plainText).not.toContain(vm.dates.chinese);
    expect(/Can Chi \(năm, tháng, ngày, giờ\): ([^\n]*)/.exec(rendered.plainText)![1]).toBe(line);
    const centre = /<g id="ziwei-central-metadata"[\s\S]*<\/g>/.exec(rendered.svg)![0];
    expect(centre.replace(/<foreignObject[\s\S]*<\/foreignObject>/, "")).not.toMatch(/[㐀-鿿]/);
  });

  it("omits the Can Chi line when chineseVi is null or not a string, keeping a valid SVG", async () => {
    for (const chineseVi of [null, undefined]) {
      const vm = await view();
      (vm.dates as { chineseVi: unknown }).chineseVi = chineseVi;
      const rendered = renderZiweiSvg(vm);
      expect(rendered.svg).not.toContain(vm.dates.chinese);
      expect(rendered.svg).not.toContain("Canh Ngọ");
      expect(rendered.svg).toContain(`>${vm.dates.solar} · 17 tháng Chạp năm 1990</text>`);
      expect(rendered.svg).toContain("Nạp Âm:");
      expect(rendered.svg.startsWith("<svg")).toBe(true);
      expect(rendered.svg.endsWith("</svg>")).toBe(true);
    }
  });

  it("escapes a hostile chineseVi and lunarVi", async () => {
    const vm = await view();
    vm.dates.chineseVi = "<img src=x onerror=alert(1)> & \"q\"";
    vm.dates.lunarVi = "<b>x</b>";
    const rendered = renderZiweiSvg(vm);
    expect(rendered.svg).not.toContain("<img");
    expect(rendered.svg).not.toContain("<b>");
    expect(rendered.svg).toContain("&lt;img src=x onerror=alert(1)&gt; &amp;");
  });
});
