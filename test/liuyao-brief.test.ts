import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { LIUYAO_REQUIRED_DOMAINS, createLiuyaoInterpretationBrief } from "../src/interpretation/liuyao-brief.js";

describe("createLiuyaoInterpretationBrief", () => {
  it("keeps legacy structural facts unavailable for interpretation", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Tôi nên cân nhắc điều gì trước quyết định thăng chức trong công việc?", subjectName: "Chi" },
    });
    const brief = createLiuyaoInterpretationBrief(result);
    expect(brief.kind).toBe("liuyao-overview");
    expect(brief.requiredDomains).toEqual(LIUYAO_REQUIRED_DOMAINS);
    expect(brief).not.toHaveProperty("requiredActionCount");
    expect(brief.subjectLabel).toBe("Chi");
    expect(brief.sections.map((section) => section.domain)).toEqual([...LIUYAO_REQUIRED_DOMAINS]);
    expect(brief.sections.every((section) => (
      section.mappingStatus === "unavailable"
      && section.mechanism === "unavailable-no-reviewed-canonical-mapping"
      && section.methodCardIds.length === 0
    ))).toBe(true);
    expect(JSON.stringify(brief)).not.toContain("allowedMeaning");
  });

  it("cites the World (Thế) and Response (Ứng) lines by their marked positions", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    const brief = createLiuyaoInterpretationBrief(result);
    const worldResponse = brief.sections.find((section) => section.domain === "world-response")!;
    expect(worldResponse.evidence).toHaveLength(2);
    expect(worldResponse.evidence[0]).toMatchObject({ id: "line.world.6", anchor: "position-6" });
    expect(worldResponse.evidence[1]).toMatchObject({ id: "line.response.3", anchor: "position-3" });
  });

  it("cites every changing line, empty for a stable hexagram", async () => {
    const stable = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    expect(createLiuyaoInterpretationBrief(stable).sections.find((s) => s.domain === "changing-lines")!.evidence).toEqual([]);

    const changing = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Một câu hỏi." },
    });
    const changingLines = createLiuyaoInterpretationBrief(changing).sections.find((s) => s.domain === "changing-lines")!.evidence;
    expect(changingLines.map((item) => item.anchor)).toEqual(["position-1", "position-4"]);
  });

  it("cites the primary hexagram, and the changed hexagram only when present", async () => {
    const stable = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    const stableEvidence = createLiuyaoInterpretationBrief(stable).sections.find((s) => s.domain === "hexagram-transformation")!.evidence;
    expect(stableEvidence).toEqual([{ id: "hexagram.primary", kind: "hexagram", anchor: "primary", value: "#1 Thuần Càn" }]);

    const changing = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "Một câu hỏi." },
    });
    const changingEvidence = createLiuyaoInterpretationBrief(changing).sections.find((s) => s.domain === "hexagram-transformation")!.evidence;
    expect(changingEvidence).toHaveLength(2);
    expect(changingEvidence[1]).toMatchObject({ id: "hexagram.changed", anchor: "changed" });
  });

  it("flags a keyword-matched application line as a non-authoritative candidate", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Tôi nên cân nhắc điều gì trước quyết định thăng chức trong công việc?" },
    });
    const applicationLine = createLiuyaoInterpretationBrief(result).sections.find((s) => s.domain === "application-line")!;
    expect(applicationLine.note).toContain("keyword-heuristic-not-authoritative");
    expect(applicationLine.note).toContain("Quan Quỷ");
    expect(applicationLine.evidence).toHaveLength(1);
    expect(applicationLine.evidence[0]).toMatchObject({ anchor: "position-4" });
  });

  it("still returns the application-line section, empty, when no keyword matches", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Hôm nay trời có đẹp không?" },
    });
    const applicationLine = createLiuyaoInterpretationBrief(result).sections.find((s) => s.domain === "application-line")!;
    expect(applicationLine.evidence).toEqual([]);
    expect(applicationLine.note).toContain("keyword-heuristic-not-authoritative");
  });

  it("fails closed rather than interpreting an incomplete chart", () => {
    expect(() => createLiuyaoInterpretationBrief({ lines: [] })).toThrow("six-line");
  });

  it("declares the canonical school profile in effect", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Một câu hỏi." },
    });
    const brief = createLiuyaoInterpretationBrief(result);
    expect(brief.schoolDeclaration).toBe("liuyao.school.jingfang-zengshan.v1");
  });
});
