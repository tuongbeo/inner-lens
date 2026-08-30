import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { preProcessFile } from "typescript";

const projectRoot = process.cwd();
const forbiddenRuntimePath = /(?:^|\/)(?:standards\/(?:catalog|generated\/omds-catalog)|method-cards|references|vendor\/liuyao\/johnson-liuyao-divination)(?:\.|\/|$)/;
const forbiddenRuntimeContent = [
  /liuyao\.method\./i,
  /["']methodCards["']/,
  /["']workflow["']\s*:/,
  /johnson-liuyao-divination/i,
  /references\/0[1-9]-/,
] as const;

function resolveLocalImport(importer: string, specifier: string): string | null {
  if (!specifier.startsWith(".")) return null;
  const imported = resolve(dirname(importer), specifier);
  const candidates = [
    imported,
    imported.replace(/\.js$/, ".ts"),
    imported.replace(/\.mjs$/, ".mts"),
    join(imported, "index.ts"),
  ];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

function reachableSourceFiles(entrypoint: string): string[] {
  const pending = [resolve(projectRoot, entrypoint)];
  const seen = new Set<string>();

  while (pending.length > 0) {
    const filename = pending.pop()!;
    if (seen.has(filename)) continue;
    seen.add(filename);
    const source = readFileSync(filename, "utf8");
    const imports = preProcessFile(source, true, true).importedFiles;
    for (const imported of imports) {
      const resolved = resolveLocalImport(filename, imported.fileName);
      if (resolved && !seen.has(resolved)) pending.push(resolved);
    }
  }

  return [...seen].sort();
}

function expectMethodologyFreeSourceGraph(entrypoint: string) {
  const reachable = reachableSourceFiles(entrypoint);
  const relativePaths = reachable.map((filename) => relative(projectRoot, filename));
  expect(relativePaths.filter((filename) => forbiddenRuntimePath.test(filename))).toEqual([]);

  const contentViolations = reachable.flatMap((filename) => {
    const source = readFileSync(filename, "utf8");
    return forbiddenRuntimeContent
      .filter((pattern) => pattern.test(source))
      .map((pattern) => ({ filename: relative(projectRoot, filename), pattern: pattern.source }));
  });
  expect(contentViolations).toEqual([]);
}

describe("Liuyao runtime methodology boundary", () => {
  it("keeps both the calculator and actual Worker source graphs free of method-card modules", () => {
    expectMethodologyFreeSourceGraph("src/calculators/liuyao-calculator.ts");
    expectMethodologyFreeSourceGraph("src/index.ts");
  });

  it("keeps the dry-run Worker bundle free of method-card IDs, workflows, and Johnson source paths", () => {
    const outputDirectory = mkdtempSync(join(tmpdir(), "inner-lens-worker-boundary-"));
    try {
      const wrangler = join(projectRoot, "node_modules", ".bin", "wrangler");
      const result = spawnSync(
        wrangler,
        ["deploy", "--dry-run", "--outdir", outputDirectory],
        { cwd: projectRoot, encoding: "utf8" },
      );
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);

      const bundle = readFileSync(join(outputDirectory, "index.js"), "utf8");
      expect(forbiddenRuntimeContent.flatMap((pattern) => (
        pattern.test(bundle) ? [pattern.source] : []
      ))).toEqual([]);
    } finally {
      rmSync(outputDirectory, { force: true, recursive: true });
    }
  });
});
