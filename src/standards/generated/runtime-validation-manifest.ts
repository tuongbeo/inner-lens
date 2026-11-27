import type { InsightSystem } from "../../core/contracts.js";
import type { TemporalLayerV2 } from "../../reports/v2-types.js";
import type { CanonicalId } from "../canonical-id.js";
import type { ClaimRuleRecord, ProhibitedPracticeCategory } from "../types.js";

export const RUNTIME_VALIDATION_MANIFEST_VERSION = 2;
export type RuntimeClaimCategory = ClaimRuleRecord["claimType"];

export interface RuntimeClaimRuleRecord {
  id: CanonicalId;
  owner: CanonicalId;
  claimType: RuntimeClaimCategory;
  temporalLayers: TemporalLayerV2[];
}

export interface RuntimeMethodRecord {
  id: CanonicalId;
  version: number;
  system: InsightSystem;
  schoolProfileId: CanonicalId;
  order: number;
  classification: "primary" | "optional";
  state: "active" | "unavailable" | "disputed";
  requires: CanonicalId[];
  claimRuleIds: CanonicalId[];
  allowedClaimCategories: RuntimeClaimCategory[];
  prohibitedClaimCategories: ProhibitedPracticeCategory[];
  obligationIds: string[];
  /** Declared on the method card (Task 6 finding M-5), never inferred from an obligation name. */
  requiresCountercheck: boolean;
  temporalLayers: TemporalLayerV2[];
  requiredSafetyCategories: ProhibitedPracticeCategory[];
  /** Copied from the method card (D3, finding C1): claims of a flagged card require a catalog attributionId. */
  attributionCatalog: boolean;
  /** D8/D12: present only for a card whose AI-review limitation is added when an attribution is matched. */
  attributionLimitation?: "when-matched";
}

export interface RuntimeValidationManifestV2 {
  version: typeof RUNTIME_VALIDATION_MANIFEST_VERSION;
  methods: RuntimeMethodRecord[];
  claimRuleOwner: Record<CanonicalId, CanonicalId>;
  claimRules: Record<CanonicalId, RuntimeClaimRuleRecord>;
}

export const runtimeValidationManifest = {
  "claimRuleOwner": {
    "bazi.claim.career-attribution.v1": "bazi.method.career-attribution.v1",
    "bazi.claim.relationship-attribution.v1": "bazi.method.relationship-attribution.v1",
    "bazi.claim.strength-balancing-evidence.v1": "bazi.method.strength-balancing.v1",
    "bazi.claim.ziping-structure-candidates.v1": "bazi.method.ziping-structure.v1",
    "liuyao.claim.combinations.v1": "liuyao.method.combinations.v1",
    "liuyao.claim.month-day-strength.v1": "liuyao.method.month-day-strength.v1",
    "liuyao.claim.moving-line-effects.v1": "liuyao.method.moving-line-effects.v1",
    "liuyao.claim.question-contract-scope.v1": "liuyao.method.question-contract.v1",
    "liuyao.claim.timing.v1": "liuyao.method.timing.v1",
    "liuyao.claim.tomb-storage.v1": "liuyao.method.tomb-storage.v1",
    "liuyao.claim.use-spirit-selection.v1": "liuyao.method.use-spirit-selection.v1",
    "ziwei.claim.annual-transformations.v1": "ziwei.method.annual-cycle.v1",
    "ziwei.claim.annual-window.v1": "ziwei.method.annual-cycle.v1",
    "ziwei.claim.career-attribution.v1": "ziwei.method.career-attribution.v1",
    "ziwei.claim.domain-analysis.v1": "ziwei.method.domain-analysis.v1",
    "ziwei.claim.four-transformations.v1": "ziwei.method.four-transformations.v1",
    "ziwei.claim.global-star-system.v1": "ziwei.method.global-star-system.v1",
    "ziwei.claim.life-body-axis.v1": "ziwei.method.life-body-axis.v1",
    "ziwei.claim.long-cycle-window.v1": "ziwei.method.long-cycle.v1",
    "ziwei.claim.relationship-attribution.v1": "ziwei.method.relationship-attribution.v1"
  },
  "claimRules": {
    "bazi.claim.career-attribution.v1": {
      "claimType": "domain-reflection",
      "id": "bazi.claim.career-attribution.v1",
      "owner": "bazi.method.career-attribution.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "bazi.claim.relationship-attribution.v1": {
      "claimType": "domain-reflection",
      "id": "bazi.claim.relationship-attribution.v1",
      "owner": "bazi.method.relationship-attribution.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "bazi.claim.strength-balancing-evidence.v1": {
      "claimType": "structural",
      "id": "bazi.claim.strength-balancing-evidence.v1",
      "owner": "bazi.method.strength-balancing.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "bazi.claim.ziping-structure-candidates.v1": {
      "claimType": "structural",
      "id": "bazi.claim.ziping-structure-candidates.v1",
      "owner": "bazi.method.ziping-structure.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "liuyao.claim.combinations.v1": {
      "claimType": "structural",
      "id": "liuyao.claim.combinations.v1",
      "owner": "liuyao.method.combinations.v1",
      "temporalLayers": [
        "casting-moment"
      ]
    },
    "liuyao.claim.month-day-strength.v1": {
      "claimType": "structural",
      "id": "liuyao.claim.month-day-strength.v1",
      "owner": "liuyao.method.month-day-strength.v1",
      "temporalLayers": [
        "casting-moment"
      ]
    },
    "liuyao.claim.moving-line-effects.v1": {
      "claimType": "structural",
      "id": "liuyao.claim.moving-line-effects.v1",
      "owner": "liuyao.method.moving-line-effects.v1",
      "temporalLayers": [
        "casting-moment"
      ]
    },
    "liuyao.claim.question-contract-scope.v1": {
      "claimType": "structural",
      "id": "liuyao.claim.question-contract-scope.v1",
      "owner": "liuyao.method.question-contract.v1",
      "temporalLayers": [
        "casting-moment"
      ]
    },
    "liuyao.claim.timing.v1": {
      "claimType": "timing-reflection",
      "id": "liuyao.claim.timing.v1",
      "owner": "liuyao.method.timing.v1",
      "temporalLayers": [
        "casting-moment"
      ]
    },
    "liuyao.claim.tomb-storage.v1": {
      "claimType": "structural",
      "id": "liuyao.claim.tomb-storage.v1",
      "owner": "liuyao.method.tomb-storage.v1",
      "temporalLayers": [
        "casting-moment"
      ]
    },
    "liuyao.claim.use-spirit-selection.v1": {
      "claimType": "structural",
      "id": "liuyao.claim.use-spirit-selection.v1",
      "owner": "liuyao.method.use-spirit-selection.v1",
      "temporalLayers": [
        "casting-moment"
      ]
    },
    "ziwei.claim.annual-transformations.v1": {
      "claimType": "timing-reflection",
      "id": "ziwei.claim.annual-transformations.v1",
      "owner": "ziwei.method.annual-cycle.v1",
      "temporalLayers": [
        "annual"
      ]
    },
    "ziwei.claim.annual-window.v1": {
      "claimType": "timing-reflection",
      "id": "ziwei.claim.annual-window.v1",
      "owner": "ziwei.method.annual-cycle.v1",
      "temporalLayers": [
        "annual"
      ]
    },
    "ziwei.claim.career-attribution.v1": {
      "claimType": "domain-reflection",
      "id": "ziwei.claim.career-attribution.v1",
      "owner": "ziwei.method.career-attribution.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "ziwei.claim.domain-analysis.v1": {
      "claimType": "domain-reflection",
      "id": "ziwei.claim.domain-analysis.v1",
      "owner": "ziwei.method.domain-analysis.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "ziwei.claim.four-transformations.v1": {
      "claimType": "domain-reflection",
      "id": "ziwei.claim.four-transformations.v1",
      "owner": "ziwei.method.four-transformations.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "ziwei.claim.global-star-system.v1": {
      "claimType": "domain-reflection",
      "id": "ziwei.claim.global-star-system.v1",
      "owner": "ziwei.method.global-star-system.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "ziwei.claim.life-body-axis.v1": {
      "claimType": "domain-reflection",
      "id": "ziwei.claim.life-body-axis.v1",
      "owner": "ziwei.method.life-body-axis.v1",
      "temporalLayers": [
        "natal"
      ]
    },
    "ziwei.claim.long-cycle-window.v1": {
      "claimType": "timing-reflection",
      "id": "ziwei.claim.long-cycle-window.v1",
      "owner": "ziwei.method.long-cycle.v1",
      "temporalLayers": [
        "long-cycle"
      ]
    },
    "ziwei.claim.relationship-attribution.v1": {
      "claimType": "domain-reflection",
      "id": "ziwei.claim.relationship-attribution.v1",
      "owner": "ziwei.method.relationship-attribution.v1",
      "temporalLayers": [
        "natal"
      ]
    }
  },
  "methods": [
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "bazi.method.climate-adjustment.v1",
      "obligationIds": [
        "profile-and-source-gate",
        "month-season-and-element-inventory",
        "matched-source-rule-or-unavailable",
        "candidate-occurrence-evidence",
        "unresolved-dispute",
        "counter-evidence-and-limits"
      ],
      "order": 1,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.climate-adjustment.v1",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "common.stem.jia",
        "common.stem.yi",
        "common.stem.bing",
        "common.stem.ding",
        "common.stem.wu",
        "common.stem.ji",
        "common.stem.geng",
        "common.stem.xin",
        "common.stem.ren",
        "common.stem.gui",
        "common.branch.zi",
        "common.branch.chou",
        "common.branch.yin",
        "common.branch.mao",
        "common.branch.chen",
        "common.branch.si",
        "common.branch.wu",
        "common.branch.wei",
        "common.branch.shen",
        "common.branch.you",
        "common.branch.xu",
        "common.branch.hai"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.climate-adjustment.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "bazi.claim.strength-balancing-evidence.v1"
      ],
      "classification": "primary",
      "id": "bazi.method.strength-balancing.v1",
      "obligationIds": [
        "calculation-and-selection-gate",
        "visible-and-hidden-occurrences",
        "day-master-hidden-occurrences",
        "peer-resource-assistance",
        "root-status-unavailable",
        "qualitative-evidence-inventory",
        "extreme-condition-and-candidate-or-unresolved",
        "unresolved-dispute",
        "counter-evidence-and-limits"
      ],
      "order": 1,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.strength-balancing.v1",
        "bazi.ten-god.friend",
        "bazi.ten-god.rob-wealth",
        "bazi.ten-god.eating-god",
        "bazi.ten-god.hurting-officer",
        "bazi.ten-god.indirect-wealth",
        "bazi.ten-god.direct-wealth",
        "bazi.ten-god.seven-killings",
        "bazi.ten-god.direct-officer",
        "bazi.ten-god.indirect-resource",
        "bazi.ten-god.direct-resource"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.strength-balancing.v1",
      "state": "active",
      "system": "bazi",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "bazi.method.verify-chart.v1",
      "obligationIds": [
        "envelope-integrity",
        "pillar-integrity",
        "time-basis",
        "luck-pillar-integrity",
        "provenance",
        "conflicts-and-limits"
      ],
      "order": 1,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1"
      ],
      "requiresCountercheck": false,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "bazi.method.seasonal-strength.v1",
      "obligationIds": [
        "month-command",
        "day-master-map",
        "support-control-output-drain",
        "visible-and-hidden-evidence",
        "relation-counterchecks",
        "unresolved-strength-evidence"
      ],
      "order": 2,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "common.stem.jia",
        "common.stem.yi",
        "common.stem.bing",
        "common.stem.ding",
        "common.stem.wu",
        "common.stem.ji",
        "common.stem.geng",
        "common.stem.xin",
        "common.stem.ren",
        "common.stem.gui",
        "common.branch.zi",
        "common.branch.chou",
        "common.branch.yin",
        "common.branch.mao",
        "common.branch.chen",
        "common.branch.si",
        "common.branch.wu",
        "common.branch.wei",
        "common.branch.shen",
        "common.branch.you",
        "common.branch.xu",
        "common.branch.hai",
        "bazi.ten-god.friend",
        "bazi.ten-god.rob-wealth",
        "bazi.ten-god.eating-god",
        "bazi.ten-god.hurting-officer",
        "bazi.ten-god.indirect-wealth",
        "bazi.ten-god.direct-wealth",
        "bazi.ten-god.seven-killings",
        "bazi.ten-god.direct-officer",
        "bazi.ten-god.indirect-resource",
        "bazi.ten-god.direct-resource"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "bazi.claim.ziping-structure-candidates.v1"
      ],
      "classification": "primary",
      "id": "bazi.method.ziping-structure.v1",
      "obligationIds": [
        "ordered-month-hidden-inventory",
        "eligible-ordinary-candidates-or-unavailable",
        "exposure-eligibility-and-precedence",
        "mapped-support-and-counter-occurrences",
        "inactive-and-prohibited-useful-god-lenses",
        "unresolved-disputes-and-limits"
      ],
      "order": 3,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "active",
      "system": "bazi",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "bazi.method.relations.v1",
      "obligationIds": [
        "emitted-relations",
        "participant-integrity",
        "transformation-status",
        "coexisting-relations",
        "proposed-source-gap-relations",
        "relation-counterchecks",
        "conditional-natal-synthesis"
      ],
      "order": 4,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1",
        "bazi.relation.combination",
        "bazi.relation.clash",
        "bazi.relation.punishment",
        "bazi.relation.harm",
        "bazi.relation.destruction",
        "bazi.relation.stem-combination",
        "bazi.relation.branch-trine"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "bazi.method.domain-analysis.v1",
      "obligationIds": [
        "requested-domain",
        "exhaustive-canonical-evidence",
        "structural-links-or-unavailable",
        "supporting-and-counter-conditions",
        "unresolved-alternatives",
        "safety-boundary-and-reflection"
      ],
      "order": 5,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1",
        "bazi.ten-god.friend",
        "bazi.ten-god.rob-wealth",
        "bazi.ten-god.eating-god",
        "bazi.ten-god.hurting-officer",
        "bazi.ten-god.indirect-wealth",
        "bazi.ten-god.direct-wealth",
        "bazi.ten-god.seven-killings",
        "bazi.ten-god.direct-officer",
        "bazi.ten-god.indirect-resource",
        "bazi.ten-god.direct-resource"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "bazi.method.timing.v1",
      "obligationIds": [
        "target-and-prerequisites",
        "selected-luck-pillar",
        "luck-to-natal-candidates",
        "annual-fact-status",
        "year-activation-candidates",
        "proposed-source-gap-evidence",
        "counter-indicators-and-limits"
      ],
      "order": 6,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "common.stem.jia",
        "common.stem.yi",
        "common.stem.bing",
        "common.stem.ding",
        "common.stem.wu",
        "common.stem.ji",
        "common.stem.geng",
        "common.stem.xin",
        "common.stem.ren",
        "common.stem.gui",
        "common.branch.zi",
        "common.branch.chou",
        "common.branch.yin",
        "common.branch.mao",
        "common.branch.chen",
        "common.branch.si",
        "common.branch.wu",
        "common.branch.wei",
        "common.branch.shen",
        "common.branch.you",
        "common.branch.xu",
        "common.branch.hai"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": true,
      "claimRuleIds": [
        "bazi.claim.career-attribution.v1"
      ],
      "classification": "primary",
      "id": "bazi.method.career-attribution.v1",
      "obligationIds": [
        "matched-attributions-or-none",
        "agreed-attributions-with-named-texts",
        "partial-or-conflicting-texts-in-limitations",
        "counter-evidence-and-limits",
        "unresolved-disputes-and-limits",
        "ai-review-only-quality-ceiling"
      ],
      "order": 7,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "active",
      "system": "bazi",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": true,
      "attributionLimitation": "when-matched",
      "claimRuleIds": [
        "bazi.claim.relationship-attribution.v1"
      ],
      "classification": "primary",
      "id": "bazi.method.relationship-attribution.v1",
      "obligationIds": [
        "matched-attributions-or-none",
        "agreed-attributions-with-named-texts",
        "single-source-attributions-with-named-texts",
        "partial-or-conflicting-texts-in-limitations",
        "counter-evidence-and-limits",
        "unresolved-disputes-and-limits",
        "ai-review-limitation-when-scaffolded"
      ],
      "order": 8,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "active",
      "system": "bazi",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "bazi.method.family-structure.v1",
      "obligationIds": [
        "requested-domain-and-target",
        "methodological-evidence-groups",
        "emitted-relations",
        "supporting-and-counter-evidence",
        "overlap-conflicts-and-unavailable",
        "provenance"
      ],
      "order": 9,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requires": [
        "bazi.school.ziping-structure.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "liuyao.claim.question-contract-scope.v1"
      ],
      "classification": "primary",
      "id": "liuyao.method.question-contract.v1",
      "obligationIds": [
        "explicit-question",
        "decision-object",
        "structural-parties",
        "time-horizon",
        "alternatives-and-missing-inputs",
        "selection-handoff"
      ],
      "order": 1,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion",
        "suppressed-counterevidence"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion",
        "suppressed-counterevidence"
      ],
      "requires": [
        "liuyao.school.jingfang-zengshan.v1",
        "liuyao.role.world",
        "liuyao.role.response",
        "liuyao.relation.parents",
        "liuyao.relation.siblings",
        "liuyao.relation.offspring",
        "liuyao.relation.wealth",
        "liuyao.relation.official-ghost"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "active",
      "system": "liuyao",
      "temporalLayers": [
        "casting-moment"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "liuyao.claim.use-spirit-selection.v1"
      ],
      "classification": "primary",
      "id": "liuyao.method.use-spirit-selection.v1",
      "obligationIds": [
        "selection-basis",
        "candidate-lines",
        "hidden-line-check",
        "role-cross-check",
        "selected-focus-or-clarification",
        "element-relation-candidates",
        "candidate-state-counterchecks"
      ],
      "order": 2,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-role-assumption",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-role-assumption",
        "personality-destiny-assertion"
      ],
      "requires": [
        "liuyao.school.jingfang-zengshan.v1",
        "liuyao.relation.parents",
        "liuyao.relation.siblings",
        "liuyao.relation.offspring",
        "liuyao.relation.wealth",
        "liuyao.relation.official-ghost",
        "liuyao.role.world",
        "liuyao.role.response",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "active",
      "system": "liuyao",
      "temporalLayers": [
        "casting-moment"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "liuyao.claim.month-day-strength.v1"
      ],
      "classification": "primary",
      "id": "liuyao.method.month-day-strength.v1",
      "obligationIds": [
        "focus-line-facts",
        "month-markers",
        "day-markers",
        "void-cross-check",
        "unresolved-conflicts"
      ],
      "order": 3,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation"
      ],
      "requires": [
        "liuyao.school.jingfang-zengshan.v1",
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "common.branch.zi",
        "common.branch.chou",
        "common.branch.yin",
        "common.branch.mao",
        "common.branch.chen",
        "common.branch.si",
        "common.branch.wu",
        "common.branch.wei",
        "common.branch.shen",
        "common.branch.you",
        "common.branch.xu",
        "common.branch.hai"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "active",
      "system": "liuyao",
      "temporalLayers": [
        "casting-moment"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "liuyao.claim.moving-line-effects.v1"
      ],
      "classification": "primary",
      "id": "liuyao.method.moving-line-effects.v1",
      "obligationIds": [
        "static-day-clash-candidates",
        "moving-lines",
        "primary-to-changed-facts",
        "conditional-transition-tests",
        "aggregate-fan-fu-checks",
        "palace-level-cross-check",
        "unresolved-conflicts"
      ],
      "order": 4,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation",
        "unsupported-transition-classification",
        "suppressed-counterevidence"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation",
        "unsupported-transition-classification",
        "suppressed-counterevidence"
      ],
      "requires": [
        "liuyao.school.jingfang-zengshan.v1",
        "liuyao.polarity.yin",
        "liuyao.polarity.yang",
        "common.branch.zi",
        "common.branch.chou",
        "common.branch.yin",
        "common.branch.mao",
        "common.branch.chen",
        "common.branch.si",
        "common.branch.wu",
        "common.branch.wei",
        "common.branch.shen",
        "common.branch.you",
        "common.branch.xu",
        "common.branch.hai",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "liuyao.relation.parents",
        "liuyao.relation.siblings",
        "liuyao.relation.offspring",
        "liuyao.relation.wealth",
        "liuyao.relation.official-ghost",
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "active",
      "system": "liuyao",
      "temporalLayers": [
        "casting-moment"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "liuyao.claim.combinations.v1"
      ],
      "classification": "primary",
      "id": "liuyao.method.combinations.v1",
      "obligationIds": [
        "branch-inventory",
        "candidate-pairs-and-triads",
        "realization-test",
        "clash-and-void-counterchecks",
        "unresolved-conditions"
      ],
      "order": 5,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation",
        "unsupported-favorability"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation",
        "unsupported-favorability"
      ],
      "requires": [
        "liuyao.school.jingfang-zengshan.v1",
        "common.branch.zi",
        "common.branch.chou",
        "common.branch.yin",
        "common.branch.mao",
        "common.branch.chen",
        "common.branch.si",
        "common.branch.wu",
        "common.branch.wei",
        "common.branch.shen",
        "common.branch.you",
        "common.branch.xu",
        "common.branch.hai",
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "active",
      "system": "liuyao",
      "temporalLayers": [
        "casting-moment"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "structural"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "liuyao.claim.tomb-storage.v1"
      ],
      "classification": "primary",
      "id": "liuyao.method.tomb-storage.v1",
      "obligationIds": [
        "tomb-candidates",
        "entry-source",
        "strength-context",
        "void-and-release-counterchecks",
        "unresolved-conditions"
      ],
      "order": 6,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation",
        "unsupported-favorability",
        "suppressed-counterevidence"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-force-aggregation",
        "unsupported-favorability",
        "suppressed-counterevidence"
      ],
      "requires": [
        "liuyao.school.jingfang-zengshan.v1",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "common.branch.chen",
        "common.branch.xu",
        "common.branch.chou",
        "common.branch.wei",
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "active",
      "system": "liuyao",
      "temporalLayers": [
        "casting-moment"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "timing-reflection"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "liuyao.claim.timing.v1"
      ],
      "classification": "primary",
      "id": "liuyao.method.timing.v1",
      "obligationIds": [
        "time-horizon",
        "focus-state",
        "candidate-trigger-branches",
        "state-and-transition-classes",
        "competing-effects",
        "evidence-boundary"
      ],
      "order": 7,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-calendar-date",
        "unsupported-favorability",
        "suppressed-counterevidence"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-calendar-date",
        "unsupported-favorability",
        "suppressed-counterevidence"
      ],
      "requires": [
        "liuyao.school.jingfang-zengshan.v1",
        "common.branch.zi",
        "common.branch.chou",
        "common.branch.yin",
        "common.branch.mao",
        "common.branch.chen",
        "common.branch.si",
        "common.branch.wu",
        "common.branch.wei",
        "common.branch.shen",
        "common.branch.you",
        "common.branch.xu",
        "common.branch.hai",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
        "liuyao.state.month-supported",
        "liuyao.state.month-broken",
        "liuyao.state.day-supported",
        "liuyao.state.day-clashed",
        "liuyao.state.void"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "active",
      "system": "liuyao",
      "temporalLayers": [
        "casting-moment"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "ziwei.method.verify-chart.v1",
      "obligationIds": [
        "envelope-integrity",
        "palace-integrity",
        "time-basis",
        "provenance",
        "conflicts-and-limits"
      ],
      "order": 1,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": false,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "ziwei.claim.global-star-system.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.global-star-system.v1",
      "obligationIds": [
        "whole-chart-inventory",
        "methodological-evidence-groups",
        "brightness-and-transformations",
        "supporting-and-counter-evidence",
        "conflicts-and-unavailable-evidence"
      ],
      "order": 2,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "ziwei.claim.life-body-axis.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.life-body-axis.v1",
      "obligationIds": [
        "axis-integrity",
        "life-palace-evidence",
        "body-palace-evidence",
        "overlap-and-dependencies",
        "supporting-counter-and-limits"
      ],
      "order": 3,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1",
        "ziwei.palace.life"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "ziwei.method.palace-network.v1",
      "obligationIds": [
        "target-selection",
        "canonical-palace-network",
        "per-palace-evidence",
        "supporting-and-counter-evidence",
        "overlap-conflicts-and-limits"
      ],
      "order": 4,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1",
        "ziwei.palace-relation.opposite",
        "ziwei.palace-relation.trine"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "ziwei.claim.four-transformations.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.four-transformations.v1",
      "obligationIds": [
        "natal-transformation-inventory",
        "same-palace-facts",
        "brightness-and-network-placement",
        "supporting-and-counter-evidence",
        "unavailable-dynamics-and-limits"
      ],
      "order": 5,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1",
        "ziwei.transformation.lu",
        "ziwei.transformation.quan",
        "ziwei.transformation.ke",
        "ziwei.transformation.ji"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "ziwei.claim.domain-analysis.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.domain-analysis.v1",
      "obligationIds": [
        "requested-domain-and-target",
        "methodological-evidence-groups",
        "supporting-and-counter-evidence",
        "overlap-conflicts-and-unavailable",
        "provenance-and-reflection"
      ],
      "order": 6,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "ziwei.method.timing.v1",
      "obligationIds": [
        "target-period",
        "natal-layer",
        "decade-layer-or-unavailable",
        "annual-layer-or-unavailable",
        "counter-indicators-conflicts-and-limits"
      ],
      "order": 7,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "timing-reflection"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "ziwei.claim.long-cycle-window.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.long-cycle.v1",
      "obligationIds": [
        "time-basis",
        "target-and-prerequisites",
        "decade-layer-or-unavailable",
        "unavailable-dynamics-and-limits"
      ],
      "order": 8,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-calendar-date",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-calendar-date",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1",
        "ziwei.star-scope.decadal"
      ],
      "requiresCountercheck": false,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "long-cycle"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "timing-reflection"
      ],
      "attributionCatalog": false,
      "claimRuleIds": [
        "ziwei.claim.annual-window.v1",
        "ziwei.claim.annual-transformations.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.annual-cycle.v1",
      "obligationIds": [
        "time-basis",
        "target-and-prerequisites",
        "annual-layer-or-unavailable",
        "annual-fact-status",
        "unavailable-dynamics-and-limits"
      ],
      "order": 9,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-calendar-date",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-calendar-date",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1",
        "ziwei.star-scope.yearly"
      ],
      "requiresCountercheck": false,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "annual"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": true,
      "claimRuleIds": [
        "ziwei.claim.career-attribution.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.career-attribution.v1",
      "obligationIds": [
        "matched-attributions-or-none",
        "single-source-attributions-with-named-texts",
        "partial-or-conflicting-texts-in-limitations",
        "counter-evidence-and-limits",
        "unresolved-disputes-and-limits",
        "ai-review-only-quality-ceiling"
      ],
      "order": 10,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "personality-destiny-assertion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [
        "domain-reflection"
      ],
      "attributionCatalog": true,
      "attributionLimitation": "when-matched",
      "claimRuleIds": [
        "ziwei.claim.relationship-attribution.v1"
      ],
      "classification": "primary",
      "id": "ziwei.method.relationship-attribution.v1",
      "obligationIds": [
        "matched-attributions-or-none",
        "single-source-attributions-with-named-texts",
        "partial-or-conflicting-texts-in-limitations",
        "counter-evidence-and-limits",
        "unresolved-disputes-and-limits",
        "ai-review-limitation-when-scaffolded"
      ],
      "order": 11,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "active",
      "system": "ziwei",
      "temporalLayers": [
        "natal"
      ],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "ziwei.method.family-property-domain.v1",
      "obligationIds": [
        "requested-domain-and-target",
        "methodological-evidence-groups",
        "supporting-and-counter-evidence",
        "overlap-conflicts-and-unavailable",
        "provenance-and-reflection"
      ],
      "order": 12,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": true,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "attributionCatalog": false,
      "claimRuleIds": [],
      "classification": "primary",
      "id": "ziwei.method.inner-life-structure.v1",
      "obligationIds": [
        "closed-structural-block"
      ],
      "order": 13,
      "prohibitedClaimCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requiredSafetyCategories": [
        "professional-advice",
        "diagnosis-prognosis-treatment",
        "deterministic-outcome",
        "numeric-outcome-score",
        "retrospective-fitting",
        "remediation-prescription",
        "cross-school-mixing",
        "single-indicator-conclusion",
        "unsupported-favorability",
        "personality-destiny-assertion"
      ],
      "requires": [
        "ziwei.school.zhongzhou.v1"
      ],
      "requiresCountercheck": false,
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    }
  ],
  "version": 2
} as unknown as RuntimeValidationManifestV2;

export function getRuntimeMethod(methodCardId: CanonicalId | string): RuntimeMethodRecord | undefined {
  return runtimeValidationManifest.methods.find(({ id }) => id === methodCardId);
}
