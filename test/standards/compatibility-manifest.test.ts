import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { SERVICE_VERSION } from "../../src/version.js";
import {
  assertCompatibleArtifactSet,
  assertFoundationPrivateBetaPolicy,
  assertFullInterpretationPolicy,
  assertReleasePolicy,
  compatibilityManifest,
} from "../../src/standards/generated/compatibility-manifest.js";
import { runtimeValidationManifest } from "../../src/standards/generated/runtime-validation-manifest.js";
import { omdsCatalogData } from "../../src/standards/generated/omds-catalog.js";
import {
  assertFoundationPrivateBetaPolicy as sourceAssertFoundationPrivateBetaPolicy,
  assertFullInterpretationPolicy as sourceAssertFullInterpretationPolicy,
  assertReleasePolicy as sourceAssertReleasePolicy,
  assertSchoolProfileCompatibility,
} from "../../scripts/generate-compatibility-manifest.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { force: true, recursive: true });
  }
});

function createCompatibilityFixture(): string {
  const rootDir = mkdtempSync(join(tmpdir(), "inner-lens-compatibility-"));
  temporaryDirectories.push(rootDir);
  for (const relativePath of ["compatibility", "standards", "skills", ".codex-plugin", "src", "conformance"]) {
    cpSync(join(process.cwd(), relativePath), join(rootDir, relativePath), { recursive: true });
  }
  cpSync(join(process.cwd(), "package.json"), join(rootDir, "package.json"));
  mkdirSync(join(rootDir, "scripts"), { recursive: true });
  cpSync(
    join(process.cwd(), "scripts", "generate-compatibility-manifest.ts"),
    join(rootDir, "scripts", "generate-compatibility-manifest.ts"),
  );
  symlinkSync(join(process.cwd(), "node_modules"), join(rootDir, "node_modules"), "dir");
  return rootDir;
}

function mutateFixture(rootDir: string, relativePath: string, from: string, to: string): void {
  const filename = join(rootDir, relativePath);
  const original = readFileSync(filename, "utf8");
  expect(original).toContain(from);
  writeFileSync(filename, original.replace(from, to), "utf8");
}

function checkCompatibilityFixture(rootDir: string) {
  return spawnSync(
    process.execPath,
    [join(process.cwd(), "node_modules", "tsx", "dist", "cli.mjs"), "scripts/generate-compatibility-manifest.ts", "--check"],
    { cwd: rootDir, encoding: "utf8" },
  );
}

type MutableManifest = {
  releasePolicy: {
    channel: "foundation-private-beta" | "full-interpretation";
    interpretationAvailability: "limitations-only" | "domain-rich";
    requiredSystems: readonly ["liuyao", "bazi", "ziwei"];
    requireAllMethodsUnavailable: boolean;
    activeTemporalSchemas: readonly string[];
  };
  methods: Record<string, { state: "active" | "unavailable"; impact: string; version?: number | string }>;
  temporalSchemas: Record<string, { state: "active" | "unavailable"; impact: string; version?: number | string }>;
};

function cloneManifest(): MutableManifest {
  return structuredClone(compatibilityManifest) as unknown as MutableManifest;
}

/** A beta-shaped fixture (independent of the live, now full-interpretation, manifest). */
function foundationPrivateBetaFixture(): MutableManifest {
  const manifest = cloneManifest();
  manifest.releasePolicy = {
    channel: "foundation-private-beta",
    interpretationAvailability: "limitations-only",
    requiredSystems: ["liuyao", "bazi", "ziwei"],
    requireAllMethodsUnavailable: true,
    activeTemporalSchemas: [],
  };
  // The beta channel never opens a temporal schema, even though the live manifest does.
  manifest.temporalSchemas["ziwei.temporal"] = { state: "unavailable", impact: "ziwei" };
  for (const methodId of Object.keys(manifest.methods)) {
    manifest.methods[methodId] = { ...manifest.methods[methodId]!, state: "unavailable" };
  }
  return manifest;
}

function manifestWithActiveMethod() {
  const manifest = foundationPrivateBetaFixture();
  manifest.methods["bazi.method.climate-adjustment.v1"] = {
    ...manifest.methods["bazi.method.climate-adjustment.v1"]!,
    state: "active",
  };
  return manifest;
}

/**
 * Task 1 review fix round 1, finding 5: `assertFullInterpretationPolicy`/`assertReleasePolicy`
 * exist in two independently-maintained copies -- the script source
 * (`scripts/generate-compatibility-manifest.ts`) and its own re-emitted string literal baked into
 * the generated runtime file (`renderCompatibilityManifestModule`) -- and those two copies had
 * already drifted once (`isDeepStrictEqual` in the source vs `JSON.stringify` in the re-emitted
 * copy, for comparing `requiredSystems`). This asserts the two copies behave *identically* --
 * same throw/no-throw outcome and the same error message -- across a representative set of valid and invalid manifests, so
 * any future edit to one copy without the other is caught here rather than discovered as a
 * runtime/generation-time behavior split.
 */
function thrownMessage(fn: (manifest: unknown) => void, manifest: unknown): string | null {
  try {
    fn(manifest);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

function assertIdenticalBehavior(
  label: string,
  sourceFn: (manifest: unknown) => void,
  runtimeFn: (manifest: unknown) => void,
  manifest: unknown,
): void {
  const sourceMessage = thrownMessage(sourceFn, manifest);
  const runtimeMessage = thrownMessage(runtimeFn, manifest);
  // Same throw/no-throw outcome AND the same message when both throw (null means "did not throw").
  expect(runtimeMessage, `${label}: source threw ${JSON.stringify(sourceMessage)}, runtime threw ${JSON.stringify(runtimeMessage)}`).toBe(sourceMessage);
}

describe("compatibility manifest", () => {
  it("keeps the generator source and re-emitted runtime policy functions behaviorally identical", () => {
    const manifests: Array<[string, unknown]> = [
      ["live full-interpretation manifest", compatibilityManifest],
      ["beta-shaped fixture", foundationPrivateBetaFixture()],
      ["beta fixture with one active method", manifestWithActiveMethod()],
      ["full-interpretation missing an active Bazi method", (() => {
        const m = cloneManifest();
        for (const id of Object.keys(m.methods)) {
          if (id.startsWith("bazi.method.")) m.methods[id] = { ...m.methods[id]!, state: "unavailable" };
        }
        return m;
      })()],
      ["full-interpretation with an active temporal schema", (() => {
        const m = cloneManifest();
        m.temporalSchemas["liuyao.temporal"] = { ...m.temporalSchemas["liuyao.temporal"]!, state: "active" };
        return m;
      })()],
      ["full-interpretation missing the annual-cycle card", (() => {
        const m = cloneManifest();
        m.methods["ziwei.method.annual-cycle.v1"] = { state: "unavailable", impact: "ziwei" };
        return m;
      })()],
      ["full-interpretation missing the long-cycle card", (() => {
        const m = cloneManifest();
        m.methods["ziwei.method.long-cycle.v1"] = { state: "unavailable", impact: "ziwei" };
        return m;
      })()],
      ["full-interpretation with the annual-cycle method entry absent", (() => {
        const m = cloneManifest();
        delete (m.methods as Record<string, unknown>)["ziwei.method.annual-cycle.v1"];
        return m;
      })()],
      ["full-interpretation with the long-cycle method entry absent", (() => {
        const m = cloneManifest();
        delete (m.methods as Record<string, unknown>)["ziwei.method.long-cycle.v1"];
        return m;
      })()],
      ["full-interpretation not domain-rich", (() => {
        const m = cloneManifest();
        m.releasePolicy = { ...m.releasePolicy, interpretationAvailability: "limitations-only" };
        return m;
      })()],
      ["full-interpretation with reordered requiredSystems", (() => {
        const m = cloneManifest();
        (m.releasePolicy as { requiredSystems: unknown }).requiredSystems = ["bazi", "liuyao", "ziwei"];
        return m;
      })()],
      ["full-interpretation with a duplicated requiredSystems entry", (() => {
        const m = cloneManifest();
        (m.releasePolicy as { requiredSystems: unknown }).requiredSystems = ["liuyao", "liuyao", "bazi"];
        return m;
      })()],
      ["unknown release channel", (() => {
        const m = cloneManifest();
        (m.releasePolicy as { channel: string }).channel = "some-other-channel";
        return m;
      })()],
    ];

    for (const [label, manifest] of manifests) {
      assertIdenticalBehavior(
        `assertFullInterpretationPolicy(${label})`,
        sourceAssertFullInterpretationPolicy as (m: unknown) => void,
        assertFullInterpretationPolicy as (m: unknown) => void,
        manifest,
      );
      assertIdenticalBehavior(
        `assertFoundationPrivateBetaPolicy(${label})`,
        sourceAssertFoundationPrivateBetaPolicy as (m: unknown) => void,
        assertFoundationPrivateBetaPolicy as (m: unknown) => void,
        manifest,
      );
      assertIdenticalBehavior(
        `assertReleasePolicy(${label})`,
        sourceAssertReleasePolicy as (m: unknown) => void,
        assertReleasePolicy as (m: unknown) => void,
        manifest,
      );
    }
  });

  it("pins the domain-rich full-interpretation release", () => {
    expect(compatibilityManifest.releasePolicy).toEqual({
      channel: "full-interpretation",
      interpretationAvailability: "domain-rich",
      requiredSystems: ["liuyao", "bazi", "ziwei"],
      requireAllMethodsUnavailable: false,
      activeTemporalSchemas: ["ziwei.temporal"],
    });
  });

  it("rejects any active method in the foundation channel", () => {
    expect(() => assertFoundationPrivateBetaPolicy(manifestWithActiveMethod()))
      .toThrow(/foundation-private-beta.*method.*unavailable/i);
  });

  it("rejects a full-interpretation manifest that is not domain-rich", () => {
    const manifest = cloneManifest();
    manifest.releasePolicy = { ...manifest.releasePolicy, interpretationAvailability: "limitations-only" };
    expect(() => assertFullInterpretationPolicy(manifest))
      .toThrow(/full-interpretation.*domain-rich/i);
  });

  it("rejects a full-interpretation manifest missing an active method for a required system", () => {
    const manifest = cloneManifest();
    for (const methodId of Object.keys(manifest.methods)) {
      if (methodId.startsWith("liuyao.method.")) {
        manifest.methods[methodId] = { ...manifest.methods[methodId]!, state: "unavailable" };
      }
    }
    expect(() => assertFullInterpretationPolicy(manifest))
      .toThrow(/full-interpretation.*active method for liuyao/i);
  });

  it("rejects a full-interpretation manifest with an active temporal schema", () => {
    const manifest = cloneManifest();
    manifest.temporalSchemas["bazi.temporal"] = { ...manifest.temporalSchemas["bazi.temporal"]!, state: "active" };
    expect(() => assertFullInterpretationPolicy(manifest))
      .toThrow(/temporal schema/i);
  });

  it("allows only the allow-listed ziwei.temporal schema to be active (P3-lite)", () => {
    expect(compatibilityManifest.temporalSchemas["ziwei.temporal"].state).toBe("active");
    expect(compatibilityManifest.temporalSchemas["bazi.temporal"].state).toBe("unavailable");
    expect(compatibilityManifest.temporalSchemas["liuyao.temporal"].state).toBe("unavailable");

    for (const system of ["bazi", "liuyao"] as const) {
      const id = `${system}.temporal`;
      const manifest = cloneManifest();
      manifest.temporalSchemas[id] = { ...manifest.temporalSchemas[id]!, state: "active" };
      manifest.releasePolicy = { ...manifest.releasePolicy, activeTemporalSchemas: ["ziwei.temporal", id] };
      expect(() => assertFullInterpretationPolicy(manifest), id).toThrow(/does not allow temporal schema/i);
    }
  });

  it("rejects an activeTemporalSchemas declaration that disagrees with the manifest", () => {
    const declaredButUnavailable = cloneManifest();
    declaredButUnavailable.temporalSchemas["ziwei.temporal"] = { state: "unavailable", impact: "ziwei" };
    expect(() => assertFullInterpretationPolicy(declaredButUnavailable))
      .toThrow(/activeTemporalSchemas must equal/i);

    const activeButUndeclared = cloneManifest();
    activeButUndeclared.releasePolicy = { ...activeButUndeclared.releasePolicy, activeTemporalSchemas: [] };
    expect(() => assertFullInterpretationPolicy(activeButUndeclared))
      .toThrow(/activeTemporalSchemas must equal/i);
  });

  it("rejects an active ziwei.temporal without its active long-cycle method", () => {
    const manifest = cloneManifest();
    manifest.methods["ziwei.method.long-cycle.v1"] = { state: "unavailable", impact: "ziwei" };
    expect(() => assertFullInterpretationPolicy(manifest))
      .toThrow(/ziwei\.method\.long-cycle\.v1 to be active/i);
  });

  it("rejects an active ziwei.temporal without its active annual-cycle method", () => {
    const manifest = cloneManifest();
    manifest.methods["ziwei.method.annual-cycle.v1"] = { state: "unavailable", impact: "ziwei" };
    expect(() => assertFullInterpretationPolicy(manifest))
      .toThrow(/ziwei\.method\.annual-cycle\.v1 to be active/i);
  });

  it("dispatches by channel and rejects an unknown channel", () => {
    expect(() => assertReleasePolicy(compatibilityManifest)).not.toThrow();
    expect(() => assertReleasePolicy(foundationPrivateBetaFixture())).not.toThrow();

    const manifest = cloneManifest();
    (manifest.releasePolicy as { channel: string }).channel = "some-other-channel";
    expect(() => assertReleasePolicy(manifest)).toThrow(/unknown release channel/i);
  });

  it("detects compatibility, report-schema, and runtime school-profile drift", () => {
    const reportSchema = JSON.parse(readFileSync(
      join(process.cwd(), "standards/schemas/interpretation-report-v2.schema.json"),
      "utf8",
    ));
    expect(() => assertSchoolProfileCompatibility(
      compatibilityManifest,
      omdsCatalogData,
      runtimeValidationManifest,
      reportSchema,
    )).not.toThrow();

    const schemaDrift = structuredClone(reportSchema);
    schemaDrift.$defs.readingContract.properties.schoolProfileId.enum.pop();
    expect(() => assertSchoolProfileCompatibility(
      compatibilityManifest,
      omdsCatalogData,
      runtimeValidationManifest,
      schemaDrift,
    )).toThrow(/report schema school profiles/i);

    const runtimeDrift = structuredClone(runtimeValidationManifest);
    runtimeDrift.methods[0].schoolProfileId = "ziwei.school.zhongzhou.v1";
    expect(() => assertSchoolProfileCompatibility(
      compatibilityManifest,
      omdsCatalogData,
      runtimeDrift,
      reportSchema,
    )).toThrow(/runtime school profile/i);
  });

  it("rejects an unpinned Ziwei method version", () => {
    expect(() => assertCompatibleArtifactSet({
      ...compatibilityManifest,
      methods: { ...compatibilityManifest.methods, "ziwei.method.domain-analysis.v1": 99 },
    })).toThrow(/compatibility mismatch/);
  });

  it("pins all four packaged Skills", () => {
    expect(Object.keys(compatibilityManifest.skills).sort()).toEqual([
      "interpret-bazi", "interpret-liuyao", "interpret-ziwei", "synthesize-metaphysics",
    ]);
  });

  it("pins the generated manifest to the current Worker release", () => {
    expect(compatibilityManifest.worker.version).toBe(SERVICE_VERSION);
  });

  it("pins chart and report widgets independently as active renderers", () => {
    expect(compatibilityManifest.chartWidget).toMatchObject({ state: "active", impact: "widget" });
    expect(compatibilityManifest.reportWidget).toEqual({ state: "active", version: 1, impact: "widget" });
    expect(compatibilityManifest.schemaVersion).toBe("omds.compatibility-manifest.v4");
    expect(compatibilityManifest.version).toBe(4);
  });

  it("pins the exact prepared-context schema and both interpretation tool boundaries", () => {
    expect(Object.keys(compatibilityManifest.contractDigests).sort()).toEqual([
      "interpretation-context-schema",
      "prepare-interpretation-input",
      "prepare-interpretation-output",
      "validate-interpretation-input",
      "validate-interpretation-output",
    ]);
    for (const record of Object.values(compatibilityManifest.contractDigests)) {
      expect(record).toMatchObject({ state: "active", impact: "shared" });
      expect(record.version).toMatch(/^sha256:[a-f0-9]{64}$/u);
    }
  });

  it("cannot deactivate or attach unmodelled metadata to the report widget", () => {
    const reportWidget = compatibilityManifest.reportWidget;
    expect(() => {
      (reportWidget as { state: "unavailable" | "active" }).state = "active";
    }).toThrow(TypeError);

    const promotedClone = structuredClone(compatibilityManifest) as {
      reportWidget: Record<string, unknown>;
    };
    promotedClone.reportWidget = {
      ...promotedClone.reportWidget,
      state: "unavailable",
      path: "src/presentation/report-app.ts",
      oracleDigest: "sha256:not-created",
    };
    expect(() => assertCompatibleArtifactSet(promotedClone)).toThrow(/compatibility mismatch/);
  });

  it("rejects stale report widget source metadata", () => {
    const rootDir = createCompatibilityFixture();
    mutateFixture(
      rootDir,
      "compatibility/inner-lens-compatibility.yaml",
      "reportWidget:\n  state: active\n  version: 1\n  impact: widget",
      "reportWidget:\n  state: active\n  version: 9\n  impact: widget",
    );

    const result = checkCompatibilityFixture(rootDir);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(/compatibility mismatch/i);
  });

  it("does not let an unavailable artifact be presented as active", () => {
    const baziTemporal = compatibilityManifest.temporalSchemas["bazi.temporal"];
    expect(baziTemporal).toMatchObject({ state: "unavailable" });
    expect(() => assertCompatibleArtifactSet({
      ...compatibilityManifest,
      temporalSchemas: {
        ...compatibilityManifest.temporalSchemas,
        "bazi.temporal": { ...baziTemporal, state: "active" },
      },
    })).toThrow(/compatibility mismatch/);
  });

  it("cannot mutate the exported baseline or promote a mutated clone", () => {
    expect(() => {
      (compatibilityManifest.methods["ziwei.method.domain-analysis.v1"] as { version: number }).version = 99;
    }).toThrow(TypeError);

    const promotedClone = structuredClone(compatibilityManifest) as {
      methods: Record<string, { version?: number | string }>;
    };
    promotedClone.methods["ziwei.method.domain-analysis.v1"]!.version = 99;
    expect(() => assertCompatibleArtifactSet(promotedClone)).toThrow(/compatibility mismatch/);
  });

  it.each([
    ["src/calculators/bazi/types.ts", "export const BAZI_CALCULATION_SCHEMA_VERSION = \"omds.bazi-profile.v1\";", "export const BAZI_CALCULATION_SCHEMA_VERSION = \"omds.bazi-profile.v9\";"],
    ["src/calculators/liuyao/types.ts", "export const LIUYAO_CALCULATION_SCHEMA_VERSION = \"omds.liuyao-reading.v1\";", "export const LIUYAO_CALCULATION_SCHEMA_VERSION = \"omds.liuyao-reading.v9\";"],
    ["src/calculators/ziwei/types.ts", "export const ZIWEI_CALCULATION_SCHEMA_VERSION = \"omds.ziwei-profile.v1\";", "export const ZIWEI_CALCULATION_SCHEMA_VERSION = \"omds.ziwei-profile.v9\";"],
    ["standards/schemas/interpretation-report-v2.schema.json", "\"const\": \"inner-lens.interpretation-report.v2\"", "\"const\": \"inner-lens.interpretation-report.v9\""],
    ["src/standards/generated/runtime-validation-manifest.ts", "export const RUNTIME_VALIDATION_MANIFEST_VERSION = 2;", "export const RUNTIME_VALIDATION_MANIFEST_VERSION = 9;"],
    ["standards/schemas/temporal-envelope.schema.json", "\"const\": \"omds.temporal-envelope.v1\"", "\"const\": \"omds.temporal-envelope.v9\""],
    ["src/presentation/chart-app.ts", "export const CHART_WIDGET_RENDERER_VERSION = 1;", "export const CHART_WIDGET_RENDERER_VERSION = 9;"],
    ["src/presentation/report-app.ts", "export const REPORT_WIDGET_RENDERER_VERSION = 1;", "export const REPORT_WIDGET_RENDERER_VERSION = 9;"],
  ])("rejects a stale compatibility pin when %s drifts", (relativePath, from, to) => {
    const rootDir = createCompatibilityFixture();
    mutateFixture(rootDir, relativePath, from, to);

    const result = checkCompatibilityFixture(rootDir);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(/compatibility mismatch/i);
  });

  it("rejects report schema drift even when the v2 identifier is unchanged", () => {
    const rootDir = createCompatibilityFixture();
    mutateFixture(
      rootDir,
      "standards/schemas/interpretation-report-v2.schema.json",
      '"calculationDigest": {\n      "type": "string",\n      "minLength": 1',
      '"calculationDigest": {\n      "type": "string",\n      "minLength": 2',
    );

    const result = checkCompatibilityFixture(rootDir);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(/compatibility manifest is stale/i);
  });

  it.each([
    [
      "standards/schemas/interpretation-context.schema.json",
      '"preparedContextDigest": { "$ref": "#/$defs/nonEmptyString" }',
      '"preparedContextDigest": { "type": "string", "minLength": 2 }',
    ],
    [
      "src/tools/prepare-interpretation.ts",
      'temporalResult: z.record(z.unknown()).optional(),',
      'temporalResult: z.record(z.unknown()).nullable().optional(),',
    ],
    [
      "src/tools/validate-interpretation-report.ts",
      'preparedContextDigest: z.string().min(1),',
      'preparedContextDigest: z.string().min(2),',
    ],
  ])("rejects stale prepared-runtime contract digest when %s drifts", (relativePath, from, to) => {
    const rootDir = createCompatibilityFixture();
    mutateFixture(rootDir, relativePath, from, to);

    const result = checkCompatibilityFixture(rootDir);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(/compatibility/i);
  });

  it("rejects a missing chart widget renderer version", () => {
    const rootDir = createCompatibilityFixture();
    mutateFixture(
      rootDir,
      "src/presentation/chart-app.ts",
      "export const CHART_WIDGET_RENDERER_VERSION = 1;",
      "// chart widget renderer version intentionally missing",
    );

    const result = checkCompatibilityFixture(rootDir);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(/compatibility mismatch/i);
  });

  it("rejects a missing report widget renderer version", () => {
    const rootDir = createCompatibilityFixture();
    mutateFixture(
      rootDir,
      "src/presentation/report-app.ts",
      "export const REPORT_WIDGET_RENDERER_VERSION = 1;",
      "// report widget renderer version intentionally missing",
    );

    const result = checkCompatibilityFixture(rootDir);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(/compatibility mismatch/i);
  });
});
