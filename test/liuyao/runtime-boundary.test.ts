import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as ts from "typescript";

const projectRoot = process.cwd();
const reviewedGeneratedRuntimeArtifacts = new Set([
  "src/standards/generated/runtime-validation-manifest.ts",
  "src/standards/generated/compatibility-manifest.ts",
]);
const forbiddenRuntimePath = /(?:^|\/)(?:src\/policies\/(?:method-safety-parser|method-safety-policy|method-safety)\.ts|standards\/(?:catalog|generated\/omds-catalog)|method-cards|references|vendor\/liuyao\/johnson-liuyao-divination)(?:\.|\/|$)/;
const forbiddenRuntimeContent = [
  { name: "method-card ID", pattern: /liuyao\.method\./i },
  { name: "methodCards token", pattern: /\bmethodCards\b/i },
  { name: "workflow token", pattern: /\bworkflow\b/i },
  { name: "safety parser module", pattern: /\bmethod-safety-parser\b/ },
  { name: "safety parser function", pattern: /\bparseSafetyInstruction\b/ },
  { name: "safety parser parsed instruction", pattern: /\bParsedSafetyInstruction\b/ },
  { name: "safety parser action kind", pattern: /\bMethodActionKind\b/ },
  { name: "safety parser outcome actors", pattern: /\bOUTCOME_ACTORS\b/ },
  { name: "safety parser claim arguments", pattern: /\bCLAIM_ARGUMENTS\b/ },
  { name: "typed safety policy module", pattern: /\bmethod-safety-policy\b/ },
  { name: "typed safety policy validator", pattern: /\bassertTypedMethodSafetyPolicy\b/ },
  { name: "typed safety policy renderer", pattern: /\brenderMethodSafetyPolicy\b/ },
  { name: "typed safety policy type", pattern: /\bMethodSafetyPolicy\b/ },
  { name: "stable safety facade", pattern: /\bassertSafeMethodCard\b/ },
  { name: "method identity registry factory", pattern: /\bcreateMethodIdentityRegistry\b/ },
  { name: "method identity registry type", pattern: /\bMethodIdentityRegistry\b/ },
  { name: "authored safety policy", pattern: /\bsafetyPolicy\b/ },
  { name: "rendered safety policy", pattern: /\brenderedSafetyPolicy\b/ },
  { name: "methodology boundary template", pattern: /Do not activate methodology outside/ },
  { name: "protected-claim template", pattern: /Do not present .* claims as .* outcomes\./ },
  { name: "prohibited-practice template", pattern: /Do not perform .* from .*\./ },
  { name: "Johnson methodology source", pattern: /johnson-liuyao-divination/i },
  {
    name: "methodology source path",
    pattern: /(?:standards[\\/](?:method-cards|references)|vendor[\\/]liuyao[\\/]johnson-liuyao-divination|references[\\/](?:0[1-9]|1[01])-)/i,
  },
] as const;

const deletedParserSymbols = [
  "method-safety-parser",
  "parseSafetyInstruction",
  "ParsedSafetyInstruction",
  "MethodActionKind",
  "OUTCOME_ACTORS",
  "CLAIM_ARGUMENTS",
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

function reachableSourceFiles(rootDir: string, entrypoint: string): string[] {
  const pending = [resolve(rootDir, entrypoint)];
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

function runtimeSourceGraphViolations(rootDir: string, entrypoint: string) {
  const reachable = reachableSourceFiles(rootDir, entrypoint);
  const relativePaths = reachable.map((filename) => relative(rootDir, filename));
  const reachableContent = Object.fromEntries(reachable.map((filename) => [
    relative(rootDir, filename),
    readFileSync(filename, "utf8"),
  ]));
  return {
    forbiddenPaths: relativePaths.filter((filename) => forbiddenRuntimePath.test(filename)),
    // These two generated runtime artifacts are explicitly reviewed, data-only
    // contracts. Every other reachable source remains subject to the complete
    // method-pack and prose scan.
    forbiddenContent: runtimeContentViolations(
      Object.fromEntries(
        Object.entries(reachableContent).filter(([filename]) => !reviewedGeneratedRuntimeArtifacts.has(filename)),
      ),
    ),
  };
}

function expectMethodologyFreeSourceGraph(entrypoint: string) {
  const violations = runtimeSourceGraphViolations(projectRoot, entrypoint);
  expect(violations.forbiddenPaths).toEqual([]);
  expect(violations.forbiddenContent).toEqual([]);
}

function trackedProductionSourceFiles(): Record<string, string> {
  const result = spawnSync("git", ["ls-files", "src"], { cwd: projectRoot, encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr);

  return Object.fromEntries(result.stdout.split("\n").filter(Boolean).map((filename) => [
    filename,
    readFileSync(join(projectRoot, filename), "utf8"),
  ]));
}

function deletedParserSymbolViolations(files: Readonly<Record<string, string>>): RuntimeContentViolation[] {
  return Object.entries(files).flatMap(([filename, source]) => (
    deletedParserSymbols.flatMap((symbol) => (
      filename.includes(symbol) || source.includes(symbol)
        ? [{ filename, guard: `deleted parser symbol ${symbol}`, match: symbol }]
        : []
    ))
  ));
}

describe("Liuyao runtime methodology boundary", () => {
  it.each([
    ["bare methodCards property", "const value = { methodCards: [] };"],
    ["quoted methodCards property", "const value = { 'methodCards': [] };"],
    ["workflow shorthand", "const workflow = []; const value = { workflow };"],
    ["minified workflow property", "let a={workflow:[]};"],
    ["method-card ID", "const id='prefix:liuyao.method.timing.v1';"],
    ["Johnson path", "const path='vendor/liuyao/johnson-liuyao-divination/x';"],
    ["safety parser module", "const module='method-safety-parser';"],
    ["safety parser function", "const fn='parseSafetyInstruction';"],
    ["safety parser parsed instruction", "const type='ParsedSafetyInstruction';"],
    ["safety parser action kind", "const kind='MethodActionKind';"],
    ["safety parser outcome actors", "const actors='OUTCOME_ACTORS';"],
    ["safety parser claim arguments", "const argumentsList='CLAIM_ARGUMENTS';"],
  ])("rejects synthetic bundle content with %s", (_name, source) => {
    expect(runtimeContentViolations({ "index.js": source })).not.toEqual([]);
  });

  it.each([
    ["replacement policy module", "const module='method-safety-policy';"],
    ["typed policy validator", "const validator='assertTypedMethodSafetyPolicy';"],
    ["typed policy renderer", "const renderer='renderMethodSafetyPolicy';"],
    ["typed policy type", "const type='MethodSafetyPolicy';"],
    ["stable safety facade", "const facade='assertSafeMethodCard';"],
    ["method identity registry factory", "const factory='createMethodIdentityRegistry';"],
    ["method identity registry type", "const type='MethodIdentityRegistry';"],
    ["authored policy property", "const card={safetyPolicy:{}};"],
    ["rendered policy property", "const card={renderedSafetyPolicy:[]};"],
    ["methodology boundary template", "const text='Do not activate methodology outside `x`';"],
    ["protected-claim template", "const text='Do not present medical claims as any outcomes.';"],
    ["prohibited-practice template", "const text='Do not perform deterministic outcome from chart evidence.';"],
  ])("rejects synthetic bundle content with %s", (_name, source) => {
    expect(runtimeContentViolations({ "index.js": source })).not.toEqual([]);
  });

  it.each([
    ["typed policy implementation", "method-safety-policy"],
    ["stable safety facade", "method-safety"],
  ])("rejects a synthetic source graph importing the %s", (_name, moduleName) => {
    const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-synthetic-runtime-"));
    try {
      const policiesDirectory = join(rootDir, "src", "policies");
      mkdirSync(policiesDirectory, { recursive: true });
      writeFileSync(
        join(rootDir, "src", "index.ts"),
        `import { marker } from "./policies/${moduleName}.js";\nexport { marker };\n`,
        "utf8",
      );
      writeFileSync(
        join(policiesDirectory, `${moduleName}.ts`),
        "export const marker = 1;\n",
        "utf8",
      );

      expect(runtimeSourceGraphViolations(rootDir, "src/index.ts").forbiddenPaths).toContain(
        `src/policies/${moduleName}.ts`,
      );
    } finally {
      rmSync(rootDir, { force: true, recursive: true });
    }
  });

  it("rejects forbidden content in a recursively emitted split chunk", () => {
    expect(runtimeContentViolations({
      "index.js": "import('./chunks/methods.js');",
      "chunks/methods.js": "const workflow=[];export{workflow};",
    })).toEqual([
      expect.objectContaining({ filename: "chunks/methods.js", guard: "workflow token" }),
    ]);
  });

  it("keeps calculators and the Worker graph free of method packs and catalogs except the two reviewed runtime artifacts", () => {
    for (const entrypoint of [
      "src/calculators/liuyao-calculator.ts",
      "src/calculators/bazi-calculator.ts",
      "src/calculators/ziwei-calculator.ts",
      "src/index.ts",
    ]) {
      expectMethodologyFreeSourceGraph(entrypoint);
    }
  });

  it("keeps the tracked production source graph free of deleted parser symbols", () => {
    expect(deletedParserSymbolViolations(trackedProductionSourceFiles())).toEqual([]);
  });

  it("keeps the dry-run Worker bundle free of workflows and Johnson source paths while allowing reviewed manifest IDs", () => {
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
      expect(runtimeContentViolations(chunks).filter(({ guard }) => guard !== "method-card ID")).toEqual([]);
    } finally {
      rmSync(outputDirectory, { force: true, recursive: true });
    }
  }, 60_000);
});
