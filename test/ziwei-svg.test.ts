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
    expect(rendered.svg).toContain("MỆNH");
    expect(rendered.svg).toContain("THÂN");
    expect(rendered.svg).toMatch(/Liêm Trinh · Bình/);
    expect(rendered.svg).toMatch(/Thiên Tướng · Miếu/);
    for (const label of ["Lộc", "Quyền", "Khoa", "Kỵ"]) expect(rendered.svg).toContain(label);
    expect(rendered.svg).toContain("ĐV 5–14");
    expect(rendered.svg).toContain("TS: Tử");
    expect(rendered.svg).toContain("Nạp Âm: Lộ Bàng Thổ");
    expect(rendered.svg).toContain("Kỷ Mão");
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
});
