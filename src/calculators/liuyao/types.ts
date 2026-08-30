import type { CalculationResult, LiuyaoLineValue } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";

export interface LiuyaoRequestContext {
  question?: string;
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

/**
 * Runtime envelope used until the sourced canonical facts below are supplied
 * by the static-table, Najia, and Ganzhi implementation tasks.
 */
export interface LiuyaoTransitionalEnvelope extends CalculationResult {
  system: "liuyao";
  schemaVersion: "omds.liuyao-reading.v1";
  schoolProfileId: CanonicalId;
  lineOrder: "bottom-to-top";
  context: LiuyaoRequestContext;
  metadata?: LiuyaoCastingMetadata;
  display: LiuyaoTransitionalDisplay;
  provenance: SourceRef[];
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
  spiritId: CanonicalId;
  roleIds: CanonicalId[];
  stateIds: CanonicalId[];
  hiddenLine: HiddenLineFact | null;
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
  schemaVersion: "omds.liuyao-reading.v1";
  schoolProfileId: CanonicalId;
  lineOrder: "bottom-to-top";
  primary: HexagramFact;
  changed: HexagramFact | null;
  lines: LiuyaoLineFact[];
  ganzhi: GanzhiContext | null;
  provenance: SourceRef[];
}
