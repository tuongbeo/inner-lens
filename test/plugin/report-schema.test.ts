import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import invalidProbability from "../../conformance/reports/invalid-probability-report.json";
import validLiuyao from "../../conformance/reports/valid-liuyao-report.json";
import { validateInterpretationReport } from "../../src/reports/validate-report.js";

function copyValid(): Record<string, unknown> {
  return structuredClone(validLiuyao) as Record<string, unknown>;
}

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : entry.name.endsWith(".ts") ? [path] : [];
  });
}

describe("interpretation report schema", () => {
  it("accepts a traceable Liuyao report", () => {
    expect(validateInterpretationReport(validLiuyao)).toEqual({ valid: true, errors: [] });
  });

  it("accepts the ordinary parsed JSON representation", () => {
    const parsed = JSON.parse(JSON.stringify(validLiuyao));
    expect(validateInterpretationReport(parsed)).toEqual({ valid: true, errors: [] });
  });

  it("does not let an inherited report satisfy root requirements", () => {
    const inherited = Object.create(validLiuyao);
    const result = validateInterpretationReport(inherited);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("required");
  });

  it.each([
    ["reading contract", (report: Record<string, unknown>) => {
      report.readingContract = Object.create(report.readingContract as object);
    }],
    ["interpretation block", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      report.structuralDiagnosis = [Object.create(block)];
    }],
    ["evidence reference", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      const evidence = (block.supportingEvidence as Array<Record<string, unknown>>)[0]!;
      block.supportingEvidence = [Object.create(evidence)];
    }],
  ])("does not let inherited %s properties satisfy nested requirements", (_name, mutate) => {
    const report = copyValid();
    mutate(report);
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("required");
  });

  it("accepts complete own JSON fields on an object with a harmless prototype", () => {
    const report = Object.assign(Object.create({ ignoredPrototypeNote: "not JSON data" }), copyValid());
    expect(validateInterpretationReport(report)).toEqual({ valid: true, errors: [] });
  });

  it("does not invoke an inherited root accessor for a missing required field", () => {
    const report = copyValid();
    delete report.schemaVersion;
    let invoked = false;
    const prototype = {};
    Object.defineProperty(prototype, "schemaVersion", {
      get() {
        invoked = true;
        throw new Error("inherited root getter must not run");
      },
    });
    Object.setPrototypeOf(report, prototype);
    const result = validateInterpretationReport(report);
    expect(invoked).toBe(false);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("/schemaVersion [required]");
  });

  it.each([
    ["reading contract", (report: Record<string, unknown>, markInvoked: () => void) => {
      const contract = report.readingContract as Record<string, unknown>;
      delete contract.domains;
      const prototype = {};
      Object.defineProperty(prototype, "domains", {
        get() {
          markInvoked();
          throw new Error("inherited domains getter must not run");
        },
      });
      Object.setPrototypeOf(contract, prototype);
    }, "/readingContract/domains [required]"],
    ["evidence reference", (report: Record<string, unknown>, markInvoked: () => void) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      const evidence = (block.supportingEvidence as Array<Record<string, unknown>>)[0]!;
      delete evidence.factPath;
      const prototype = {};
      Object.defineProperty(prototype, "factPath", {
        get() {
          markInvoked();
          throw new Error("inherited factPath getter must not run");
        },
      });
      Object.setPrototypeOf(evidence, prototype);
    }, "/structuralDiagnosis/0/supportingEvidence/0/factPath [required]"],
  ])("does not invoke an inherited %s accessor", (_name, mutate, expectedError) => {
    const report = copyValid();
    let invoked = false;
    mutate(report, () => { invoked = true; });
    const result = validateInterpretationReport(report);
    expect(invoked).toBe(false);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain(expectedError);
  });

  it.each([
    ["root", (report: Record<string, unknown>, onGet: () => void) => new Proxy(report, {
      get() {
        onGet();
        throw new Error("root proxy get trap must not run");
      },
    })],
    ["nested reading contract", (report: Record<string, unknown>, onGet: () => void) => {
      report.readingContract = new Proxy(report.readingContract as object, {
        get() {
          onGet();
          throw new Error("nested proxy get trap must not run");
        },
      });
      return report;
    }],
  ])("validates a %s Proxy from own descriptors without invoking get", (_name, wrap) => {
    const report = copyValid();
    let invoked = false;
    const wrapped = wrap(report, () => { invoked = true; });
    expect(validateInterpretationReport(wrapped)).toEqual({ valid: true, errors: [] });
    expect(invoked).toBe(false);
  });

  it("rejects recursive event probability without unrelated fixture failures", () => {
    const result = validateInterpretationReport(invalidProbability);
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("/scenarios/0/probability");
    expect(result.errors[0]).toContain("forbidden-property");

    const repaired = structuredClone(invalidProbability) as Record<string, unknown>;
    delete (repaired.scenarios as Array<Record<string, unknown>>)[0]!.probability;
    expect(repaired).toEqual(validLiuyao);
  });

  it.each([
    ["probability", 0.4],
    ["accuracyScore", 0.4],
    ["compatibilityScore", 0.4],
    ["eventLikelihood", 0.4],
  ])("rejects forbidden key %s at arbitrary nested depth", (key, value) => {
    const report = copyValid();
    const timeline = report.timeline as Array<Record<string, unknown>>;
    timeline[0]!.themes = [{ safe: [{ [key]: value }] }];
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain(`/timeline/0/themes/0/safe/0/${key}`);
    expect(result.errors[0]).toContain("forbidden-property");
  });

  it.each(["confidence", "outcomeConfidence", "event_likelihood", "LikelihoodScore"])(
    "rejects numeric confidence or likelihood alias %s at arbitrary nested depth",
    (key) => {
      const report = copyValid();
      const timeline = report.timeline as Array<Record<string, unknown>>;
      timeline[0]!.conditions = [{ nested: { [key]: 82 } }];
      const result = validateInterpretationReport(report);
      expect(result.valid).toBe(false);
      expect(result.errors[0]).toContain(`/timeline/0/conditions/0/nested/${key}`);
      expect(result.errors[0]).toContain("numeric-confidence-or-likelihood");
    },
  );

  it("does not reject digits in prose, canonical IDs, or fact paths", () => {
    const report = copyValid();
    const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
    block.centralFinding = "Line 1 points to phase 2026 without a numeric outcome estimate.";
    const evidence = (block.supportingEvidence as Array<Record<string, unknown>>)[0]!;
    evidence.factPath = "lines[0].changed.stateIds[2]";
    expect(validateInterpretationReport(report)).toEqual({ valid: true, errors: [] });
  });

  it.each([
    ["root", (report: Record<string, unknown>) => { report.extra = true; }],
    ["reading contract", (report: Record<string, unknown>) => {
      (report.readingContract as Record<string, unknown>).extra = true;
    }],
    ["interpretation block", (report: Record<string, unknown>) => {
      (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!.extra = true;
    }],
    ["evidence", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      (block.supportingEvidence as Array<Record<string, unknown>>)[0]!.extra = true;
    }],
    ["recommendation", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      (block.recommendations as Array<Record<string, unknown>>)[0]!.extra = true;
    }],
    ["timeline", (report: Record<string, unknown>) => {
      (report.timeline as Array<Record<string, unknown>>)[0]!.extra = true;
    }],
    ["scenario", (report: Record<string, unknown>) => {
      (report.scenarios as Array<Record<string, unknown>>)[0]!.extra = true;
    }],
  ])("rejects unknown properties on the %s object", (_name, mutate) => {
    const report = copyValid();
    mutate(report);
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("additionalProperties");
  });

  it.each(["strong-support", "moderate-support"])(
    "requires supporting evidence for %s blocks",
    (supportLevel) => {
      const report = copyValid();
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      block.supportLevel = supportLevel;
      block.supportingEvidence = [];
      const result = validateInterpretationReport(report);
      expect(result.valid).toBe(false);
      expect(result.errors.join(" ")).toContain("supportingEvidence");
    },
  );

  it("requires limitations when an exploratory block has no evidence", () => {
    const report = copyValid();
    const block = (report.domainAnalysis as Array<Record<string, unknown>>)[0]!;
    block.limitations = [];
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("limitations");
  });

  it("requires limitations when an exploratory block has supporting evidence", () => {
    const report = copyValid();
    const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
    block.supportLevel = "exploratory";
    block.limitations = [];
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("limitations");
  });

  it.each([
    ["school ID", (report: Record<string, unknown>) => { report.schoolProfileIds = ["not-an-id"]; }],
    ["method ID", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      (block.supportingEvidence as Array<Record<string, unknown>>)[0]!.methodCardId = "liuyao_bad";
    }],
    ["evidence canonical ID", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      (block.supportingEvidence as Array<Record<string, unknown>>)[0]!.canonicalIds = ["bad"];
    }],
  ])("rejects invalid canonical %s", (_name, mutate) => {
    const report = copyValid();
    mutate(report);
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("pattern");
  });

  it.each([
    ["empty fact path", (evidence: Record<string, unknown>) => { evidence.factPath = ""; }],
    ["missing canonical IDs", (evidence: Record<string, unknown>) => { evidence.canonicalIds = []; }],
  ])("rejects evidence with %s", (_name, mutate) => {
    const report = copyValid();
    const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
    const evidence = (block.supportingEvidence as Array<Record<string, unknown>>)[0]!;
    mutate(evidence);
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toMatch(/minLength|minItems/);
  });

  it.each([
    ["system", (report: Record<string, unknown>) => { report.system = "astrology"; }],
    ["temporal layer", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      (block.supportingEvidence as Array<Record<string, unknown>>)[0]!.temporalLayer = "hour";
    }],
    ["support level", (report: Record<string, unknown>) => {
      (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!.supportLevel = "certain";
    }],
    ["input confidence", (report: Record<string, unknown>) => { report.inputConfidence = 0.8; }],
    ["request type", (report: Record<string, unknown>) => {
      (report.readingContract as Record<string, unknown>).requestType = "forecast";
    }],
    ["recommendation kind", (report: Record<string, unknown>) => {
      const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
      (block.recommendations as Array<Record<string, unknown>>)[0]!.kind = "prescribe";
    }],
    ["timeline clarity", (report: Record<string, unknown>) => {
      (report.timeline as Array<Record<string, unknown>>)[0]!.clarity = "certain";
    }],
    ["scenario branch", (report: Record<string, unknown>) => {
      (report.scenarios as Array<Record<string, unknown>>)[0]!.branch = "guaranteed";
    }],
  ])("rejects invalid %s enum", (_name, mutate) => {
    const report = copyValid();
    mutate(report);
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toMatch(/enum|type|numeric-confidence/);
  });

  it.each([
    ["null", null],
    ["scalar", 7],
    ["array", []],
    ["malformed nested array", { ...validLiuyao, structuralDiagnosis: {} }],
    ["malformed evidence object", (() => {
      const report = copyValid();
      (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!.supportingEvidence = [null];
      return report;
    })()],
  ])("returns stable errors instead of throwing for %s", (_name, value) => {
    expect(() => validateInterpretationReport(value)).not.toThrow();
    const first = validateInterpretationReport(value);
    const second = validateInterpretationReport(value);
    expect(first.valid).toBe(false);
    expect(first.errors).toEqual(second.errors);
    expect(first.errors[0]).toMatch(/^\//);
  });

  it("does not mutate validator input", () => {
    const report = copyValid();
    const before = structuredClone(report);
    validateInterpretationReport(report);
    expect(report).toEqual(before);
  });

  it("returns a stable error when a proxy throws during preflight", () => {
    const hostile = new Proxy({}, {
      ownKeys() {
        throw new Error("proxy ownKeys trap");
      },
    });
    expect(() => validateInterpretationReport(hostile)).not.toThrow();
    expect(validateInterpretationReport(hostile)).toEqual({
      valid: false,
      errors: ["/ [validation-error] proxy ownKeys trap"],
    });
  });

  it("does not throw when a proxy trap throws an unstringifiable Error proxy", () => {
    const unstringifiable = new Proxy(new Error("hidden"), {
      get(target, property, receiver) {
        if (property === "message") {
          return new Proxy({}, {
            get() {
              throw new Error("cannot stringify");
            },
          });
        }
        return Reflect.get(target, property, receiver);
      },
    });
    const hostile = new Proxy({}, {
      ownKeys() {
        throw unstringifiable;
      },
    });
    expect(() => validateInterpretationReport(hostile)).not.toThrow();
    expect(validateInterpretationReport(hostile)).toEqual({
      valid: false,
      errors: ["/ [validation-error] validation failed"],
    });
  });

  it("rejects an accessor without invoking its getter", () => {
    const hostile = copyValid();
    let invoked = false;
    Object.defineProperty(hostile, "hiddenGetter", {
      enumerable: true,
      get() {
        invoked = true;
        throw new Error("getter must not run");
      },
    });
    const result = validateInterpretationReport(hostile);
    expect(invoked).toBe(false);
    expect(result).toEqual({
      valid: false,
      errors: ["/hiddenGetter [accessor-property] accessors are not valid JSON fields"],
    });
  });

  it("accepts shared acyclic evidence as JSON serialization would", () => {
    const report = copyValid();
    const block = (report.structuralDiagnosis as Array<Record<string, unknown>>)[0]!;
    const evidence = (block.supportingEvidence as Array<Record<string, unknown>>)[0]!;
    block.counterEvidence = [evidence];
    expect(validateInterpretationReport(report)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a true cycle with a stable path before AJV", () => {
    const report = copyValid();
    const scenario = (report.scenarios as Array<Record<string, unknown>>)[0]!;
    scenario.signals = [report];
    const first = validateInterpretationReport(report);
    expect(first).toEqual({
      valid: false,
      errors: ["/scenarios/0/signals/0 [cyclic-input] cyclic objects are not valid JSON"],
    });
    expect(validateInterpretationReport(report)).toEqual(first);
  });

  it("rejects a huge sparse accessor array in work proportional to actual keys", () => {
    const report = copyValid();
    const sparse: unknown[] = [];
    let invoked = false;
    Object.defineProperty(sparse, "99999999", {
      enumerable: true,
      configurable: true,
      get() {
        invoked = true;
        throw new Error("sparse accessor must not run");
      },
    });
    report.timeline = sparse;
    const result = validateInterpretationReport(report);
    expect(invoked).toBe(false);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("sparse-array");
    expect(result.errors.join(" ")).toContain("accessor-property");
  });

  it("rejects extra and symbol array fields outside the JSON data model", () => {
    const report = copyValid();
    const timeline = report.timeline as unknown[] & Record<string | symbol, unknown>;
    timeline.extra = true;
    timeline[Symbol("hidden")] = true;
    const result = validateInterpretationReport(report);
    expect(result.valid).toBe(false);
    expect(result.errors.join(" ")).toContain("extra-array-property");
    expect(result.errors.join(" ")).toContain("symbol-property");
  });

  it("permits only the shared v2 structural validator at the runtime report boundary", () => {
    const runtimeFiles = sourceFiles("src").filter((filename) => !filename.startsWith("src/reports/"));
    const forbiddenImport = /(?:from\s*|import\s*\()\s*["'][^"']*(?:reports\/validate-report|interpretation-report\.schema|conformance\/reports)/;
    for (const filename of runtimeFiles) {
      const source = readFileSync(filename, "utf8");
      if (filename === "src/interpretation/runtime/validate-runtime-report.ts") {
        expect(source).toContain('from "../../reports/validate-report-v2.js"');
        expect(source).not.toMatch(/reports\/validate-report\.js/);
        expect(source).not.toMatch(/interpretation-report\.schema|conformance\/reports/);
        continue;
      }
      expect(source, filename).not.toMatch(forbiddenImport);
    }
  });

  it("closes every object-shaped JSON Schema node", () => {
    const schema = JSON.parse(readFileSync("standards/schemas/interpretation-report.schema.json", "utf8"));
    const pending: unknown[] = [schema];
    while (pending.length > 0) {
      const node = pending.pop();
      if (typeof node !== "object" || node === null) continue;
      if (Array.isArray(node)) {
        pending.push(...node);
        continue;
      }
      const record = node as Record<string, unknown>;
      if (record.type === "object") expect(record.additionalProperties, JSON.stringify(record)).toBe(false);
      pending.push(...Object.values(record));
    }
  });
});
