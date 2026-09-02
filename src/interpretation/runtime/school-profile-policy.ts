import type { InsightSystem } from "../../core/contracts.js";
import type { CanonicalId } from "../../standards/canonical-id.js";
import {
  ACTIVE_SCHOOL_PROFILE_IDS,
  compatibilityManifest,
} from "../../standards/generated/compatibility-manifest.js";

/** Active selectable schools, derived from the prose-free release compatibility artifact. */
export const activeSchoolProfileIds = ACTIVE_SCHOOL_PROFILE_IDS;

export function isActiveSchoolProfile(schoolProfileId: string): schoolProfileId is CanonicalId {
  return compatibilityManifest.schools[schoolProfileId]?.state === "active";
}

export function isActiveSchoolProfileForSystem(
  system: InsightSystem,
  schoolProfileId: string,
): schoolProfileId is CanonicalId {
  const record = compatibilityManifest.schools[schoolProfileId];
  return record?.state === "active" && record.impact === system;
}
