import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";

/**
 * R-19 follow-up (b). SKILL step 4 makes the model read the packaged method pack in full, so the pack must not
 * ship the workflow of a card the release does not activate (in particular the blocked Ziwei family/property
 * card and the unapproved Bazi family card). Every `unavailable` card is rendered header-only with one fixed
 * line; every `active` card section stays byte-identical to the pack generated at c24f6e9.
 */
const root = join(import.meta.dirname, "..", "..");
const SYSTEMS = ["ziwei", "bazi", "liuyao"] as const;
const UNAVAILABLE_LINE =
  "This method card is unavailable in this release: do not apply it or follow its procedure, and do not cite it; keep only the limitation the prepared scaffold gives for it. A report that cites it is rejected.";

const pack = (system: string) => readFileSync(join(root, `skills/interpret-${system}/references/method-pack.md`), "utf8");

function sections(markdown: string): { id: string; text: string }[] {
  return [...markdown.matchAll(/^## Method card `([^`]+)`\n\n[\s\S]*?^\*\*End method card:\*\* `\1`$/gm)]
    .map((match) => ({ id: match[1]!, text: match[0] }));
}

const stateOf = (id: string) => runtimeValidationManifest.methods.find((method) => method.id === id)?.state;

describe("method pack: unavailable cards are header-only", () => {
  it.each(SYSTEMS)("%s: every unavailable card section is exactly the header-only form", (system) => {
    const unavailable = sections(pack(system)).filter(({ id }) => stateOf(id) === "unavailable");
    if (system !== "liuyao") expect(unavailable.length).toBeGreaterThan(0);
    for (const { id, text } of unavailable) {
      const method = runtimeValidationManifest.methods.find((candidate) => candidate.id === id)!;
      const topic = /^- Topic: `([^`]+)`$/m.exec(text)?.[1];
      expect(topic, id).toBeDefined();
      expect(text, id).toBe([
        `## Method card \`${id}\``,
        "",
        `- Method card ID: \`${id}\``,
        `- School profile ID: \`${method.schoolProfileId}\``,
        `- Topic: \`${topic}\``,
        "- Activation state: `unavailable`",
        "",
        UNAVAILABLE_LINE,
        "",
        `**End method card:** \`${id}\``,
      ].join("\n"));
    }
  });

  it("the two family extension cards and the wave 2b inner-life card are header-only in their packs", () => {
    for (const [system, id] of [
      ["ziwei", "ziwei.method.family-property-domain.v1"],
      ["bazi", "bazi.method.family-structure.v1"],
      ["ziwei", "ziwei.method.inner-life-structure.v1"],
    ] as const) {
      const found = sections(pack(system)).filter((section) => section.id === id);
      expect(found.length, id).toBeGreaterThan(0);
      for (const { text } of found) expect(text).toContain(UNAVAILABLE_LINE);
    }
  });

  it.each(SYSTEMS)("%s: no workflow or instruction fragment of an unavailable card is shipped", (system) => {
    const fragments = [
      "### Workflow", "### Requires", "### Safety policy", "### Output obligations", "### Report mapping",
      "hỏi lại quan hệ nào", "ask which relationship", "FAMILY_PROPERTY_PALACE_MAP", "MAJOR_CLAIM_GATE",
      "trinePalaceIds", "oppositePalace", "spouse-position", "月为父母",
      // Wave 2b (Task 5): the closed-block card's verbatim text and target never ship while it is unavailable.
      "Cung có nhãn Phúc Đức", "ziwei.palace.fortune", "ziwei.star-type.major", "福德宫",
    ];
    for (const { id, text } of sections(pack(system)).filter((section) => stateOf(section.id) === "unavailable")) {
      for (const fragment of fragments) expect(text.includes(fragment), `${id}: ${fragment}`).toBe(false);
    }
  });

  it("the fixed line keeps the scaffold limitation and the older wording is gone from every pack (reviewer M3)", () => {
    expect(UNAVAILABLE_LINE).toContain("keep only the limitation the prepared scaffold gives for it");
    for (const system of SYSTEMS) {
      expect(pack(system)).not.toContain("do not follow any instruction about it");
      const unavailable = sections(pack(system)).filter(({ id }) => stateOf(id) === "unavailable");
      for (const { id, text } of unavailable) {
        expect(text.split("\n").filter((line) => line === UNAVAILABLE_LINE), id).toHaveLength(1);
      }
    }
  });

  it("the ask-which-relationship instruction appears nowhere in the Ziwei pack", () => {
    expect(pack("ziwei")).not.toContain("hỏi lại quan hệ nào");
    expect(pack("ziwei")).not.toContain("ask which relationship");
  });
});

describe("method pack: active card sections are byte-identical to c24f6e9", () => {
  const baseline = JSON.parse(readFileSync(join(root, "test/fixtures/method-pack-active-sections.json"), "utf8")) as {
    commit: string;
    systems: Record<string, Record<string, string[]>>;
  };

  it("the baseline was captured at c24f6e9 and covers every active card", () => {
    expect(baseline.commit).toBe("c24f6e9");
    const active = runtimeValidationManifest.methods.filter(({ state }) => state === "active").map(({ id }) => id).sort();
    expect(Object.values(baseline.systems).flatMap((cards) => Object.keys(cards)).sort()).toEqual(active);
  });

  it.each(SYSTEMS)("%s: active sections hash exactly as before", (system) => {
    const actual: Record<string, string[]> = {};
    for (const { id, text } of sections(pack(system))) {
      if (stateOf(id) !== "active") continue;
      (actual[id] ??= []).push(createHash("sha256").update(text).digest("hex"));
    }
    expect(actual).toEqual(baseline.systems[system]);
  });
});
