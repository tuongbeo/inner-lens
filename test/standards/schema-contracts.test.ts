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
});
