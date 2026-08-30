import { describe, expect, it } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";

type ValueKind = "array" | "null" | "object" | "string" | "number" | "boolean" | "undefined";

interface FieldOccurrence {
  path: string;
  key: string;
  valueKind: ValueKind;
}

const prohibitedToken = /^(?:predictions?|predictive|verdicts?|auspicious|inauspicious|probabilit(?:y|ies)|confidence|advice|interpretations?|interpretive|scores?|scoring|narratives?|workflow|methodology)$/;
const prohibitedAssumptionLanguage = /prediction|verdict|auspicious|inauspicious|probability|confidence|certainty|advice|interpretation|scoring|narrative/i;

function tokensOf(key: string): string[] {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

function isProhibitedKey(key: string): boolean {
  const tokens = tokensOf(key);
  if (tokens.some((token) => prohibitedToken.test(token))) return true;
  return tokens.some((token, index) => token === "method" && /^cards?$/.test(tokens[index + 1] ?? ""));
}

function valueKind(value: unknown): ValueKind {
  if (Array.isArray(value)) return "array";
  if (value === null) return "null";
  return typeof value as Exclude<ValueKind, "array" | "null">;
}

function prohibitedFields(value: unknown, path = "$", seen = new Set<object>()): FieldOccurrence[] {
  if (!value || typeof value !== "object") return [];
  if (seen.has(value)) return [];
  seen.add(value);

  if (Array.isArray(value)) {
    return value.flatMap((child, index) => prohibitedFields(child, `${path}[${index}]`, seen));
  }

  return Object.entries(value).flatMap(([key, child]) => {
    const childPath = `${path}.${key}`;
    const occurrence = isProhibitedKey(key)
      ? [{ path: childPath, key, valueKind: valueKind(child) }]
      : [];
    return [...occurrence, ...prohibitedFields(child, childPath, seen)];
  });
}

function methodCardIds(value: unknown): string[] {
  if (typeof value === "string") return /^liuyao\.method\./.test(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(methodCardIds);
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(methodCardIds);
}

function expectFactOnlyBoundary(value: unknown) {
  expect(prohibitedFields(value)).toEqual([]);
  expect(methodCardIds(value)).toEqual([]);
}

describe("Liuyao interpretation-free boundary", () => {
  it("keeps representative timeless and timed calculator readings free of interpretive and methodology fields", async () => {
    const calculator = new LiuyaoCalculator();
    const readings = await Promise.all([
      calculator.calculate({
        system: "liuyao",
        liuyao: { lines: [7, 7, 7, 7, 7, 7] },
      }),
      calculator.calculate({
        system: "liuyao",
        liuyao: { lines: [6, 7, 8, 9, 8, 7] },
      }),
      calculator.calculate({
        system: "liuyao",
        liuyao: {
          lines: [8, 8, 7, 7, 8, 7],
          castAt: "2026-08-30T14:30:00+07:00",
          timezone: "Asia/Ho_Chi_Minh",
        },
      }),
      calculator.calculate({
        system: "liuyao",
        liuyao: {
          lines: [9, 8, 6, 7, 9, 8],
          castAt: "2026-06-29T14:30:00+08:00",
          timezone: "Asia/Shanghai",
        },
      }),
    ]);

    for (const reading of readings) expectFactOnlyBoundary(reading);
  });

  it("keeps manual and randomized tool structuredContent free of interpretive and methodology fields", async () => {
    const manual = await calculateLiuyao({
      lines: [6, 7, 8, 9, 8, 7],
      question: "How should I reflect on this decision?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    });
    const randomized = await castLiuyaoWithRandom({
      question: "How should I reflect on this decision?",
      castAt: "2026-08-30T14:30:00+07:00",
      timezone: "Asia/Ho_Chi_Minh",
    }, {
      getRandomValues(array) {
        array.set([0, 1, 0]);
        return array;
      },
    });

    if (!("structuredContent" in manual) || !("structuredContent" in randomized)) {
      throw new Error("Expected successful Liuyao tool results.");
    }
    expectFactOnlyBoundary(manual.structuredContent);
    expectFactOnlyBoundary(randomized.structuredContent);
  });

  it("limits assumptions to calculation conventions", async () => {
    const calculator = new LiuyaoCalculator();
    const readings = await Promise.all([
      calculator.calculate({
        system: "liuyao",
        liuyao: { lines: [7, 7, 7, 7, 7, 7] },
      }),
      calculator.calculate({
        system: "liuyao",
        liuyao: {
          lines: [6, 7, 8, 9, 8, 7],
          castAt: "2026-08-30T14:30:00+07:00",
          timezone: "Asia/Ho_Chi_Minh",
        },
      }),
    ]);

    for (const reading of readings) {
      expect(reading.assumptions).not.toHaveLength(0);
      expect(reading.assumptions.every((assumption) => typeof assumption === "string")).toBe(true);
      expect(reading.assumptions.join(" ")).not.toMatch(prohibitedAssumptionLanguage);
    }
  });
});
