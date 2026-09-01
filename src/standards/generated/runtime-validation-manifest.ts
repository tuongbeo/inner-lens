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
  temporalLayers: TemporalLayerV2[];
  requiredSafetyCategories: ProhibitedPracticeCategory[];
}

export interface RuntimeValidationManifestV2 {
  version: typeof RUNTIME_VALIDATION_MANIFEST_VERSION;
  methods: RuntimeMethodRecord[];
  claimRuleOwner: Record<CanonicalId, CanonicalId>;
  claimRules: Record<CanonicalId, RuntimeClaimRuleRecord>;
}

export const runtimeValidationManifest = {
  "claimRuleOwner": {},
  "claimRules": {},
  "methods": [
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "bazi.school.climate-adjustment.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "bazi.school.strength-balancing.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
        "bazi.school.ziping-structure.v1",
        "common.element.wood",
        "common.element.fire",
        "common.element.earth",
        "common.element.metal",
        "common.element.water",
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
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "bazi.school.ziping-structure.v1",
      "state": "unavailable",
      "system": "bazi",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "unavailable",
      "system": "liuyao",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "unavailable",
      "system": "liuyao",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "unavailable",
      "system": "liuyao",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "unavailable",
      "system": "liuyao",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "unavailable",
      "system": "liuyao",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "unavailable",
      "system": "liuyao",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "liuyao.school.jingfang-zengshan.v1",
      "state": "unavailable",
      "system": "liuyao",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
      "claimRuleIds": [],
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
      "schoolProfileId": "ziwei.school.zhongzhou.v1",
      "state": "unavailable",
      "system": "ziwei",
      "temporalLayers": [],
      "version": 1
    },
    {
      "allowedClaimCategories": [],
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
