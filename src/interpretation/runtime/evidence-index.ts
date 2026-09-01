import type { InsightSystem } from "../../core/contracts.js";
import { isCanonicalId, type CanonicalId } from "../../standards/canonical-id.js";
import type { EvidenceIndexEntry } from "./contracts.js";
import { assertJsonSafe, resolveFactPath } from "./json-path.js";

const NON_CANONICAL_EVIDENCE_PROPERTIES = new Set([
  "assumptions", "context", "display", "overview", "provenance", "viewModel",
]);

function exactProvenanceRef(root: Record<string, unknown>): string {
  const provenance = root.provenance;
  if (!Array.isArray(provenance) || provenance.length === 0) {
    throw new Error("Unresolved provenance: canonical result must include provenance[0]");
  }
  const source = provenance[0];
  if (typeof source !== "object" || source === null || Array.isArray(source)) {
    throw new Error("Unresolved provenance: provenance[0] is not a source record");
  }
  for (const property of ["sourceId", "locator", "revision", "note"] as const) {
    if (typeof (source as Record<string, unknown>)[property] !== "string") {
      throw new Error(`Unresolved provenance: provenance[0].${property}`);
    }
  }
  return "provenance[0]";
}

function appendCanonicalEntries(
  system: InsightSystem,
  value: unknown,
  path: string,
  provenanceRef: string,
  output: EvidenceIndexEntry[],
): void {
  if (isCanonicalId(value)) {
    const canonicalId = value as CanonicalId;
    output.push({
      evidenceId: `${system}:${path}:${canonicalId}`,
      factPath: path,
      canonicalIds: [canonicalId],
      temporalLayer: "natal",
      provenanceRef,
      availability: "available",
    });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => appendCanonicalEntries(
      system, entry, `${path}[${index}]`, provenanceRef, output,
    ));
    return;
  }
  if (typeof value !== "object" || value === null) return;
  for (const key of Object.keys(value).sort()) {
    if (NON_CANONICAL_EVIDENCE_PROPERTIES.has(key)) continue;
    appendCanonicalEntries(
      system,
      (value as Record<string, unknown>)[key],
      path === "" ? key : `${path}.${key}`,
      provenanceRef,
      output,
    );
  }
}

/** Builds deterministic, path-resolvable evidence for canonical natal facts only. */
export function buildEvidenceIndex(system: InsightSystem, canonicalResult: unknown): EvidenceIndexEntry[] {
  assertJsonSafe(canonicalResult);
  if (typeof canonicalResult !== "object" || canonicalResult === null || Array.isArray(canonicalResult)) {
    throw new Error("Canonical result must be a JSON object");
  }
  const root = canonicalResult as Record<string, unknown>;
  if (root.system !== system) throw new Error(`Canonical result system mismatch: expected ${system}`);
  const provenanceRef = exactProvenanceRef(root);
  const entries: EvidenceIndexEntry[] = [];
  appendCanonicalEntries(system, root, "", provenanceRef, entries);

  const evidenceIds = new Set<string>();
  for (const entry of entries) {
    if (evidenceIds.has(entry.evidenceId)) throw new Error(`Duplicate evidenceId: ${entry.evidenceId}`);
    evidenceIds.add(entry.evidenceId);
    if (resolveFactPath(root, entry.factPath) !== entry.canonicalIds[0]) {
      throw new Error(`Canonical evidence path mismatch: ${entry.factPath}`);
    }
  }
  return entries.sort((left, right) => (
    left.factPath.localeCompare(right.factPath) || left.canonicalIds[0]!.localeCompare(right.canonicalIds[0]!)
  ));
}
