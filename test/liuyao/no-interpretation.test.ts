import cases from "../../conformance/liuyao/cases.json";
import { describe, expect, it, vi } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";
import type { LiuyaoLineValue } from "../../src/core/contracts.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";

type BoundaryViolationKind =
  | "accessor"
  | "interpretive-string"
  | "method-card-id"
  | "prohibited-key";

interface BoundaryViolation {
  path: string;
  kind: BoundaryViolationKind;
  detail: string;
}

type SixLiuyaoLines = [
  LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue,
  LiuyaoLineValue, LiuyaoLineValue, LiuyaoLineValue,
];

const prohibitedKeyParts = [
  "prediction", "predictive", "verdict", "auspicious", "inauspicious",
  "probability", "confidence", "advice", "interpretation", "interpretive",
  "score", "scoring", "narrative", "workflow", "methodology",
] as const;
const interpretiveString = /\b(?:guarantee(?:d|s)?|predict(?:s|ed|ion|ive)?|verdicts?|auspicious|inauspicious|probabilit(?:y|ies)|confidence|certainty|professional advice|interpret(?:ation|ive)?|scores?|scoring|narratives?)\b|\b(?:favou?rable|adverse|guaranteed) outcome\b/i;
const methodCardId = /liuyao\.method\.[a-z0-9.-]+/i;

function normalizedKey(key: PropertyKey): string {
  const text = typeof key === "symbol" ? key.description ?? "" : key;
  return text.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function keyLabel(key: PropertyKey): string {
  return typeof key === "symbol" ? `Symbol(${key.description ?? ""})` : key;
}

function childPath(path: string, key: PropertyKey): string {
  if (typeof key === "symbol") return `${path}[${keyLabel(key)}]`;
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)
    ? `${path}.${key}`
    : `${path}[${JSON.stringify(key)}]`;
}

function isProhibitedKey(key: PropertyKey): boolean {
  const normalized = normalizedKey(key);
  if (normalized === "card" || normalized === "cards" || normalized.includes("methodcard")) {
    return true;
  }
  return prohibitedKeyParts.some((part) => normalized.includes(part));
}

function isAllowedUntrustedTextPath(segments: readonly PropertyKey[]): boolean {
  const names = segments.map(normalizedKey);
  const last = names.at(-1);
  if (last === "question" && names.includes("context")) return true;
  if (!names.includes("provenance")) return false;
  return names.includes("locator") || names.includes("note") || names.includes("labels");
}

function isToolContentText(segments: readonly PropertyKey[]): boolean {
  const names = segments.map(normalizedKey);
  return names.at(-1) === "text" && names.includes("content");
}

function boundaryViolations(root: unknown): BoundaryViolation[] {
  const violations: BoundaryViolation[] = [];
  const seen = new WeakSet<object>();

  function inspectString(value: string, path: string, segments: readonly PropertyKey[]): void {
    const embeddedMethodId = value.match(methodCardId)?.[0];
    if (embeddedMethodId) {
      violations.push({ path, kind: "method-card-id", detail: embeddedMethodId });
    }

    if (isToolContentText(segments)) {
      try {
        const parsed = JSON.parse(value) as unknown;
        visit(parsed, `${path}<json>`, [...segments, "<json>"]);
        return;
      } catch {
        // Plain-text tool content is checked directly below.
      }
    }

    if (!isAllowedUntrustedTextPath(segments)) {
      const match = value.match(interpretiveString)?.[0];
      if (match) violations.push({ path, kind: "interpretive-string", detail: match });
    }
  }

  function visit(value: unknown, path: string, segments: readonly PropertyKey[]): void {
    if (typeof value === "string") {
      inspectString(value, path, segments);
      return;
    }
    if (value === null || (typeof value !== "object" && typeof value !== "function")) return;
    if (seen.has(value)) return;
    seen.add(value);

    for (const key of Reflect.ownKeys(value)) {
      const nextPath = childPath(path, key);
      const nextSegments = [...segments, key];
      if (isProhibitedKey(key)) {
        violations.push({ path: nextPath, kind: "prohibited-key", detail: keyLabel(key) });
      }

      const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
      if (!descriptor) continue;
      if (descriptor.get || descriptor.set) {
        violations.push({ path: nextPath, kind: "accessor", detail: keyLabel(key) });
        continue;
      }
      visit(descriptor.value, nextPath, nextSegments);
    }
  }

  visit(root, "$", []);
  return violations;
}

function expectFactOnlyBoundary(value: unknown, label: string) {
  expect(boundaryViolations(value), label).toEqual([]);
}

function sixLines(values: readonly number[]): SixLiuyaoLines {
  return [...values] as SixLiuyaoLines;
}

describe("Liuyao interpretation-free boundary", () => {
  it("rejects semantic narrative and method material even under benign-looking keys", () => {
    const sentinels: Array<[string, unknown]> = [
      ["guaranteed favorable outcome", { result: "This guarantees a favorable outcome." }],
      ["concatenated method-card key", { METHODCARD: { id: "safe-looking" } }],
      ["prefixed method-card ID", { result: "selected:liuyao.method.timing.v1" }],
      ["workflow card object", { card: { workflow: ["Compare the candidate facts."] } }],
      ["symbol-keyed advice", { [Symbol("advice")]: "Proceed now." }],
    ];

    for (const [name, sentinel] of sentinels) {
      expect(boundaryViolations(sentinel), name).not.toEqual([]);
    }

    const nonEnumerable = {};
    Object.defineProperty(nonEnumerable, "prediction", {
      configurable: true,
      enumerable: false,
      value: "Certain success.",
    });
    expect(boundaryViolations(nonEnumerable), "non-enumerable prediction").not.toEqual([]);
  });

  it("handles cycles and rejects accessors without invoking getters", () => {
    const getter = vi.fn(() => "This guarantees a favorable outcome.");
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    Object.defineProperty(cyclic, "result", {
      configurable: true,
      enumerable: true,
      get: getter,
    });

    expect(boundaryViolations(cyclic)).toContainEqual({
      path: "$.result",
      kind: "accessor",
      detail: "result",
    });
    expect(getter).not.toHaveBeenCalled();
  });

  it("allows only controlled provenance prose and echoed question text", () => {
    expectFactOnlyBoundary({
      context: { question: "Will this guarantee a favorable outcome?" },
      provenance: [{
        locator: "rules/example.md:prediction terminology",
        note: "The source note records a verdict term without emitting a verdict field.",
        labels: { en: "Narrative source label" },
      }],
    }, "controlled untrusted/provenance text");

    expect(boundaryViolations({
      content: [{ type: "text", text: "This guarantees a favorable outcome." }],
    })).not.toEqual([]);
  });

  it("holds across all 90 checked-in static and landmark conformance readings", async () => {
    expect(cases).toHaveLength(90);
    const calculator = new LiuyaoCalculator();
    const readings: Array<{ caseId: string; reading: LiuyaoReading }> = [];

    for (const testCase of cases) {
      const reading = await calculator.calculate({
        system: "liuyao",
        liuyao: {
          lines: sixLines(testCase.lines),
          ...(testCase.castAt && testCase.timezone
            ? { castAt: testCase.castAt, timezone: testCase.timezone }
            : {}),
        },
      });
      expectFactOnlyBoundary(reading, testCase.caseId);
      readings.push({ caseId: testCase.caseId, reading });
    }

    expect({
      timeless: readings.some(({ reading }) => reading.ganzhi === null),
      timed: readings.some(({ reading }) => reading.ganzhi !== null),
      static: readings.some(({ reading }) => reading.changed === null),
      moving: readings.some(({ reading }) => reading.changed !== null),
      hidden: readings.some(({ reading }) => reading.lines.some((line) => line.hiddenLine !== null)),
      changedLine: readings.some(({ reading }) => reading.lines.some((line) => line.changed !== null)),
      states: readings.some(({ reading }) => reading.lines.some((line) => line.stateIds.length > 0)),
      context: readings.some(({ reading }) => Object.keys(reading.context).length > 0),
      provenance: readings.every(({ reading }) => reading.provenance.length > 0),
      display: readings.every(({ reading }) => reading.display.lines.length === 6),
    }).toEqual({
      timeless: true,
      timed: true,
      static: true,
      moving: true,
      hidden: true,
      changedLine: true,
      states: true,
      context: true,
      provenance: true,
      display: true,
    });
  });

  it("scans complete manual and randomized tool results including content and metadata", async () => {
    const manualTimeless = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      question: "Will this guarantee a favorable outcome?",
    });
    const manualTimed = await calculateLiuyao({
      lines: [6, 7, 8, 9, 8, 7],
      question: "What should I reflect on?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    const randomizedTimeless = await castLiuyaoWithRandom({
      question: "What should I reflect on?",
    }, {
      getRandomValues(array) {
        array.fill(0);
        return array;
      },
    });
    const randomizedTimed = await castLiuyaoWithRandom({
      question: "What should I reflect on?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    }, {
      getRandomValues(array) {
        array.fill(1);
        return array;
      },
    });

    const results = { manualTimeless, manualTimed, randomizedTimeless, randomizedTimed };
    for (const [name, result] of Object.entries(results)) {
      if (!("structuredContent" in result)) throw new Error(`Expected successful ${name} result.`);
      expectFactOnlyBoundary(result, name);
      expect(result.content).toHaveLength(1);
    }
    if (!("structuredContent" in randomizedTimed)) {
      throw new Error("Expected successful randomized timed result.");
    }
    expect(randomizedTimed.structuredContent.metadata).toEqual({
      castingMethod: "three-coins:web-crypto",
    });
  });
});
