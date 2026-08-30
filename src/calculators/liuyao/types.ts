import type { CalculationResult, LiuyaoLineValue } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import type { SourceRef } from "../../standards/types.js";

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
