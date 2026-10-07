import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as OpenCC from "opencc-js";

import { YANG_BLADE_BRANCH_BY_STEM, yangBladeBranchOf } from "../../src/interpretation/runtime/yang-blade.js";
import { loadMethodActivationRegistry } from "../../src/standards/method-activation.js";

const normalize = OpenCC.Converter({ from: "cn", to: "tw" });

/** The 論陽刃 section of the pinned 《三命通會》 卷05 text: the only source of the table. */
function pinnedBladeSection(): string {
  const info = loadMethodActivationRegistry(process.cwd()).sourceRecords.get("classic.sanming-tonghui")!;
  const text = normalize((info.pinnedFiles ?? []).map((file) =>
    readFileSync(join("standards", "vendor", "classics", file.path), "utf8")).join("\n"));
  return text.slice(text.indexOf(normalize("陽者陰陽之陽刃者刀刃之刃")));
}

describe("Yang Blade (陽刃) table", () => {
  it("has a blade branch only for the five yang stems, and none for the five yin stems", () => {
    expect(Object.entries(YANG_BLADE_BRANCH_BY_STEM)).toEqual([
      ["common.stem.jia", "common.branch.mao"],
      ["common.stem.bing", "common.branch.wu"],
      ["common.stem.wu", "common.branch.wu"],
      ["common.stem.geng", "common.branch.you"],
      ["common.stem.ren", "common.branch.zi"],
    ]);
    for (const yin of ["yi", "ding", "ji", "xin", "gui"]) expect(yangBladeBranchOf(`common.stem.${yin}`)).toBeUndefined();
    expect(yangBladeBranchOf("common.stem.jia")).toBe("common.branch.mao");
  });

  it("matches the pinned 論陽刃 text: blade is the branch before the 祿 branch of the five yang stems only", () => {
    const section = pinnedBladeSection();
    expect(section.length).toBeGreaterThan(0);
    for (const quote of [
      "陽者陰陽之陽刃者刀刃之刃即禄前一位",
      "惟甲丙戊庚壬五陽干有刃乙丁己辛癸五陰干無刃",
      // The per-stem table the text spells out: 戊/壬/庚 blade in 午/子/酉, 甲 in 卯, 丙 in 午.
      "戊日刃在午",
      "壬日刃在子",
      "庚日刃在酉",
      "甲日刃在卯",
      "丙日刃在午",
    ]) {
      expect(section, quote).toContain(normalize(quote));
    }
  });
});
