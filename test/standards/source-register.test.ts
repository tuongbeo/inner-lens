import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

describe("OMDS source register", () => {
  it("pins every adopted upstream to a full Git revision", () => {
    const register = parse(readFileSync("standards/sources/source-register.yaml", "utf8"));
    expect(register.sources).toHaveLength(7);
    expect(new Set(register.sources.map((source: { sourceId: string }) => source.sourceId)).size).toBe(7);
    for (const source of register.sources) expect(source.revision).toMatch(/^[0-9a-f]{40}$/);
  });
});
