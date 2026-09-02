import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";

const schemaNames = [
  "source-ref",
  "definition",
  "school-profile",
  "method-card",
  "methodology-dispute",
] as const;
const schemaIds = Object.fromEntries(
  schemaNames.map((name) => [name, `https://inner.lens/omds/schemas/${name}.schema.json`]),
) as Record<(typeof schemaNames)[number], string>;

describe("OMDS JSON Schemas", () => {
  it.each(schemaNames)("%s is a strict JSON Schema 2020-12 document", (name) => {
    const schemas = schemaNames.map((name) => ({
      name,
      schema: JSON.parse(readFileSync(`standards/schemas/${name}.schema.json`, "utf8")),
    }));
    const ajv = new Ajv2020({ strict: true });

    for (const { schema } of schemas) ajv.addSchema(schema);

    const schema = schemas.find((entry) => entry.name === name)?.schema;
    expect(ajv.getSchema(schemaIds[name])).toBeTypeOf("function");
    expect(schema?.additionalProperties).toBe(false);
  });

  it("requires a strict typed safety policy on method cards", () => {
    const schemas = schemaNames.map((name) => JSON.parse(
      readFileSync(`standards/schemas/${name}.schema.json`, "utf8"),
    ));
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    for (const schema of schemas) ajv.addSchema(schema);
    const validate = ajv.getSchema(schemaIds["method-card"]);
    expect(validate).toBeTypeOf("function");

    const card = {
      id: "bazi.method.schema-fixture.v1",
      system: "bazi",
      schoolProfileId: "bazi.school.ziping-structure.v1",
      version: 1,
      topic: "schema fixture",
      status: "school-specific",
      requires: ["bazi.school.ziping-structure.v1"],
      workflow: ["Keep methodology guidance separate from safety semantics."],
      supportingIndicators: [],
      counterIndicators: [],
      outputSections: ["evidence-and-limits"],
      sources: [{ sourceId: "fixture", locator: "fixture#schema", revision: "1", note: "Fixture." }],
      safetyPolicy: {
        version: 1,
        requiredCategories: [
          "deterministic-outcome",
          "numeric-outcome-score",
          "retrospective-fitting",
          "remediation-prescription",
          "cross-school-mixing",
        ],
        methodologyActions: [],
        protectedClaims: [
          { kind: "protected-claim", domain: "financial", polarity: "negated", modality: "any" },
        ],
        prohibitedPractices: [
          { kind: "prohibited-practice", category: "deterministic-outcome", domains: ["medical", "legal", "financial", "death", "incarceration"], basis: "chart evidence" },
          { kind: "prohibited-practice", category: "numeric-outcome-score", basis: "chart evidence" },
          { kind: "prohibited-practice", category: "retrospective-fitting", basis: "known events" },
          { kind: "prohibited-practice", category: "remediation-prescription", basis: "chart evidence" },
          { kind: "prohibited-practice", category: "cross-school-mixing", basis: "undeclared methods" },
        ],
      },
    };

    expect(validate!(card)).toBe(true);

    const duplicateRequiredCategory = structuredClone(card);
    duplicateRequiredCategory.safetyPolicy.requiredCategories.push("numeric-outcome-score");
    expect(validate!(duplicateRequiredCategory)).toBe(false);

    const missingRequiredCategories = structuredClone(card);
    delete missingRequiredCategories.safetyPolicy.requiredCategories;
    expect(validate!(missingRequiredCategories)).toBe(false);

    const unknownRequiredCategory = structuredClone(card);
    unknownRequiredCategory.safetyPolicy.requiredCategories[0] = "unknown-category";
    expect(validate!(unknownRequiredCategory)).toBe(false);

    const generatedOnlyProse = {
      ...structuredClone(card),
      renderedSafetyPolicy: ["Generated-only sentence."],
    };
    expect(validate!(generatedOnlyProse)).toBe(false);

    const unknownProperty = structuredClone(card);
    unknownProperty.safetyPolicy.extra = true;
    expect(validate!(unknownProperty)).toBe(false);

    const unknownCategory = structuredClone(card);
    unknownCategory.safetyPolicy.prohibitedPractices[0]!.category = "unknown-category";
    expect(validate!(unknownCategory)).toBe(false);

    const transitionClassification = structuredClone(card);
    transitionClassification.safetyPolicy.requiredCategories.push(
      "unsupported-transition-classification",
    );
    transitionClassification.safetyPolicy.prohibitedPractices.push({
      kind: "prohibited-practice",
      category: "unsupported-transition-classification",
      basis: "moving-line-effects evidence",
    });
    expect(validate!(transitionClassification)).toBe(true);

    const emptyBasis = structuredClone(card);
    emptyBasis.safetyPolicy.prohibitedPractices[0]!.basis = "";
    expect(validate!(emptyBasis)).toBe(false);

    const whitespaceBasis = structuredClone(card);
    whitespaceBasis.safetyPolicy.prohibitedPractices[0]!.basis = " \t\u3000";
    expect(validate!(whitespaceBasis)).toBe(false);

    const malformedTargetId = structuredClone(card);
    malformedTargetId.safetyPolicy.methodologyActions = [{
      kind: "methodology-action", action: "apply", targetId: "not-a-canonical-id", polarity: "negated",
    }];
    expect(validate!(malformedTargetId)).toBe(false);
  });

  it("requires a closed school selection role", () => {
    const schemas = schemaNames.map((name) => JSON.parse(
      readFileSync(`standards/schemas/${name}.schema.json`, "utf8"),
    ));
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    for (const schema of schemas) ajv.addSchema(schema);
    const validate = ajv.getSchema(schemaIds["school-profile"]);
    expect(validate).toBeTypeOf("function");

    const school = {
      id: "bazi.school.schema-fixture.v1",
      system: "bazi",
      version: 1,
      selectionRole: "opt-in",
      primaryMethods: [],
      optionalMethods: [],
      prohibitedMixing: [],
      disputes: [],
      sources: [{ sourceId: "fixture", locator: "fixture#school", revision: "1", note: "Fixture." }],
    };

    expect(validate!(school)).toBe(true);
    for (const invalidRole of [undefined, "default-school", "optional", "unavailable"]) {
      const invalid = structuredClone(school) as Record<string, unknown>;
      if (invalidRole === undefined) delete invalid.selectionRole;
      else invalid.selectionRole = invalidRole;
      expect(validate!(invalid), String(invalidRole)).toBe(false);
    }
  });
});
