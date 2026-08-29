import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";

import { ZiweiCalculator } from "../src/calculators/ziwei-calculator.js";
import { createZiweiViewModel } from "../src/presentation/ziwei-view-model.js";
import { renderChartAppHtml } from "../src/presentation/chart-app.js";

async function canonicalViewModel() {
  const result = await new ZiweiCalculator().calculate({
    system: "ziwei",
    birth: { subjectName: "Nguyễn An", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", place: "Hà Nội", gender: "M" },
  });
  return createZiweiViewModel(result.rawProfile);
}

async function renderedRoot(toolOutput: unknown) {
  const html = renderChartAppHtml();
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    beforeParse(window) {
      (window as unknown as { openai: unknown }).openai = { toolOutput };
    },
  });
  return dom.window.document.getElementById("root")!;
}

describe("chart-app Ziwei widget", () => {
  it("shows translated palace and star names, not raw source objects", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    expect(root.textContent).toContain("Quan Lộc");
    expect(root.textContent).toContain("Tử Vi");
    expect(root.textContent).not.toContain("[object Object]");
    expect(root.textContent).not.toContain("官禄");
    expect(root.textContent).not.toContain("紫微");
    expect(root.textContent).not.toContain("死");
  });

  it("shows Hán-Việt stem/branch with a space, and translated Mệnh chủ/Thân chủ/Cục", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    expect(root.textContent).toContain("Kỷ Mão");
    expect(root.textContent).toContain("Văn Khúc");
    expect(root.textContent).toContain("Hỏa Tinh");
    expect(root.textContent).toContain("Thổ Ngũ Cục");
  });

  it("places every palace at its classic grid position, not a sequential list", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    for (const palace of viewModel.palaces) {
      const card = root.querySelector(`[data-palace-index="${palace.index}"]`) as HTMLElement | null;
      expect(card, `palace ${palace.index} should be rendered`).not.toBeNull();
      expect(card!.style.gridRow).toBe(String(palace.position.row + 1));
      expect(card!.style.gridColumn).toBe(String(palace.position.column + 1));
    }
  });

  it("renders one merged center panel in the classic 2x2 hole, not a separate facts section", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    const center = root.querySelector('[data-panel="center"]') as HTMLElement | null;
    expect(center).not.toBeNull();
    expect(center!.style.gridRow).toBe("2 / span 2");
    expect(center!.style.gridColumn).toBe("2 / span 2");
    expect(center!.textContent).toContain("Thổ Ngũ Cục");
    expect(center!.textContent).toContain("Văn Khúc");
    expect(center!.textContent).toContain("Hỏa Tinh");
  });

  it("shows Đại Vận, Trường Sinh per palace, and Nạp Âm in the center panel", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    const soulCard = root.querySelector('[data-palace-index="1"]') as HTMLElement;
    const soulFooter = soulCard.querySelector(".decade") as HTMLElement;
    expect(soulFooter).not.toBeNull();
    expect(soulFooter.textContent).toContain("ĐV 5–14");
    expect(soulFooter.textContent).toContain("Tử");

    const center = root.querySelector('[data-panel="center"]') as HTMLElement;
    expect(center.textContent).toContain("Nạp Âm");
    expect(center.textContent).toContain("Lộ Bàng Thổ");
  });

  it("stacks the palace footer row vertically below 420px so age range and Trường Sinh never split mid-word", () => {
    const html = renderChartAppHtml();
    expect(html).toContain(".palaces .decade{flex-direction:column");
  });

  it("marks Tuần/Triệt/Không Vong on the palaces that carry them, not buried in the star list", async () => {
    const viewModel = await canonicalViewModel();
    const root = await renderedRoot({ viewModel });

    const trietCard = root.querySelector('[data-palace-index="4"]') as HTMLElement;
    expect(trietCard.querySelector(".voidmark")!.textContent).toContain("Triệt Lộ");
    const khongVongCard = root.querySelector('[data-palace-index="5"]') as HTMLElement;
    expect(khongVongCard.querySelector(".voidmark")!.textContent).toContain("Không Vong");
    const tuanCard = root.querySelector('[data-palace-index="8"]') as HTMLElement;
    expect(tuanCard.querySelector(".voidmark")!.textContent).toContain("Tuần Không");

    expect(root.textContent).not.toContain("截路");
    expect(root.textContent).not.toContain("空亡");
    expect(root.textContent).not.toContain("旬空");
  });

  it("does not show the static disclaimer note in the widget (safety disclosure lives in the chat response, not the UI)", () => {
    const html = renderChartAppHtml();
    expect(html).not.toContain("Dữ liệu truyền thống dùng để suy ngẫm");
    expect(html).not.toContain('class="note"');
  });

  it("still renders a plain list from an untranslated raw fallback without crashing", async () => {
    const root = await renderedRoot({ system: "ziwei", rawProfile: { palaces: [] } });
    expect(root.textContent).toContain("Chưa có dữ liệu 12 cung");
  });
});
