import type { CalculationResult, LiuyaoLineValue } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";
import type { LiuyaoTemporalContextV1 } from "./temporal-context.js";

/** Canonical schema emitted by the deterministic Liuyao calculator. */
export const LIUYAO_CALCULATION_SCHEMA_VERSION = "omds.liuyao-reading.v1";

export interface LiuyaoRequestContext {
  question?: string;
  subjectName?: string;
  castAt?: string;
  timezone?: string;
}

export interface LiuyaoCastingMetadata {
  castingMethod: "three-coins:web-crypto";
}

export interface LiuyaoLineDisplay {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  value: LiuyaoLineValue;
  polarity: "yin" | "yang";
  changing: boolean;
}

export interface LiuyaoTrigramDisplay {
  name: string;
  chinese: string;
  element: string;
}

export interface LiuyaoHexagramDisplay {
  kingWenNumber: number;
  name: string;
  binary: string;
  lowerTrigram: LiuyaoTrigramDisplay;
  upperTrigram: LiuyaoTrigramDisplay;
}

export interface LiuyaoTransitionalDisplay extends Record<string, unknown> {
  lines: LiuyaoLineDisplay[];
  changingLines: Array<1 | 2 | 3 | 4 | 5 | 6>;
  primary: LiuyaoHexagramDisplay;
  changed: LiuyaoHexagramDisplay | null;
}

export interface LiuyaoLineFact {
  position: 1 | 2 | 3 | 4 | 5 | 6;
  value: LiuyaoLineValue;
  polarityId: CanonicalId;
  changing: boolean;
  stemId: CanonicalId;
  branchId: CanonicalId;
  elementId: CanonicalId;
  relationId: CanonicalId;
  spiritId: CanonicalId | null;
  roleIds: CanonicalId[];
  stateIds: CanonicalId[];
  hiddenLine: HiddenLineFact | null;
  changed: LiuyaoChangedLineFact | null;
}

/** Time-independent changed-line facts. Roles remain properties of the primary chart. */
export interface LiuyaoChangedLineFact {
  polarityId: CanonicalId;
  stemId: CanonicalId;
  branchId: CanonicalId;
  elementId: CanonicalId;
  relationId: CanonicalId;
}

export interface HiddenLineFact {
  sourcePosition: 1 | 2 | 3 | 4 | 5 | 6;
  stemId: CanonicalId;
  branchId: CanonicalId;
  elementId: CanonicalId;
  relationId: CanonicalId;
}

export interface GanzhiPillarFact {
  stemId: CanonicalId;
  branchId: CanonicalId;
}

export interface GanzhiContext {
  year: GanzhiPillarFact;
  month: GanzhiPillarFact;
  day: GanzhiPillarFact;
  hour: GanzhiPillarFact;
  voidBranchIds: [CanonicalId, CanonicalId];
}

export interface HexagramFact {
  id: CanonicalId;
  kingWenNumber: number;
  binary: string;
  lowerTrigramId: CanonicalId;
  upperTrigramId: CanonicalId;
  palaceId: CanonicalId;
  palaceElementId: CanonicalId;
  generationId: CanonicalId;
  worldLine: 1 | 2 | 3 | 4 | 5 | 6;
  responseLine: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface LiuyaoReading extends CalculationResult {
  system: "liuyao";
  schemaVersion: typeof LIUYAO_CALCULATION_SCHEMA_VERSION;
  schoolProfileId: CanonicalId;
  lineOrder: "bottom-to-top";
  primary: HexagramFact;
  changed: HexagramFact | null;
  lines: LiuyaoLineFact[];
  ganzhi: GanzhiContext | null;
  context: LiuyaoRequestContext;
  temporalContext: LiuyaoTemporalContextV1;
  metadata?: LiuyaoCastingMetadata;
  display: LiuyaoTransitionalDisplay;
  provenance: SourceRef[];
}
