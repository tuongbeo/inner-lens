import { describe, expect, it, vi } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";
import {
  buildLiuyaoToolResult,
  validateLiuyaoReading,
  validateLiuyaoToolResult,
} from "../../src/calculators/liuyao/runtime-contract.js";
import { calculateLiuyao } from "../../src/tools/liuyao.js";

async function reading(timed = false): Promise<LiuyaoReading> {
  return new LiuyaoCalculator().calculate({
    system: "liuyao",
    liuyao: {
      lines: [6, 7, 8, 9, 7, 8],
      question: "What facts does this cast contain?",
      ...(timed ? { castAt: "2026-02-04T10:30:00+07:00", timezone: "Asia/Ho_Chi_Minh" } : {}),
    },
  });
}

function mutate<T>(value: T, change: (draft: T) => void): T {
  const draft = structuredClone(value);
  change(draft);
  return draft;
}

describe("Liuyao runtime result contracts", () => {
  it("accepts complete timeless, timed, and success-tool results", async () => {
    const timeless = await reading();
    const timed = await reading(true);
    expect(validateLiuyaoReading(timeless)).toEqual(timeless);
    expect(validateLiuyaoReading(timed)).toEqual(timed);
    expect(validateLiuyaoToolResult(buildLiuyaoToolResult(timed)).structuredContent).toEqual(timed);
  });

  it("rejects the exact review bypasses", async () => {
    const valid = await reading(true);
    const cases: Array<[string, unknown]> = [
      ["primary null", mutate(valid, (draft) => { (draft as unknown as { primary: null }).primary = null; })],
      ["position 99", mutate(valid, (draft) => { (draft.lines[0] as unknown as { position: number }).position = 99; })],
      ["directive display label", mutate(valid, (draft) => { draft.display.primary.name = "You will win. Take the job."; })],
      ["generic numeric result", { ...structuredClone(valid), result: 42 }],
    ];

    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }

    const selfCycle = structuredClone(valid) as LiuyaoReading;
    (selfCycle as unknown as { primary: unknown }).primary = selfCycle;
    expect(() => validateLiuyaoReading(selfCycle), "primary self-cycle").toThrow(/cycle/i);

    const tool = buildLiuyaoToolResult(valid);
    const scalarText = mutate(tool, (draft) => { draft.content[0].text = "42"; });
    expect(() => validateLiuyaoToolResult(scalarText), "content text 42").toThrow();
    const numericText = mutate(tool, (draft) => { (draft.content[0] as unknown as { text: number }).text = 42; });
    expect(() => validateLiuyaoToolResult(numericText), "numeric content text 42").toThrow();
  });

  it("rejects wrong scalar types, nullability, extra keys, lengths, and canonical domains", async () => {
    const valid = await reading(true);
    const cases: Array<[string, LiuyaoReading]> = [
      ["wrong boolean", mutate(valid, (draft) => { (draft.lines[0] as unknown as { changing: string }).changing = "false"; })],
      ["wrong number", mutate(valid, (draft) => { (draft.primary as unknown as { kingWenNumber: string }).kingWenNumber = "1"; })],
      ["wrong context nullability", mutate(valid, (draft) => { (draft as unknown as { context: null }).context = null; })],
      ["extra nested key", mutate(valid, (draft) => { (draft.lines[0] as unknown as Record<string, unknown>).prediction = false; })],
      ["five reading lines", mutate(valid, (draft) => { draft.lines.pop(); })],
      ["five display lines", mutate(valid, (draft) => { draft.display.lines.pop(); })],
      ["one void branch", mutate(valid, (draft) => { draft.ganzhi!.voidBranchIds.pop(); })],
      ["unknown stem domain", mutate(valid, (draft) => { draft.lines[0]!.stemId = "common.stem.unknown" as typeof draft.lines[0]["stemId"]; })],
      ["wrong field domain", mutate(valid, (draft) => { draft.lines[0]!.stemId = "common.branch.zi" as typeof draft.lines[0]["stemId"]; })],
      ["invalid line null", mutate(valid, (draft) => { (draft.lines as unknown[])[0] = null; })],
    ];
    for (const [label, candidate] of cases) {
      expect(() => validateLiuyaoReading(candidate), label).toThrow();
    }
  });

  it("binds display facts to the pinned generated hexagram data", async () => {
    const valid = await reading();
    const cases = [
      mutate(valid, (draft) => { draft.display.primary.kingWenNumber = 64; }),
      mutate(valid, (draft) => { draft.display.primary.binary = "000000"; }),
      mutate(valid, (draft) => { draft.display.primary.lowerTrigram.name = "Invented"; }),
      mutate(valid, (draft) => { draft.primary.binary = "000000"; }),
    ];
    for (const candidate of cases) expect(() => validateLiuyaoReading(candidate)).toThrow();
  });

  it("rejects accessors without invocation, symbols, non-enumerables, custom prototypes, and cycles", async () => {
    const valid = await reading();
    const getter = vi.fn(() => "You will win");
    const withAccessor = structuredClone(valid);
    Object.defineProperty(withAccessor.context, "question", { enumerable: true, get: getter });
    expect(() => validateLiuyaoReading(withAccessor)).toThrow(/accessor/i);
    expect(getter).not.toHaveBeenCalled();

    const withSymbol = structuredClone(valid);
    Object.defineProperty(withSymbol, Symbol("advice"), { enumerable: true, value: "take the job" });
    expect(() => validateLiuyaoReading(withSymbol)).toThrow(/symbol/i);

    const withHidden = structuredClone(valid);
    Object.defineProperty(withHidden, "prediction", { enumerable: false, value: false });
    expect(() => validateLiuyaoReading(withHidden)).toThrow(/non-enumerable/i);

    const withPrototype = structuredClone(valid);
    Object.setPrototypeOf(withPrototype.context, { inherited: true });
    expect(() => validateLiuyaoReading(withPrototype)).toThrow(/prototype/i);

    const withCycle = structuredClone(valid);
    (withCycle.context as unknown as { cycle: unknown }).cycle = withCycle.context;
    expect(() => validateLiuyaoReading(withCycle)).toThrow(/cycle/i);
  });

  it("binds tool content to the known fact-only builder contract", async () => {
    const valid = await reading();
    const built = buildLiuyaoToolResult(valid);
    expect(built.content).toEqual([{ type: "text", text: JSON.stringify(built.structuredContent) }]);

    const wrongType = mutate(built, (draft) => { (draft.content[0] as unknown as { type: string }).type = "json"; });
    const wrongText = mutate(built, (draft) => { draft.content[0].text = JSON.stringify({ result: 42 }); });
    const extraContent = mutate(built, (draft) => { draft.content.push({ ...draft.content[0] }); });
    expect(() => validateLiuyaoToolResult(wrongType)).toThrow();
    expect(() => validateLiuyaoToolResult(wrongText)).toThrow();
    expect(() => validateLiuyaoToolResult(extraContent)).toThrow();
  });

  it("validates the actual public tool result before it returns", async () => {
    const result = await calculateLiuyao({ lines: [6, 7, 8, 9, 7, 8] });
    expect("structuredContent" in result).toBe(true);
    if ("structuredContent" in result) expect(validateLiuyaoToolResult(result)).toEqual(result);
  });
});
