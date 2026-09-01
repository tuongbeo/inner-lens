import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { parse } from "yaml";

import {
  BOPO_SOURCE_ID,
  ORACLE_DEPENDENCY_PINS,
  ORACLE_PROVENANCE,
  YAOMANCY_SOURCE_ID,
  buildExpectedCases,
  normalizeBopo,
  normalizeYaomancy,
  stableJson,
  type OracleFixtureEntry,
  type OracleSourceId,
} from "./sync-liuyao-oracles.js";

interface RegisteredSource {
  sourceId: string;
  repository: string;
  revision: string;
}

interface CommandResult {
  stdout: string;
  stderr: string;
}

function run(command: string, args: readonly string[], options: {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  quiet?: boolean;
} = {}): CommandResult {
  const result = spawnSync(command, [...args], {
    cwd: options.cwd,
    env: options.env,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: options.quiet ? ["ignore", "pipe", "pipe"] : ["ignore", "pipe", "inherit"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "no command output").trim();
    throw new Error(`${command} ${args.join(" ")} failed (${result.status}): ${detail}`);
  }
  return { stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function registeredSources(rootDir: string): Map<string, RegisteredSource> {
  const document = parse(readFileSync(join(rootDir, "standards/sources/source-register.yaml"), "utf8")) as {
    sources?: unknown;
  };
  if (!Array.isArray(document.sources)) throw new Error("Source register must contain a sources array");
  const sources = new Map<string, RegisteredSource>();
  for (const value of document.sources) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) continue;
    const record = value as Record<string, unknown>;
    if (typeof record.sourceId === "string"
      && typeof record.repository === "string"
      && typeof record.revision === "string") {
      sources.set(record.sourceId, {
        sourceId: record.sourceId,
        repository: record.repository,
        revision: record.revision,
      });
    }
  }
  return sources;
}

function requireRegisteredSource(
  sources: Map<string, RegisteredSource>,
  sourceId: OracleSourceId,
): RegisteredSource {
  const source = sources.get(sourceId);
  if (!source) throw new Error(`Missing registered source ${sourceId}`);
  const expected = ORACLE_PROVENANCE[sourceId];
  if (source.revision !== expected.revision) {
    throw new Error(`${sourceId} registered revision changed: ${source.revision}`);
  }
  return source;
}

function cloneDetached(source: RegisteredSource, destination: string): void {
  run("git", ["clone", "--quiet", "--no-checkout", "--filter=blob:none", source.repository, destination]);
  run("git", ["-C", destination, "checkout", "--quiet", "--detach", source.revision]);
  const head = run("git", ["-C", destination, "rev-parse", "HEAD"], { quiet: true }).stdout.trim();
  if (head !== source.revision) {
    throw new Error(`${source.sourceId} detached HEAD mismatch: ${head}`);
  }
  const status = run("git", ["-C", destination, "status", "--porcelain"], { quiet: true }).stdout;
  if (status !== "") throw new Error(`${source.sourceId} checkout is not clean`);
  const commitTime = run("git", ["-C", destination, "show", "-s", "--format=%cI", "HEAD"], {
    quiet: true,
  }).stdout.trim();
  const normalizedCommitTime = new Date(commitTime).toISOString();
  const expectedTime = ORACLE_PROVENANCE[source.sourceId as OracleSourceId]?.generatedAt;
  if (normalizedCommitTime !== expectedTime) {
    throw new Error(`${source.sourceId} commit time mismatch: ${normalizedCommitTime}`);
  }
}

function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function stableDigest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(JSON.parse(stableJson(value)))).digest("hex");
}

function fixtureDocument(sourceId: OracleSourceId, entries: OracleFixtureEntry[], casesHash: string) {
  const provenance = ORACLE_PROVENANCE[sourceId];
  const commonExclusions = [
    "kingWenNumber/lowerTrigramId/upperTrigramId: upstream chart surfaces do not publish these canonical fields",
    "line.value/changing and cast metadata: deterministic case inputs, not independent oracle facts",
    "system/schemaVersion/schoolProfileId/lineOrder/context/display/provenance: Inner Lens transport and presentation fields, not upstream chart facts",
  ];
  const sourceSpecific = sourceId === YAOMANCY_SOURCE_ID
    ? {
        entrypoints: ["compute_four_pillars", "cast_chart", "build_reading", "find_fushen"],
        limitation: "Strength markers use the pinned force_entry and structured build_reading flags; exact solar-term values remain source-specific. Hidden lines and complete changed-chart palace structure are included from the pinned chart surface.",
        exclusions: commonExclusions,
      }
    : {
        entrypoints: ["Najia.compile"],
        limitation: "Bopo does not publish per-line strength markers; hidden lines and changed palace are included from data['hide'] and data['bian'], while changed-line relations retain its primary-palace compiler behavior.",
        exclusions: [
          "changed.palaceElementId/generationId/worldLine/responseLine: data['bian'] does not publish them",
          "line.stateIds: Bopo does not publish per-line strength markers",
          ...commonExclusions,
        ],
      };
  return {
    schemaVersion: "inner-lens.liuyao-oracle-fixture.v1",
    sourceId,
    revision: provenance.revision,
    generatedAt: provenance.generatedAt,
    casesHash,
    fixtureHash: stableDigest(entries),
    extractor: {
      mode: "detached-pinned-upstream-python",
      python: "3.11",
      dependencyPins: [...ORACLE_DEPENDENCY_PINS],
      ...sourceSpecific,
    },
    entries,
  };
}

function parseExtractorOutput(filename: string): { yaomancy: unknown[]; bopo: unknown[] } {
  const value = JSON.parse(readFileSync(filename, "utf8")) as unknown;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Extractor output must be an object");
  }
  const record = value as Record<string, unknown>;
  if (Reflect.ownKeys(record).length !== 2 || !Array.isArray(record.yaomancy) || !Array.isArray(record.bopo)) {
    throw new Error("Extractor output must contain only yaomancy and bopo arrays");
  }
  return { yaomancy: record.yaomancy, bopo: record.bopo };
}

export function writeOracleFixtures(rootDir: string): void {
  const resolvedRoot = resolve(rootDir);
  const packageFiles = ["package.json", "package-lock.json"] as const;
  const packageHashes = new Map(
    packageFiles.map((filename) => [filename, digest(readFileSync(join(resolvedRoot, filename), "utf8"))]),
  );
  const workDir = mkdtempSync(join(tmpdir(), "inner-lens-liuyao-oracles-"));

  try {
    const sources = registeredSources(resolvedRoot);
    const yaomancySource = requireRegisteredSource(sources, YAOMANCY_SOURCE_ID);
    const bopoSource = requireRegisteredSource(sources, BOPO_SOURCE_ID);
    const yaomancyDir = join(workDir, "yaomancy");
    const bopoDir = join(workDir, "bopo");
    cloneDetached(yaomancySource, yaomancyDir);
    cloneDetached(bopoSource, bopoDir);

    const pythonCommand = process.env.LIUYAO_ORACLE_PYTHON ?? "python3.11";
    const venvDir = join(workDir, "venv");
    run(pythonCommand, ["-m", "venv", venvDir]);
    const python = join(venvDir, "bin", "python");
    run(python, ["-m", "pip", "install", "--disable-pip-version-check", "--quiet", ...ORACLE_DEPENDENCY_PINS]);
    const version = run(python, ["-c", "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"], {
      quiet: true,
    }).stdout.trim();
    if (version !== "3.11") throw new Error(`Oracle extraction requires Python 3.11, received ${version}`);

    const cases = buildExpectedCases();
    const casesFile = join(workDir, "cases.json");
    const rawFile = join(workDir, "raw.json");
    writeFileSync(casesFile, stableJson(cases), "utf8");
    run(python, [
      join(resolvedRoot, "scripts/liuyao-oracle-extractor.py"),
      "--yaomancy",
      yaomancyDir,
      "--bopo",
      bopoDir,
      "--cases",
      casesFile,
      "--output",
      rawFile,
    ]);

    const raw = parseExtractorOutput(rawFile);
    if (raw.yaomancy.length !== cases.length || raw.bopo.length !== cases.length) {
      throw new Error("Extractor did not return exactly one record per oracle and case");
    }
    const yaomancyEntries = cases.map((testCase, index) => normalizeYaomancy(raw.yaomancy[index], testCase));
    const bopoEntries = cases.map((testCase, index) => normalizeBopo(raw.bopo[index], testCase));
    const casesHash = digest(cases);

    const conformanceDir = join(resolvedRoot, "conformance/liuyao");
    const oraclesDir = join(conformanceDir, "oracles");
    mkdirSync(oraclesDir, { recursive: true });
    writeFileSync(join(conformanceDir, "cases.json"), stableJson(cases), "utf8");
    writeFileSync(
      join(oraclesDir, "yaomancy-53291663.json"),
      stableJson(fixtureDocument(YAOMANCY_SOURCE_ID, yaomancyEntries, casesHash)),
      "utf8",
    );
    writeFileSync(
      join(oraclesDir, "bopo-9cf11916.json"),
      stableJson(fixtureDocument(BOPO_SOURCE_ID, bopoEntries, casesHash)),
      "utf8",
    );
    const disputesFile = join(conformanceDir, "disputes.json");
    if (!existsSync(disputesFile)) writeFileSync(disputesFile, "[]\n", "utf8");

    for (const filename of packageFiles) {
      const current = digest(readFileSync(join(resolvedRoot, filename), "utf8"));
      if (current !== packageHashes.get(filename)) {
        throw new Error(`${filename} changed during oracle extraction`);
      }
    }
  } finally {
    if (dirname(workDir) !== tmpdir() || !workDir.startsWith(`${tmpdir()}/inner-lens-liuyao-oracles-`)) {
      throw new Error(`Refusing to clean unexpected oracle temp directory: ${workDir}`);
    }
    rmSync(workDir, { recursive: true, force: true });
  }
}
