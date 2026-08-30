import cases from "../../conformance/liuyao/cases.json";
import { describe, expect, it, vi } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";
import type { LiuyaoLineValue } from "../../src/core/contracts.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";

type BoundaryViolationKind =
  | "accessor"
  | "directive-string"
  | "invalid-factual-string"
  | "invalid-shape"
  | "interpretive-string"
  | "method-card-id"
  | "prohibited-key"
  | "unknown-string";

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
const directiveString = /\b(?:you will|recommendation\s*:|(?:take|quit)\s+(?:the|your|this|that)\b)/i;
const methodCardId = /liuyao\.method\.[a-z0-9.-]+/i;

type ValidationDomain = "generic" | "reading" | "tool";

interface ObjectShape {
  required: readonly string[];
  optional?: readonly string[];
}

const readingObjectShapes = new Map<string, ObjectShape>([
  ["", { required: ["system", "schemaVersion", "schoolProfileId", "lineOrder", "primary", "changed", "lines", "ganzhi", "provenance", "context", "display", "assumptions"], optional: ["metadata"] }],
  ["primary", { required: ["id", "kingWenNumber", "binary", "lowerTrigramId", "upperTrigramId", "palaceId", "palaceElementId", "generationId", "worldLine", "responseLine"] }],
  ["changed", { required: ["id", "kingWenNumber", "binary", "lowerTrigramId", "upperTrigramId", "palaceId", "palaceElementId", "generationId", "worldLine", "responseLine"] }],
  ["lines[]", { required: ["position", "value", "polarityId", "changing", "stemId", "branchId", "elementId", "relationId", "spiritId", "roleIds", "stateIds", "hiddenLine", "changed"] }],
  ["lines[].hiddenLine", { required: ["sourcePosition", "stemId", "branchId", "elementId", "relationId"] }],
  ["lines[].changed", { required: ["polarityId", "stemId", "branchId", "elementId", "relationId"] }],
  ["ganzhi", { required: ["year", "month", "day", "hour", "voidBranchIds"] }],
  ["ganzhi.year", { required: ["stemId", "branchId"] }],
  ["ganzhi.month", { required: ["stemId", "branchId"] }],
  ["ganzhi.day", { required: ["stemId", "branchId"] }],
  ["ganzhi.hour", { required: ["stemId", "branchId"] }],
  ["provenance[]", { required: ["sourceId", "locator", "revision", "note"] }],
  ["context", { required: [], optional: ["question", "castAt", "timezone"] }],
  ["display", { required: ["lines", "changingLines", "primary", "changed"] }],
  ["display.lines[]", { required: ["position", "value", "polarity", "changing"] }],
  ["display.primary", { required: ["kingWenNumber", "name", "binary", "lowerTrigram", "upperTrigram"] }],
  ["display.changed", { required: ["kingWenNumber", "name", "binary", "lowerTrigram", "upperTrigram"] }],
  ["display.primary.lowerTrigram", { required: ["name", "chinese", "element"] }],
  ["display.primary.upperTrigram", { required: ["name", "chinese", "element"] }],
  ["display.changed.lowerTrigram", { required: ["name", "chinese", "element"] }],
  ["display.changed.upperTrigram", { required: ["name", "chinese", "element"] }],
  ["metadata", { required: ["castingMethod"] }],
]);

const readingArrayPaths = new Set([
  "lines", "lines[].roleIds", "lines[].stateIds", "ganzhi.voidBranchIds",
  "provenance", "display.lines", "display.changingLines", "assumptions",
]);

const toolObjectShapes = new Map<string, ObjectShape>([
  ["", { required: ["content", "structuredContent"] }],
  ["content[]", { required: ["type", "text"] }],
]);
const toolArrayPaths = new Set(["content"]);

const freeReadingStringPaths = new Set([
  "context.question",
  "provenance[].sourceId", "provenance[].locator", "provenance[].revision", "provenance[].note",
  "display.primary.name", "display.primary.lowerTrigram.name", "display.primary.lowerTrigram.chinese", "display.primary.lowerTrigram.element",
  "display.primary.upperTrigram.name", "display.primary.upperTrigram.chinese", "display.primary.upperTrigram.element",
  "display.changed.name", "display.changed.lowerTrigram.name", "display.changed.lowerTrigram.chinese", "display.changed.lowerTrigram.element",
  "display.changed.upperTrigram.name", "display.changed.upperTrigram.chinese", "display.changed.upperTrigram.element",
]);

const canonicalIdPaths = new Set([
  "schoolProfileId",
  "primary.id", "primary.lowerTrigramId", "primary.upperTrigramId", "primary.palaceId", "primary.palaceElementId", "primary.generationId",
  "changed.id", "changed.lowerTrigramId", "changed.upperTrigramId", "changed.palaceId", "changed.palaceElementId", "changed.generationId",
  "lines[].polarityId", "lines[].stemId", "lines[].branchId", "lines[].elementId", "lines[].relationId", "lines[].spiritId",
  "lines[].roleIds[]", "lines[].stateIds[]",
  "lines[].hiddenLine.stemId", "lines[].hiddenLine.branchId", "lines[].hiddenLine.elementId", "lines[].hiddenLine.relationId",
  "lines[].changed.polarityId", "lines[].changed.stemId", "lines[].changed.branchId", "lines[].changed.elementId", "lines[].changed.relationId",
  "ganzhi.year.stemId", "ganzhi.year.branchId", "ganzhi.month.stemId", "ganzhi.month.branchId",
  "ganzhi.day.stemId", "ganzhi.day.branchId", "ganzhi.hour.stemId", "ganzhi.hour.branchId", "ganzhi.voidBranchIds[]",
]);

const allowedAssumptions = new Set([
  "Lines are supplied and returned from bottom to top.",
  "Values use the three-coin convention: 6 old yin, 7 young yang, 8 young yin, and 9 old yang.",
  "Hidden lines are derived structurally from the primary palace base and visible primary relations.",
  "Ganzhi, Six Spirits, and independent strength states use the explicit casting instant and timezone.",
  "Ganzhi, Six Spirits, and strength states are absent because no explicit casting instant and timezone were supplied.",
]);
const exactReadingStringDomains = new Map<string, ReadonlySet<string>>([
  ["system", new Set(["liuyao"])],
  ["schemaVersion", new Set(["omds.liuyao-reading.v1"])],
  ["lineOrder", new Set(["bottom-to-top"])],
  ["display.lines[].polarity", new Set(["yin", "yang"])],
  ["metadata.castingMethod", new Set(["three-coins:web-crypto"])],
]);
const binaryStringPaths = new Set([
  "primary.binary", "changed.binary", "display.primary.binary", "display.changed.binary",
]);
const nullableStringPaths = new Set(["lines[].spiritId"]);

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

function schemaPath(segments: readonly string[]): string {
  return segments.reduce((path, segment) => (
    segment === "[]" ? `${path}[]` : path ? `${path}.${segment}` : segment
  ), "");
}

function ownDataValue(value: object, key: PropertyKey): unknown {
  const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
  return descriptor && "value" in descriptor ? descriptor.value : undefined;
}

function inferDomain(root: unknown): ValidationDomain {
  if (!root || typeof root !== "object") return "generic";
  if (
    ownDataValue(root, "system") === "liuyao" &&
    ownDataValue(root, "schemaVersion") === "omds.liuyao-reading.v1"
  ) return "reading";
  if (Array.isArray(ownDataValue(root, "content")) && ownDataValue(root, "structuredContent")) {
    return "tool";
  }
  return "generic";
}

function expectsString(domain: ValidationDomain, factualPath: string): boolean {
  if (domain === "tool") return factualPath === "content[].type" || factualPath === "content[].text";
  if (domain !== "reading") return false;
  return freeReadingStringPaths.has(factualPath) ||
    factualPath === "assumptions[]" ||
    canonicalIdPaths.has(factualPath) ||
    exactReadingStringDomains.has(factualPath) ||
    binaryStringPaths.has(factualPath) ||
    factualPath === "context.castAt" ||
    factualPath === "context.timezone";
}

function boundaryViolations(root: unknown): BoundaryViolation[] {
  const violations: BoundaryViolation[] = [];
  const ancestors = new Set<object>();

  function inspectString(
    value: string,
    path: string,
    domain: ValidationDomain,
    segments: readonly string[],
  ): void {
    const embeddedMethodId = value.match(methodCardId)?.[0];
    if (embeddedMethodId) {
      violations.push({ path, kind: "method-card-id", detail: embeddedMethodId });
    }

    const factualPath = schemaPath(segments);
    if (domain === "tool" && factualPath === "content[].text") {
      try {
        const parsed = JSON.parse(value) as unknown;
        visit(parsed, `${path}<json>`, "reading", []);
        return;
      } catch {
        violations.push({ path, kind: "invalid-factual-string", detail: "tool text is not a Liuyao reading JSON envelope" });
      }
    }

    if (domain === "reading" && freeReadingStringPaths.has(factualPath)) return;

    if (domain === "reading" && factualPath === "assumptions[]") {
      if (!allowedAssumptions.has(value)) {
        violations.push({ path, kind: "invalid-factual-string", detail: value });
      }
      return;
    }

    if (domain === "reading" && canonicalIdPaths.has(factualPath)) {
      if (!/^(?:common|liuyao)\.[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(value)) {
        violations.push({ path, kind: "invalid-factual-string", detail: value });
      }
      return;
    }

    const exactDomain = exactReadingStringDomains.get(factualPath);
    if (domain === "reading" && exactDomain) {
      if (!exactDomain.has(value)) {
        violations.push({ path, kind: "invalid-factual-string", detail: value });
      }
      return;
    }

    if (domain === "reading" && binaryStringPaths.has(factualPath)) {
      if (!/^[01]{6}$/.test(value)) violations.push({ path, kind: "invalid-factual-string", detail: value });
      return;
    }
    if (domain === "reading" && factualPath === "context.castAt") {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
        violations.push({ path, kind: "invalid-factual-string", detail: value });
      }
      return;
    }
    if (domain === "reading" && factualPath === "context.timezone") {
      if (!/^[A-Za-z_+-]+(?:\/[A-Za-z0-9_+-]+)+$/.test(value)) {
        violations.push({ path, kind: "invalid-factual-string", detail: value });
      }
      return;
    }
    if (domain === "tool" && factualPath === "content[].type") {
      if (value !== "text") violations.push({ path, kind: "invalid-factual-string", detail: value });
      return;
    }

    const directive = value.match(directiveString)?.[0];
    if (directive) violations.push({ path, kind: "directive-string", detail: directive });
    const interpretive = value.match(interpretiveString)?.[0];
    if (interpretive) violations.push({ path, kind: "interpretive-string", detail: interpretive });
    violations.push({ path, kind: "unknown-string", detail: value });
  }

  function validateContainerShape(
    value: object,
    path: string,
    domain: ValidationDomain,
    segments: readonly string[],
  ): void {
    if (domain === "generic") return;
    const factualPath = schemaPath(segments);
    if (Array.isArray(value)) {
      const allowed = domain === "reading" ? readingArrayPaths : toolArrayPaths;
      if (!allowed.has(factualPath)) {
        violations.push({ path, kind: "invalid-shape", detail: `unexpected array at ${factualPath || "<root>"}` });
      }
      for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== "string" || (key !== "length" && !/^(?:0|[1-9]\d*)$/.test(key))) {
          violations.push({ path: childPath(path, key), kind: "invalid-shape", detail: "unexpected array property" });
        }
      }
      return;
    }

    const shape = (domain === "reading" ? readingObjectShapes : toolObjectShapes).get(factualPath);
    if (!shape) {
      violations.push({ path, kind: "invalid-shape", detail: `unexpected object at ${factualPath || "<root>"}` });
      return;
    }
    const allowed = new Set([...shape.required, ...(shape.optional ?? [])]);
    const actualStringKeys = new Set<string>();
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string" || !allowed.has(key)) {
        violations.push({ path: childPath(path, key), kind: "invalid-shape", detail: "unexpected object property" });
      } else {
        actualStringKeys.add(key);
      }
    }
    for (const key of shape.required) {
      if (!actualStringKeys.has(key)) {
        violations.push({ path: childPath(path, key), kind: "invalid-shape", detail: "missing required property" });
      }
    }
  }

  function visit(
    value: unknown,
    path: string,
    domain: ValidationDomain,
    segments: readonly string[],
  ): void {
    if (typeof value === "string") {
      inspectString(value, path, domain, segments);
      return;
    }
    if (value === null || (typeof value !== "object" && typeof value !== "function")) {
      const factualPath = schemaPath(segments);
      if (expectsString(domain, factualPath) && !(value === null && nullableStringPaths.has(factualPath))) {
        violations.push({ path, kind: "invalid-shape", detail: `expected string at ${factualPath}` });
      }
      return;
    }
    if (ancestors.has(value)) return;
    ancestors.add(value);

    try {
      validateContainerShape(value, path, domain, segments);

      for (const key of Reflect.ownKeys(value)) {
        const nextPath = childPath(path, key);
        const arrayIndex = Array.isArray(value) && typeof key === "string" && /^(?:0|[1-9]\d*)$/.test(key);
        const nextSegments = [...segments, arrayIndex ? "[]" : keyLabel(key)];
        if (isProhibitedKey(key)) {
          violations.push({ path: nextPath, kind: "prohibited-key", detail: keyLabel(key) });
        }

        const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
        if (!descriptor) continue;
        if (descriptor.get || descriptor.set) {
          violations.push({ path: nextPath, kind: "accessor", detail: keyLabel(key) });
          continue;
        }

        if (domain === "tool" && segments.length === 0 && key === "structuredContent") {
          visit(descriptor.value, nextPath, "reading", []);
        } else {
          visit(descriptor.value, nextPath, domain, nextSegments);
        }
      }
    } finally {
      ancestors.delete(value);
    }
  }

  visit(root, "$", inferDomain(root), []);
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
      ["future directive", { result: "You will win. Take the job." }],
      ["explicit recommendation", { result: "Recommendation: quit your job." }],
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

  it("allows exact trusted leaves but rejects nested provenance and alias-path bypasses", async () => {
    const calculator = new LiuyaoCalculator();
    const reading = await calculator.calculate({
      system: "liuyao",
      liuyao: {
        lines: [7, 7, 7, 7, 7, 7],
        question: "Will this guarantee a favorable outcome?",
      },
    });
    reading.provenance[0]!.locator = "rules/example.md:prediction terminology";
    reading.provenance[0]!.note = "The source note records a verdict term without emitting a verdict field.";
    expectFactOnlyBoundary(reading, "exact context.question and SourceRef string leaves");

    expect(boundaryViolations({
      content: [{ type: "text", text: "This guarantees a favorable outcome." }],
    })).not.toEqual([]);

    const nestedNote = structuredClone(reading);
    (nestedNote.provenance[0] as unknown as { note: unknown }).note = {
      result: "You will win. Take the job.",
    };
    expect(boundaryViolations(nestedNote), "nested provenance.note object").toEqual(
      expect.arrayContaining([expect.objectContaining({
        path: '$.provenance["0"].note',
        kind: "invalid-shape",
      })]),
    );

    const shared = { message: "Recommendation: quit your job." };
    const sharedAlias = structuredClone(reading) as LiuyaoReading & { result: unknown };
    (sharedAlias.provenance[0] as unknown as { note: unknown }).note = shared;
    sharedAlias.result = shared;
    expect(boundaryViolations(sharedAlias), "shared alias under allowed and disallowed paths").toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: '$.provenance["0"].note', kind: "invalid-shape" }),
        expect.objectContaining({ path: "$.result.message", kind: "unknown-string" }),
      ]),
    );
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
