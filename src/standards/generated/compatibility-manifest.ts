export type ImpactOwner = "shared" | "liuyao" | "bazi" | "ziwei" | "synthesis" | "widget";
export type ArtifactVersion = number | string;

export interface CompatibilityArtifactRecord {
  state: "active" | "unavailable";
  version?: ArtifactVersion;
  impact: ImpactOwner;
}

export interface CompatibilityManifestV1 {
  schemaVersion: "omds.compatibility-manifest.v1";
  version: 1;
  worker: CompatibilityArtifactRecord;
  plugin: CompatibilityArtifactRecord;
  report: CompatibilityArtifactRecord;
  runtimeManifest: CompatibilityArtifactRecord;
  widget: CompatibilityArtifactRecord;
  calculators: Record<string, CompatibilityArtifactRecord>;
  schemas: Record<string, CompatibilityArtifactRecord>;
  temporalSchemas: Record<string, CompatibilityArtifactRecord>;
  schools: Record<string, CompatibilityArtifactRecord>;
  methods: Record<string, CompatibilityArtifactRecord>;
  skills: Record<string, CompatibilityArtifactRecord>;
}

export const compatibilityManifest = {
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
  "runtimeManifest": {
    "impact": "shared",
    "state": "active",
    "version": 1
  },
  "schemas": {
    "temporal-envelope": {
      "impact": "shared",
      "state": "active",
      "version": "omds.temporal-envelope.v1"
    }
  },
  "schemaVersion": "omds.compatibility-manifest.v1",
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
  "version": 1,
  "widget": {
    "impact": "widget",
    "state": "active",
    "version": 1
  },
  "worker": {
    "impact": "shared",
    "state": "active",
    "version": "0.2.1"
  }
} as unknown as CompatibilityManifestV1;

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(record[key])}`).join(",")}}`;
}

export function assertCompatibleArtifactSet(actual: unknown): asserts actual is CompatibilityManifestV1 {
  if (stableSerialize(actual) !== stableSerialize(compatibilityManifest)) {
    throw new Error("compatibility mismatch: artifact set is not pinned by this release");
  }
}
