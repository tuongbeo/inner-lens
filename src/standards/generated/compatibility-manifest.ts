export type ImpactOwner = "shared" | "liuyao" | "bazi" | "ziwei" | "synthesis" | "widget";
export type ArtifactVersion = number | string;

export type ActiveArtifactRecord<
  Version extends ArtifactVersion = ArtifactVersion,
  Impact extends ImpactOwner = ImpactOwner,
> = Readonly<{ state: "active"; version: Version; impact: Impact; }>;
export type UnavailableArtifactRecord<Impact extends ImpactOwner = ImpactOwner> = Readonly<{
  state: "unavailable";
  impact: Impact;
}>;
export type CompatibilityArtifactRecord = ActiveArtifactRecord | UnavailableArtifactRecord;

export interface ReleasePolicyV1 {
  channel: "foundation-private-beta" | "full-interpretation";
  interpretationAvailability: "limitations-only" | "domain-rich";
  requiredSystems: readonly ["liuyao", "bazi", "ziwei"];
  requireAllMethodsUnavailable: boolean;
  activeTemporalSchemas: readonly string[];
}
export const REPORT_SCHEMA_SHA256 = "sha256:93be05eaed358aa0060896c96c22f8172508bfc41992cbaa36fa3a4ea413bac6";
export const ACTIVE_SCHOOL_PROFILE_IDS = ["liuyao.school.jingfang-zengshan.v1","bazi.school.ziping-structure.v1","bazi.school.strength-balancing.v1","bazi.school.climate-adjustment.v1","ziwei.school.zhongzhou.v1"] as const;

export interface CompatibilityManifestV4 {
  readonly schemaVersion: "omds.compatibility-manifest.v4";
  readonly version: 4;
  readonly releasePolicy: ReleasePolicyV1;
  readonly worker: ActiveArtifactRecord<string, "shared">;
  readonly plugin: ActiveArtifactRecord<string, "shared">;
  readonly report: ActiveArtifactRecord<string, "shared">;
  readonly runtimeManifest: ActiveArtifactRecord<number, "shared">;
  readonly chartWidget: ActiveArtifactRecord<number, "widget">;
  readonly reportWidget: ActiveArtifactRecord<number, "widget">;
  readonly contractDigests: Readonly<Record<string, ActiveArtifactRecord<string, "shared">>>;
  readonly calculators: Readonly<Record<"bazi" | "liuyao" | "ziwei", ActiveArtifactRecord<string>>>;
  readonly schemas: Readonly<{
    readonly "temporal-envelope": ActiveArtifactRecord<string, "shared">;
    readonly "bazi-temporal-profile": ActiveArtifactRecord<string, "bazi">;
    readonly "ziwei-temporal-profile": ActiveArtifactRecord<string, "ziwei">;
  }>;
  readonly temporalSchemas: Readonly<{
    readonly "bazi.temporal": UnavailableArtifactRecord<"bazi">;
    readonly "liuyao.temporal": UnavailableArtifactRecord<"liuyao">;
    readonly "ziwei.temporal": ActiveArtifactRecord<string, "ziwei">;
  }>;
  readonly schools: Readonly<Record<string, ActiveArtifactRecord<number>>>;
  readonly methods: Readonly<Record<string, UnavailableArtifactRecord | ActiveArtifactRecord<number>>>;
  readonly skills: Readonly<Record<string, ActiveArtifactRecord<string>>>;
}

function deepFreeze<T>(value: T): Readonly<T> {
  if (typeof value !== "object" || value === null) return value as Readonly<T>;
  for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  return Object.freeze(value);
}

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`).join(",")}}`;
}

const canonicalCompatibilityManifest = deepFreeze({
  "calculators": {
    "bazi": {
      "impact": "bazi",
      "state": "active",
      "version": "omds.bazi-profile.v1"
    },
    "liuyao": {
      "impact": "liuyao",
      "state": "active",
      "version": "omds.liuyao-reading.v1"
    },
    "ziwei": {
      "impact": "ziwei",
      "state": "active",
      "version": "omds.ziwei-profile.v1"
    }
  },
  "chartWidget": {
    "impact": "widget",
    "state": "active",
    "version": 1
  },
  "contractDigests": {
    "interpretation-context-schema": {
      "impact": "shared",
      "state": "active",
      "version": "sha256:6e261b5d04e9609632b873c413b5bf00c3a90356e9aacadc49e625fe50a1a77c"
    },
    "prepare-interpretation-input": {
      "impact": "shared",
      "state": "active",
      "version": "sha256:5b5971db6cb07d96579c072c638bafd1b03c5173bb093e53f069d92548ea91b4"
    },
    "prepare-interpretation-output": {
      "impact": "shared",
      "state": "active",
      "version": "sha256:b2e2962db18dae7020679f03ddd89d843fa42f3864a8eed2a04bff26e274aa65"
    },
    "validate-interpretation-input": {
      "impact": "shared",
      "state": "active",
      "version": "sha256:5e9f0255eb4a6672358382aa0759abbb4cbb4c2454220b7d7b5776bcf1f678e5"
    },
    "validate-interpretation-output": {
      "impact": "shared",
      "state": "active",
      "version": "sha256:611c4ba47c4933f0ad3cf24e99a9393118edd1ffb3a605182e54a641c2a51665"
    }
  },
  "methods": {
    "bazi.method.career-attribution.v1": {
      "impact": "bazi",
      "state": "active",
      "version": 1
    },
    "bazi.method.climate-adjustment.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.domain-analysis.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.family-structure.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.relations.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.relationship-attribution.v1": {
      "impact": "bazi",
      "state": "active",
      "version": 1
    },
    "bazi.method.seasonal-strength.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.strength-balancing.v1": {
      "impact": "bazi",
      "state": "active",
      "version": 1
    },
    "bazi.method.timing.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.verify-chart.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.ziping-structure.v1": {
      "impact": "bazi",
      "state": "active",
      "version": 1
    },
    "liuyao.method.combinations.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "liuyao.method.month-day-strength.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "liuyao.method.moving-line-effects.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "liuyao.method.question-contract.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "liuyao.method.timing.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "liuyao.method.tomb-storage.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "liuyao.method.use-spirit-selection.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "ziwei.method.annual-cycle.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.career-attribution.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.domain-analysis.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.family-property-domain.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.four-transformations.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.global-star-system.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.inner-life-structure.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.life-body-axis.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.long-cycle.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.palace-network.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.relationship-attribution.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    },
    "ziwei.method.timing.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.verify-chart.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    }
  },
  "plugin": {
    "impact": "shared",
    "state": "active",
    "version": "1.5.0"
  },
  "releasePolicy": {
    "activeTemporalSchemas": [
      "ziwei.temporal"
    ],
    "channel": "full-interpretation",
    "interpretationAvailability": "domain-rich",
    "requireAllMethodsUnavailable": false,
    "requiredSystems": [
      "liuyao",
      "bazi",
      "ziwei"
    ]
  },
  "report": {
    "impact": "shared",
    "state": "active",
    "version": "inner-lens.interpretation-report.v2"
  },
  "reportWidget": {
    "impact": "widget",
    "state": "active",
    "version": 1
  },
  "runtimeManifest": {
    "impact": "shared",
    "state": "active",
    "version": 2
  },
  "schemas": {
    "bazi-temporal-profile": {
      "impact": "bazi",
      "state": "active",
      "version": "omds.bazi-temporal-profile.v1"
    },
    "temporal-envelope": {
      "impact": "shared",
      "state": "active",
      "version": "omds.temporal-envelope.v1"
    },
    "ziwei-temporal-profile": {
      "impact": "ziwei",
      "state": "active",
      "version": "omds.ziwei-temporal-profile.v1"
    }
  },
  "schemaVersion": "omds.compatibility-manifest.v4",
  "schools": {
    "bazi.school.climate-adjustment.v1": {
      "impact": "bazi",
      "state": "active",
      "version": 1
    },
    "bazi.school.strength-balancing.v1": {
      "impact": "bazi",
      "state": "active",
      "version": 1
    },
    "bazi.school.ziping-structure.v1": {
      "impact": "bazi",
      "state": "active",
      "version": 1
    },
    "liuyao.school.jingfang-zengshan.v1": {
      "impact": "liuyao",
      "state": "active",
      "version": 1
    },
    "ziwei.school.zhongzhou.v1": {
      "impact": "ziwei",
      "state": "active",
      "version": 1
    }
  },
  "skills": {
    "interpret-bazi": {
      "impact": "bazi",
      "state": "active",
      "version": "1.5.0"
    },
    "interpret-liuyao": {
      "impact": "liuyao",
      "state": "active",
      "version": "1.5.0"
    },
    "interpret-ziwei": {
      "impact": "ziwei",
      "state": "active",
      "version": "1.5.0"
    },
    "synthesize-metaphysics": {
      "impact": "synthesis",
      "state": "active",
      "version": "1.5.0"
    }
  },
  "temporalSchemas": {
    "bazi.temporal": {
      "impact": "bazi",
      "state": "unavailable"
    },
    "liuyao.temporal": {
      "impact": "liuyao",
      "state": "unavailable"
    },
    "ziwei.temporal": {
      "impact": "ziwei",
      "state": "active",
      "version": "omds.ziwei-temporal-profile.v1"
    }
  },
  "version": 4,
  "worker": {
    "impact": "shared",
    "state": "active",
    "version": "1.5.0"
  }
}) as CompatibilityManifestV4;
const compatibilityManifestBaseline = stableSerialize(canonicalCompatibilityManifest);

export const compatibilityManifest: CompatibilityManifestV4 = canonicalCompatibilityManifest;

const ALLOWED_ACTIVE_TEMPORAL_SCHEMAS: Readonly<Record<string, readonly string[]>> = { "ziwei.temporal": ["ziwei.method.long-cycle.v1", "ziwei.method.annual-cycle.v1"] };

function assertActiveTemporalSchemas(manifest: CompatibilityManifestV4, channel: string): void {
  const declared = [...manifest.releasePolicy.activeTemporalSchemas];
  const actual = Object.entries(manifest.temporalSchemas)
    .filter(([, record]) => record.state === "active")
    .map(([id]) => id)
    .sort();
  if (JSON.stringify([...declared].sort()) !== JSON.stringify(actual)) {
    throw new Error(`${channel} policy activeTemporalSchemas must equal the active temporal schemas in the manifest`);
  }
  for (const id of declared) {
    const requiredMethods = Object.hasOwn(ALLOWED_ACTIVE_TEMPORAL_SCHEMAS, id) ? ALLOWED_ACTIVE_TEMPORAL_SCHEMAS[id] : undefined;
    if (requiredMethods === undefined) {
      throw new Error(`${channel} policy does not allow temporal schema ${id} to be active`);
    }
    for (const requiredMethod of requiredMethods) {
      if (manifest.methods[requiredMethod]?.state !== "active") {
        throw new Error(`${channel} policy requires ${requiredMethod} to be active while ${id} is active`);
      }
    }
  }
}

export function assertFoundationPrivateBetaPolicy(manifest: CompatibilityManifestV4): void {
  const { releasePolicy } = manifest;
  if (releasePolicy.channel !== "foundation-private-beta"
    || releasePolicy.interpretationAvailability !== "limitations-only"
    || JSON.stringify(releasePolicy.requiredSystems) !== JSON.stringify(["liuyao", "bazi", "ziwei"])
    || releasePolicy.requireAllMethodsUnavailable !== true
    || releasePolicy.activeTemporalSchemas.length !== 0) {
    throw new Error("foundation-private-beta policy must declare limitations-only release requirements");
  }
  if (Object.values(manifest.calculators).some((record) => record.state !== "active")) {
    throw new Error("foundation-private-beta policy requires every calculator to be active");
  }
  if (Object.values(manifest.methods).some((record) => record.state !== "unavailable")) {
    throw new Error("foundation-private-beta policy requires every method to be unavailable");
  }
  if (Object.values(manifest.temporalSchemas).some((record) => record.state !== "unavailable")) {
    throw new Error("foundation-private-beta policy requires every temporal schema to be unavailable");
  }
  for (const skill of ["interpret-bazi", "interpret-liuyao", "interpret-ziwei", "synthesize-metaphysics"] as const) {
    if (manifest.skills[skill]?.state !== "active") {
      throw new Error("foundation-private-beta policy requires all four Skills to be active");
    }
  }
}

export function assertFullInterpretationPolicy(manifest: CompatibilityManifestV4): void {
  const { releasePolicy } = manifest;
  if (releasePolicy.channel !== "full-interpretation"
    || releasePolicy.interpretationAvailability !== "domain-rich"
    || JSON.stringify(releasePolicy.requiredSystems) !== JSON.stringify(["liuyao", "bazi", "ziwei"])
    || releasePolicy.requireAllMethodsUnavailable !== false
    || !Array.isArray(releasePolicy.activeTemporalSchemas)) {
    throw new Error("full-interpretation policy must declare domain-rich release requirements");
  }
  if (Object.values(manifest.calculators).some((record) => record.state !== "active")) {
    throw new Error("full-interpretation policy requires every calculator to be active");
  }
  assertActiveTemporalSchemas(manifest, "full-interpretation");
  for (const system of releasePolicy.requiredSystems) {
    const hasActiveMethod = Object.entries(manifest.methods).some(
      ([methodId, record]) => record.state === "active" && methodId.startsWith(`${system}.method.`),
    );
    if (!hasActiveMethod) {
      throw new Error(`full-interpretation policy requires at least one active method for ${system}`);
    }
  }
  for (const skill of ["interpret-bazi", "interpret-liuyao", "interpret-ziwei", "synthesize-metaphysics"] as const) {
    if (manifest.skills[skill]?.state !== "active") {
      throw new Error("full-interpretation policy requires all four Skills to be active");
    }
  }
}

export function assertReleasePolicy(manifest: CompatibilityManifestV4): void {
  if (manifest.releasePolicy.channel === "foundation-private-beta") {
    assertFoundationPrivateBetaPolicy(manifest);
    return;
  }
  if (manifest.releasePolicy.channel === "full-interpretation") {
    assertFullInterpretationPolicy(manifest);
    return;
  }
  throw new Error(`Unknown release channel: ${String((manifest.releasePolicy as { channel: unknown }).channel)}`);
}

export function assertCompatibleArtifactSet(actual: unknown): asserts actual is CompatibilityManifestV4 {
  if (stableSerialize(actual) !== compatibilityManifestBaseline) {
    throw new Error("compatibility mismatch: artifact set is not pinned by this release");
  }
}
