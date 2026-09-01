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
export const REPORT_SCHEMA_SHA256 = "sha256:405d2c4b71be11f8ef99e5c8098b42a8819e5b1b3e5f5ea483bba6e8d02883f0";
export const ACTIVE_SCHOOL_PROFILE_IDS = ["liuyao.school.jingfang-zengshan.v1","bazi.school.ziping-structure.v1","bazi.school.strength-balancing.v1","bazi.school.climate-adjustment.v1","ziwei.school.zhongzhou.v1"] as const;

export interface CompatibilityManifestV3 {
  readonly schemaVersion: "omds.compatibility-manifest.v3";
  readonly version: 3;
  readonly worker: ActiveArtifactRecord<string, "shared">;
  readonly plugin: ActiveArtifactRecord<string, "shared">;
  readonly report: ActiveArtifactRecord<string, "shared">;
  readonly runtimeManifest: ActiveArtifactRecord<number, "shared">;
  readonly chartWidget: ActiveArtifactRecord<number, "widget">;
  readonly reportWidget: ActiveArtifactRecord<number, "widget">;
  readonly calculators: Readonly<Record<"bazi" | "liuyao" | "ziwei", ActiveArtifactRecord<string>>>;
  readonly schemas: Readonly<{
    readonly "temporal-envelope": ActiveArtifactRecord<string, "shared">;
  }>;
  readonly temporalSchemas: Readonly<{
    readonly "bazi.temporal": UnavailableArtifactRecord<"bazi">;
    readonly "liuyao.temporal": UnavailableArtifactRecord<"liuyao">;
    readonly "ziwei.temporal": UnavailableArtifactRecord<"ziwei">;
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
  "methods": {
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
    "bazi.method.relations.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.seasonal-strength.v1": {
      "impact": "bazi",
      "state": "unavailable",
      "version": 1
    },
    "bazi.method.strength-balancing.v1": {
      "impact": "bazi",
      "state": "unavailable",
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
      "state": "unavailable",
      "version": 1
    },
    "liuyao.method.combinations.v1": {
      "impact": "liuyao",
      "state": "unavailable",
      "version": 1
    },
    "liuyao.method.month-day-strength.v1": {
      "impact": "liuyao",
      "state": "unavailable",
      "version": 1
    },
    "liuyao.method.moving-line-effects.v1": {
      "impact": "liuyao",
      "state": "unavailable",
      "version": 1
    },
    "liuyao.method.question-contract.v1": {
      "impact": "liuyao",
      "state": "unavailable",
      "version": 1
    },
    "liuyao.method.timing.v1": {
      "impact": "liuyao",
      "state": "unavailable",
      "version": 1
    },
    "liuyao.method.tomb-storage.v1": {
      "impact": "liuyao",
      "state": "unavailable",
      "version": 1
    },
    "liuyao.method.use-spirit-selection.v1": {
      "impact": "liuyao",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.domain-analysis.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.four-transformations.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.global-star-system.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.life-body-axis.v1": {
      "impact": "ziwei",
      "state": "unavailable",
      "version": 1
    },
    "ziwei.method.palace-network.v1": {
      "impact": "ziwei",
      "state": "unavailable",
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
    "version": "0.2.1"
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
    "temporal-envelope": {
      "impact": "shared",
      "state": "active",
      "version": "omds.temporal-envelope.v1"
    }
  },
  "schemaVersion": "omds.compatibility-manifest.v3",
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
      "version": "0.2.1"
    },
    "interpret-liuyao": {
      "impact": "liuyao",
      "state": "active",
      "version": "0.2.1"
    },
    "interpret-ziwei": {
      "impact": "ziwei",
      "state": "active",
      "version": "0.2.1"
    },
    "synthesize-metaphysics": {
      "impact": "synthesis",
      "state": "active",
      "version": "0.2.1"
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
      "state": "unavailable"
    }
  },
  "version": 3,
  "worker": {
    "impact": "shared",
    "state": "active",
    "version": "0.2.1"
  }
}) as CompatibilityManifestV3;
const compatibilityManifestBaseline = stableSerialize(canonicalCompatibilityManifest);

export const compatibilityManifest: CompatibilityManifestV3 = canonicalCompatibilityManifest;

export function assertCompatibleArtifactSet(actual: unknown): asserts actual is CompatibilityManifestV3 {
  if (stableSerialize(actual) !== compatibilityManifestBaseline) {
    throw new Error("compatibility mismatch: artifact set is not pinned by this release");
  }
}
