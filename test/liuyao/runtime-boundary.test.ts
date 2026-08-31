import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as ts from "typescript";

const projectRoot = process.cwd();
const forbiddenRuntimePath = /(?:^|\/)(?:src\/policies\/method-safety-parser\.ts|standards\/(?:catalog|generated\/omds-catalog)|method-cards|references|vendor\/liuyao\/johnson-liuyao-divination)(?:\.|\/|$)/;
const forbiddenRuntimeContent = [
  { name: "method-card ID", pattern: /liuyao\.method\./i },
  { name: "methodCards token", pattern: /\bmethodCards\b/i },
  { name: "workflow token", pattern: /\bworkflow\b/i },
  { name: "safety parser function", pattern: /\bparseSafetyInstruction\b/ },
  { name: "safety parser action kind", pattern: /\bMethodActionKind\b/ },
  { name: "Johnson methodology source", pattern: /johnson-liuyao-divination/i },
  {
    name: "methodology source path",
    pattern: /(?:standards[\\/](?:method-cards|references)|vendor[\\/]liuyao[\\/]johnson-liuyao-divination|references[\\/](?:0[1-9]|1[01])-)/i,
  },
] as const;

export interface RuntimeContentViolation {
  filename: string;
  guard: string;
  match: string;
}

export function runtimeContentViolations(
  chunks: Readonly<Record<string, string>>,
): RuntimeContentViolation[] {
  return Object.entries(chunks).flatMap(([filename, source]) => (
    forbiddenRuntimeContent.flatMap(({ name, pattern }) => {
      const match = source.match(pattern)?.[0];
      return match ? [{ filename, guard: name, match }] : [];
    })
  ));
}

function emittedJavaScriptChunks(directory: string): Record<string, string> {
  const chunks: Record<string, string> = {};
  const pending = [directory];
  while (pending.length > 0) {
    const current = pending.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const absolute = join(current, entry.name);
      if (entry.isDirectory()) {
        pending.push(absolute);
      } else if (/\.(?:c|m)?js$/i.test(entry.name)) {
        chunks[relative(directory, absolute)] = readFileSync(absolute, "utf8");
      }
    }
  }
  return chunks;
}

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

function runtimeImportSpecifiers(source: string, filename: string): string[] {
  const sourceFile = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const specifiers: string[] = [];

  function visit(node: ts.Node): void {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      const hasRuntimeBinding = !clause || (!clause.isTypeOnly && (
        clause.name !== undefined ||
        clause.namedBindings === undefined ||
        ts.isNamespaceImport(clause.namedBindings) ||
        clause.namedBindings.elements.some((element) => !element.isTypeOnly)
      ));
      if (hasRuntimeBinding) specifiers.push(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const hasRuntimeBinding = !node.isTypeOnly && (
        node.exportClause === undefined ||
        ts.isNamespaceExport(node.exportClause) ||
        node.exportClause.elements.some((element) => !element.isTypeOnly)
      );
      if (hasRuntimeBinding) specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0]!)
    ) {
      specifiers.push(node.arguments[0]!.text);
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return specifiers;
}

function reachableSourceFiles(entrypoint: string): string[] {
  const pending = [resolve(projectRoot, entrypoint)];
  const seen = new Set<string>();

  while (pending.length > 0) {
    const filename = pending.pop()!;
    if (seen.has(filename)) continue;
    seen.add(filename);
    const source = readFileSync(filename, "utf8");
    for (const specifier of runtimeImportSpecifiers(source, filename)) {
      const resolved = resolveLocalImport(filename, specifier);
      if (resolved && !seen.has(resolved)) pending.push(resolved);
    }
  }

  return [...seen].sort();
}

function expectMethodologyFreeSourceGraph(entrypoint: string) {
  const reachable = reachableSourceFiles(entrypoint);
  const relativePaths = reachable.map((filename) => relative(projectRoot, filename));
  expect(relativePaths.filter((filename) => forbiddenRuntimePath.test(filename))).toEqual([]);

  const reachableContent = Object.fromEntries(reachable.map((filename) => [
    relative(projectRoot, filename),
    readFileSync(filename, "utf8"),
  ]));
  expect(runtimeContentViolations(reachableContent)).toEqual([]);
}

describe("Liuyao runtime methodology boundary", () => {
  it.each([
    ["bare methodCards property", "const value = { methodCards: [] };"],
    ["quoted methodCards property", "const value = { 'methodCards': [] };"],
    ["workflow shorthand", "const workflow = []; const value = { workflow };"],
    ["minified workflow property", "let a={workflow:[]};"],
    ["method-card ID", "const id='prefix:liuyao.method.timing.v1';"],
    ["Johnson path", "const path='vendor/liuyao/johnson-liuyao-divination/x';"],
    ["safety parser function", "const fn='parseSafetyInstruction';"],
    ["safety parser action kind", "const kind='MethodActionKind';"],
  ])("rejects synthetic bundle content with %s", (_name, source) => {
    expect(runtimeContentViolations({ "index.js": source })).not.toEqual([]);
  });

  it("rejects forbidden content in a recursively emitted split chunk", () => {
    expect(runtimeContentViolations({
      "index.js": "import('./chunks/methods.js');",
      "chunks/methods.js": "const workflow=[];export{workflow};",
    })).toEqual([
      expect.objectContaining({ filename: "chunks/methods.js", guard: "workflow token" }),
    ]);
  });

  it("keeps every calculator and the actual Worker source graph free of method packs and generated catalogs", () => {
    for (const entrypoint of [
      "src/calculators/liuyao-calculator.ts",
      "src/calculators/bazi-calculator.ts",
      "src/calculators/ziwei-calculator.ts",
      "src/index.ts",
    ]) {
      expectMethodologyFreeSourceGraph(entrypoint);
    }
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

      const chunks = emittedJavaScriptChunks(outputDirectory);
      expect(Object.keys(chunks)).not.toHaveLength(0);
      expect(runtimeContentViolations(chunks)).toEqual([]);
    } finally {
      rmSync(outputDirectory, { force: true, recursive: true });
    }
  });
});
