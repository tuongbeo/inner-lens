import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateCatalog, renderCatalogModule } from "../../scripts/generate-omds.js";

function withCopiedStandards(run: (rootDir: string) => void): void {
  const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-omds-"));
  cpSync(join(process.cwd(), "standards"), join(rootDir, "standards"), { recursive: true });

  try {
    run(rootDir);
  } finally {
    rmSync(rootDir, { force: true, recursive: true });
  }
}

describe("OMDS generator", () => {
  it("loads valid artifacts in canonical ID order", async () => {
    const catalog = await generateCatalog(process.cwd());
    const ids = catalog.definitions.map((entry) => entry.id);

    expect(ids).toEqual([...ids].sort());
    expect(catalog.schools.map((entry) => entry.id)).toContain("ziwei.school.zhongzhou.v1");
  });

  it("renders byte-stable TypeScript", async () => {
    const catalog = await generateCatalog(process.cwd());

    expect(renderCatalogModule(catalog)).toBe(renderCatalogModule(catalog));
  });

  it("rejects duplicate canonical IDs across artifacts", () => {
    withCopiedStandards((rootDir) => {
      const registryFile = join(rootDir, "standards", "registry", "common", "five-elements.yaml");
      const duplicateFile = join(rootDir, "standards", "registry", "common", "zz-duplicate.yaml");
      writeFileSync(duplicateFile, readFileSync(registryFile, "utf8"), "utf8");

      expect(() => generateCatalog(rootDir)).toThrow("Duplicate canonical ID");
    });
  });

  it("rejects method cards that reference an unknown school profile", () => {
    withCopiedStandards((rootDir) => {
      const methodCardFile = join(
        rootDir,
        "standards",
        "method-cards",
        "liuyao-question-contract-v1.yaml",
      );
      const methodCard = readFileSync(methodCardFile, "utf8").replace(
        "liuyao.school.jingfang-zengshan.v1",
        "liuyao.school.unknown.v1",
      );
      writeFileSync(methodCardFile, methodCard, "utf8");

      expect(() => generateCatalog(rootDir)).toThrow(
        "Unknown schoolProfileId liuyao.school.unknown.v1 in liuyao.method.question-contract.v1",
      );
    });
  });

  it("reports stale generated output from the check CLI", () => {
    withCopiedStandards((rootDir) => {
      const result = spawnSync(
        join(process.cwd(), "node_modules", ".bin", "tsx"),
        [join(process.cwd(), "scripts", "generate-omds.ts"), "--check"],
        { cwd: rootDir, encoding: "utf8" },
      );

      expect(result.status).toBe(1);
      expect(result.stderr.trim()).toBe(
        "OMDS generated catalog is stale; run npm run generate:omds",
      );
    });
  });
});
