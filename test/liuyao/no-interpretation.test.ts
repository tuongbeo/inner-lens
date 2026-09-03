import cases from "../../conformance/liuyao/cases.json";
import { describe, expect, it, vi } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import {
  validateLiuyaoReading,
  validateLiuyaoToolResult,
} from "../../src/calculators/liuyao/runtime-contract.js";
import type { LiuyaoReading } from "../../src/calculators/liuyao/types.js";
import type { LiuyaoLineValue } from "../../src/core/contracts.js";
import worker from "../../src/index.js";
import { calculateLiuyao, castLiuyaoWithRandom } from "../../src/tools/liuyao.js";
import { buildCastingConfirmationPayload, encodeConfirmationToken } from "../../src/time/confirmation-token.js";

function confirmedRandomInput(question = "What should I reflect on?") {
  const casting = { castAtLocal: "2026-08-30T14:30:00", timezone: "Asia/Ho_Chi_Minh" } as const;
  return {
    question,
    confirmedQuestion: true,
    ...casting,
    confirmationToken: encodeConfirmationToken(buildCastingConfirmationPayload(casting), Date.now()),
  };
}

type SemanticViolationKind =
  | "accessor"
  | "directive-string"
  | "interpretive-string"
  | "method-card-id"
  | "prohibited-key";

interface SemanticViolation {
  path: string;
  kind: SemanticViolationKind;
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

const trustedFreeStringPaths = new Set([
  "context.question",
  "provenance[].sourceId", "provenance[].locator", "provenance[].revision", "provenance[].note",
  "temporalContext.strengthStateProvenance[].sourceId", "temporalContext.strengthStateProvenance[].locator",
  "temporalContext.strengthStateProvenance[].revision", "temporalContext.strengthStateProvenance[].note",
  "display.primary.name", "display.primary.lowerTrigram.name", "display.primary.lowerTrigram.chinese", "display.primary.lowerTrigram.element",
  "display.primary.upperTrigram.name", "display.primary.upperTrigram.chinese", "display.primary.upperTrigram.element",
  "display.changed.name", "display.changed.lowerTrigram.name", "display.changed.lowerTrigram.chinese", "display.changed.lowerTrigram.element",
  "display.changed.upperTrigram.name", "display.changed.upperTrigram.chinese", "display.changed.upperTrigram.element",
]);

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

function schemaPath(segments: readonly string[]): string {
  return segments.reduce((path, segment) => (
    segment === "[]" ? `${path}[]` : path ? `${path}.${segment}` : segment
  ), "");
}

function isProhibitedKey(key: PropertyKey): boolean {
  const normalized = normalizedKey(key);
  if (normalized === "card" || normalized === "cards" || normalized.includes("methodcard")) return true;
  return prohibitedKeyParts.some((part) => normalized.includes(part));
}

function semanticViolations(root: unknown): SemanticViolation[] {
  const violations: SemanticViolation[] = [];
  const ancestors = new Set<object>();

  function inspectString(value: string, path: string, segments: readonly string[]): void {
    const methodId = value.match(methodCardId)?.[0];
    if (methodId) violations.push({ path, kind: "method-card-id", detail: methodId });

    const factualPath = schemaPath(segments);
    if (factualPath === "content[].text") {
      try {
        visit(JSON.parse(value) as unknown, `${path}<json>`, []);
      } catch {
        const directive = value.match(directiveString)?.[0];
        if (directive) violations.push({ path, kind: "directive-string", detail: directive });
        const interpretive = value.match(interpretiveString)?.[0];
        if (interpretive) violations.push({ path, kind: "interpretive-string", detail: interpretive });
      }
      return;
    }
    if (trustedFreeStringPaths.has(factualPath)) return;

    const directive = value.match(directiveString)?.[0];
    if (directive) violations.push({ path, kind: "directive-string", detail: directive });
    const interpretive = value.match(interpretiveString)?.[0];
    if (interpretive) violations.push({ path, kind: "interpretive-string", detail: interpretive });
  }

  function visit(value: unknown, path: string, segments: readonly string[]): void {
    if (typeof value === "string") {
      inspectString(value, path, segments);
      return;
    }
    if (value === null || (typeof value !== "object" && typeof value !== "function")) return;
    if (ancestors.has(value)) return;
    ancestors.add(value);
    try {
      for (const key of Reflect.ownKeys(value)) {
        const nextPath = childPath(path, key);
        if (isProhibitedKey(key)) violations.push({ path: nextPath, kind: "prohibited-key", detail: keyLabel(key) });
        const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
        if (!descriptor) continue;
        if (descriptor.get || descriptor.set) {
          violations.push({ path: nextPath, kind: "accessor", detail: keyLabel(key) });
          continue;
        }
        const arrayIndex = Array.isArray(value) && typeof key === "string" && /^(?:0|[1-9]\d*)$/.test(key);
        const nextSegments = segments.length === 0 && key === "structuredContent"
          ? []
          : [...segments, arrayIndex ? "[]" : keyLabel(key)];
        visit(descriptor.value, nextPath, nextSegments);
      }
    } finally {
      ancestors.delete(value);
    }
  }

  visit(root, "$", []);
  return violations;
}

function expectFactOnlyBoundary(value: unknown, label: string): void {
  let validated: unknown;
  if (typeof value === "object" && value !== null && Object.hasOwn(value, "structuredContent")) {
    const structured = (value as { structuredContent?: unknown }).structuredContent;
    if (structured && typeof structured === "object" && (structured as { schemaVersion?: unknown }).schemaVersion === "omds.liuyao-reading.v1") {
      const {
        viewModel: _viewModel,
        overview: _overview,
        interpretationPolicy: _interpretationPolicy,
        inputConfidence: _inputConfidence,
        questionQualityWarnings: _questionQualityWarnings,
        canonicalResult: _canonicalResult,
        castingMethod: _castingMethod,
        ...core
      } = structured as Record<string, unknown>;
      validated = validateLiuyaoReading(core);
    } else {
      validated = validateLiuyaoToolResult(value);
    }
  } else {
    validated = validateLiuyaoReading(value);
  }
  expect(semanticViolations(validated), label).toEqual([]);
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
    for (const [name, sentinel] of sentinels) expect(semanticViolations(sentinel), name).not.toEqual([]);

    const nonEnumerable = {};
    Object.defineProperty(nonEnumerable, "prediction", { configurable: true, enumerable: false, value: "Certain success." });
    expect(semanticViolations(nonEnumerable), "non-enumerable prediction").not.toEqual([]);
  });

  it("handles cycles and rejects accessors without invoking getters", () => {
    const getter = vi.fn(() => "This guarantees a favorable outcome.");
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    Object.defineProperty(cyclic, "result", { configurable: true, enumerable: true, get: getter });
    expect(semanticViolations(cyclic)).toContainEqual({ path: "$.result", kind: "accessor", detail: "result" });
    expect(getter).not.toHaveBeenCalled();
  });

  it("allows the trusted question leaf while the runtime contract pins every provenance leaf", async () => {
    const reading = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 7, 7, 7, 7, 7], question: "Will this guarantee a favorable outcome?" },
    });
    expectFactOnlyBoundary(reading, "exact context.question leaf");

    const mutatedProvenanceLeaf = structuredClone(reading);
    mutatedProvenanceLeaf.provenance[0]!.locator = "rules/example.md:prediction terminology";
    mutatedProvenanceLeaf.provenance[0]!.note = "The source note records a verdict term without emitting a verdict field.";
    expect(semanticViolations(mutatedProvenanceLeaf)).toEqual([]);
    expect(() => validateLiuyaoReading(mutatedProvenanceLeaf)).toThrow(/provenance/i);

    expect(semanticViolations({ content: [{ type: "text", text: "This guarantees a favorable outcome." }] })).not.toEqual([]);

    const nestedNote = structuredClone(mutatedProvenanceLeaf);
    (nestedNote.provenance[0] as unknown as { note: unknown }).note = { result: "You will win. Take the job." };
    expect(() => validateLiuyaoReading(nestedNote)).toThrow();

    const shared = { message: "Recommendation: quit your job." };
    const sharedAlias = structuredClone(reading) as LiuyaoReading & { result: unknown };
    (sharedAlias.provenance[0] as unknown as { note: unknown }).note = shared;
    sharedAlias.result = shared;
    expect(() => validateLiuyaoReading(sharedAlias)).toThrow();
  });

  it("holds across all 96 checked-in static and landmark conformance readings", async () => {
    expect(cases).toHaveLength(96);
    const calculator = new LiuyaoCalculator();
    const readings: Array<{ caseId: string; reading: LiuyaoReading }> = [];
    for (const testCase of cases) {
      const reading = await calculator.calculate({
        system: "liuyao",
        liuyao: {
          lines: sixLines(testCase.lines),
          ...(testCase.castAt && testCase.timezone ? { castAt: testCase.castAt, timezone: testCase.timezone } : {}),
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
      timeless: true, timed: true, static: true, moving: true, hidden: true,
      changedLine: true, states: true, context: true, provenance: true, display: true,
    });
  });

  it("validates and scans complete manual and randomized success and error results", async () => {
    const manualTimeless = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7], question: "Will this guarantee a favorable outcome?", confirmedQuestion: true,
    });
    const manualTimed = await calculateLiuyao({
      lines: [6, 7, 8, 9, 8, 7], question: "What should I reflect on?", confirmedQuestion: true,
      castAtLocal: "2026-08-30T14:30:00", timezone: "Asia/Ho_Chi_Minh",
    });
    const randomizedTimed = await castLiuyaoWithRandom(confirmedRandomInput(), {
      getRandomValues(array) { array.fill(1); return array; },
    });
    const manualInvalid = await calculateLiuyao({
      lines: [7, 7, 7, 7, 7, 7],
      question: "What should I reflect on?",
      confirmedQuestion: true,
      castAtLocal: "2026-08-30T14:30:00",
      timezone: "Recommendation: quit your job liuyao.method.timing.v1",
    });
    const randomizedFailure = await castLiuyaoWithRandom(confirmedRandomInput(), {
      getRandomValues() {
        throw new Error("selected:liuyao.method.timing.v1 You will win. Take the job.");
      },
    });

    const results = {
      manualTimeless,
      manualTimed,
      randomizedTimed,
      manualInvalid,
      randomizedFailure,
    };
    for (const [name, result] of Object.entries(results)) {
      expectFactOnlyBoundary(result, name);
      expect(result.content).toHaveLength(1);
    }
    if (!("isError" in randomizedTimed)) {
      expect(randomizedTimed.structuredContent.castingMethod).toBe("three-coins:web-crypto");
    } else {
      throw new Error("Expected successful randomized timed result.");
    }
    expect(manualInvalid).toMatchObject({ isError: true });
    expect(randomizedFailure).toMatchObject({ isError: true });
  });

  it("production-validates and semantically scans schema-rejected MCP tool results", async () => {
    const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "semantic-invalid",
        method: "tools/call",
        params: {
          name: "cast_liuyao",
          arguments: {
            castAt: "You will win selected:liuyao.method.timing.v1",
            timezone: "Recommendation: quit your job",
          },
        },
      }),
    }), {} as never, {} as never);
    expect(response.status).toBe(200);
    const data = (await response.text())
      .split("\n")
      .find((line) => line.startsWith("data: "));
    if (!data) throw new Error("Expected an MCP SSE response message.");
    const message = JSON.parse(data.slice("data: ".length)) as { result: unknown };

    expectFactOnlyBoundary(message.result, "schema-rejected MCP error result");
    expect(message.result).toEqual({
      content: [{
        type: "text",
        text: '{"error":{"code":"LIUYAO_INVALID_INPUT","message":"The Liuyao request is invalid."}}',
      }],
      structuredContent: {
        error: {
          code: "LIUYAO_INVALID_INPUT",
          message: "The Liuyao request is invalid.",
        },
      },
      isError: true,
    });
  });
});
