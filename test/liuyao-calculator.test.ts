import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../src/calculators/liuyao-calculator.js";
import { ganzhiSourceRefs } from "../src/calculators/liuyao/ganzhi.js";
import { parseCanonicalId } from "../src/standards/canonical-id.js";
import { omdsCatalog } from "../src/standards/catalog.js";
import { buildCastingConfirmationPayload, encodeConfirmationToken } from "../src/time/confirmation-token.js";
import { castLiuyaoWithRandom } from "../src/tools/liuyao.js";

describe("LiuyaoCalculator", () => {
  it("maps six stable yang lines to King Wen hexagram 1", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 7, 7, 7, 7, 7] },
    });
    expect(result.display.primary).toMatchObject({
      kingWenNumber: 1,
      binary: "111111",
      name: "Heaven",
    });
    expect(result.display.changed).toBeNull();
    expect(result).toMatchObject({
      primary: {
        id: "liuyao.hexagram.01",
        palaceId: "liuyao.palace.qian",
        worldLine: 6,
        responseLine: 3,
      },
      changed: null,
      ganzhi: null,
    });
    expect(result.lines).toHaveLength(6);
    expect(result.lines.every((line) => (
      line.spiritId === null && line.stateIds.length === 0 && line.hiddenLine === null
    ))).toBe(true);
  });

  it("adds explicit Ganzhi, spirits, strength markers, and palace-base hidden lines", async () => {
    const request = {
      system: "liuyao" as const,
      liuyao: {
        lines: [8, 7, 7, 7, 7, 7] as const,
        castAt: "2026-06-29T14:30:00+08:00",
        timezone: "Asia/Shanghai",
      },
    };
    const original = structuredClone(request);
    const result = await new LiuyaoCalculator().calculate(request);

    expect(result.ganzhi).toEqual({
      year: { stemId: "common.stem.bing", branchId: "common.branch.wu" },
      month: { stemId: "common.stem.jia", branchId: "common.branch.wu" },
      day: { stemId: "common.stem.jia", branchId: "common.branch.xu" },
      hour: { stemId: "common.stem.xin", branchId: "common.branch.wei" },
      voidBranchIds: ["common.branch.shen", "common.branch.you"],
    });
    expect(result.lines.map((line) => line.spiritId)).toEqual([
      "liuyao.spirit.qinglong",
      "liuyao.spirit.zhuque",
      "liuyao.spirit.gouchen",
      "liuyao.spirit.tengshe",
      "liuyao.spirit.baihu",
      "liuyao.spirit.xuanwu",
    ]);
    expect(result.lines.map((line) => line.stateIds)).toEqual([
      ["liuyao.state.month-supported", "liuyao.state.day-supported"],
      [],
      ["liuyao.state.day-supported", "liuyao.state.void"],
      ["liuyao.state.month-supported"],
      ["liuyao.state.day-supported", "liuyao.state.void"],
      ["liuyao.state.month-supported", "liuyao.state.day-supported"],
    ]);
    expect(result.lines.map((line) => line.hiddenLine)).toEqual([
      null,
      {
        sourcePosition: 2,
        stemId: "common.stem.jia",
        branchId: "common.branch.yin",
        elementId: "common.element.wood",
        relationId: "liuyao.relation.wealth",
      },
      null,
      null,
      null,
      null,
    ]);
    expect(request).toEqual(original);
  });

  it("derives palace-base hidden lines without casting time", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [8, 7, 7, 7, 7, 7] },
    });

    expect(result.ganzhi).toBeNull();
    expect(result.lines.map((line) => ({
      spiritId: line.spiritId,
      stateIds: line.stateIds,
      hiddenLine: line.hiddenLine,
    }))).toEqual([
      { spiritId: null, stateIds: [], hiddenLine: null },
      {
        spiritId: null,
        stateIds: [],
        hiddenLine: {
          sourcePosition: 2,
          stemId: "common.stem.jia",
          branchId: "common.branch.yin",
          elementId: "common.element.wood",
          relationId: "liuyao.relation.wealth",
        },
      },
      { spiritId: null, stateIds: [], hiddenLine: null },
      { spiritId: null, stateIds: [], hiddenLine: null },
      { spiritId: null, stateIds: [], hiddenLine: null },
      { spiritId: null, stateIds: [], hiddenLine: null },
    ]);
    expect(result.assumptions).toContain(
      "Hidden lines are derived structurally from the primary palace base and visible primary relations.",
    );
    expect(result.assumptions.join(" ")).not.toContain("hidden lines are absent");
  });

  it("prevents exported provenance mutation from poisoning a later reading", async () => {
    const calculator = new LiuyaoCalculator();
    const request = {
      system: "liuyao" as const,
      liuyao: {
        lines: [8, 7, 7, 7, 7, 7] as const,
        castAt: "2026-06-29T14:30:00+08:00",
        timezone: "Asia/Shanghai",
      },
    };
    const before = await calculator.calculate(request);
    const exported = ganzhiSourceRefs[0]!;
    const originalRevision = exported.revision;
    let mutationError: unknown;

    try {
      (exported as { revision: string }).revision = "MUTATED";
    } catch (error) {
      mutationError = error;
    }
    const after = await calculator.calculate(request);
    if (!Object.isFrozen(exported)) {
      (exported as { revision: string }).revision = originalRevision;
    }

    expect(mutationError).toBeInstanceOf(TypeError);
    expect(after.provenance).toEqual(before.provenance);
    expect(after.provenance.some((source) => source.revision === "MUTATED")).toBe(false);
  });

  it("changes old yin and old yang while retaining bottom-to-top positions", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [6, 7, 8, 9, 8, 7], question: "What should I reflect on?" },
    });
    expect(result.display.lines.filter((line) => line.changing).map((line) => line.position)).toEqual([1, 4]);
    expect(result.display.primary).toMatchObject({ binary: "010101" });
    expect(result.display.changed).toMatchObject({ binary: "110001" });
    expect(result.context).toEqual({ question: "What should I reflect on?" });
  });

  it("uses the canonical upper/lower trigram lookup", async () => {
    const result = await new LiuyaoCalculator().calculate({
      system: "liuyao", liuyao: { lines: [7, 8, 8, 8, 7, 8] },
    });
    expect(result.display.primary).toMatchObject({
      kingWenNumber: 3,
      name: "Sprouting",
      lowerTrigram: { name: "Zhen" },
      upperTrigram: { name: "Kan" },
    });
  });

  it("resolves every King Wen display identity by canonical OMDS ID", async () => {
    const calculator = new LiuyaoCalculator();
    const observed = new Map<number, { id: string; name: string }>();

    for (let pattern = 0; pattern < 64; pattern += 1) {
      const lines = Array.from({ length: 6 }, (_, position) =>
        pattern & (1 << position) ? 7 as const : 8 as const
      );
      const result = await calculator.calculate({ system: "liuyao", liuyao: { lines } });
      const definition = omdsCatalog.getDefinition(result.primary.id);

      expect(result.display.primary.name).toBe(definition.labels.en);
      observed.set(result.primary.kingWenNumber, {
        id: result.primary.id,
        name: result.display.primary.name,
      });
    }

    expect(observed.size).toBe(64);
    for (let kingWenNumber = 1; kingWenNumber <= 64; kingWenNumber += 1) {
      const id = parseCanonicalId(
        `liuyao.hexagram.${String(kingWenNumber).padStart(2, "0")}`,
      );
      expect(observed.get(kingWenNumber)).toEqual({
        id,
        name: omdsCatalog.getDefinition(id).labels.en,
      });
    }
  });
});

describe("castLiuyao", () => {
  it("casts three virtual coins for each line and records the method", async () => {
    let calls = 0;
    const castingDetails = {
      castAtLocal: "2026-08-30T14:30:00",
      timezone: "Asia/Ho_Chi_Minh",
    };
    const confirmationToken = encodeConfirmationToken(
      buildCastingConfirmationPayload(castingDetails),
      Date.now(),
    );
    const result = await castLiuyaoWithRandom({
      question: "How should I approach this meeting?",
      confirmedQuestion: true,
      ...castingDetails,
      confirmationToken,
    }, {
      getRandomValues(array) {
        array.set(calls++ % 2 === 0 ? [0, 0, 0] : [1, 1, 1]);
        return array;
      },
    });
    expect(calls).toBe(6);
    expect(result.structuredContent).toMatchObject({
      castingMethod: "three-coins:web-crypto",
      display: {
        lines: [
          { position: 1, changing: true },
          { position: 2, changing: true },
          { position: 3, changing: true },
          { position: 4, changing: true },
          { position: 5, changing: true },
          { position: 6, changing: true },
        ],
      },
    });
    expect(result.structuredContent).not.toHaveProperty("rawProfile");
  });
});
