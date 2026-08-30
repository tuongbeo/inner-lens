import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";

describe("OMDS tooling", () => {
  it("generates and validates OMDS before the normal project check", () => {
    expect(packageJson.scripts["generate:omds"]).toBe("tsx scripts/generate-omds.ts --write");
    expect(packageJson.scripts["check:omds"]).toBe("tsx scripts/generate-omds.ts --check");
    expect(packageJson.scripts.check).toBe("npm run check:omds && npm run build && npm run test");
  });
});
