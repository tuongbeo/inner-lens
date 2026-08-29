import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exportZiweiChart } from "../src/tools/ziwei-chart.js";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/ziwei/1991-02-01-1945-male-civil.json", import.meta.url), "utf8"));

describe("exportZiweiChart", () => {
  it("renders the exact complete Ziwei result", () => {
    const result = exportZiweiChart({ rawProfile: fixture });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ format: "image/svg+xml" });
    expect(result.content[0].text.match(/data-palace-index=/g)).toHaveLength(12);
    expect(result.content[1].text).toContain("Đối tượng mẫu");
  });

  it.each([{ marker: "bazi" }, { input: {}, palaces: [] }])("rejects non-Ziwei or partial input", (rawProfile) => {
    const result = exportZiweiChart({ rawProfile });
    expect(result.isError).toBe(true);
  });
});
