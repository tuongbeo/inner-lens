import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";

import {
  assertOwnerAttestedSourcesMatchAttestations,
  assertPrivateOwnerAttestations,
  loadPrivateOwnerAttestations,
  type OwnerAttestedSourceCandidate,
} from "../src/standards/private-owner-attestation.js";

type RegisteredSource = OwnerAttestedSourceCandidate;

function loadRegisteredSources(rootDir: string): RegisteredSource[] {
  const register = parse(
    readFileSync(resolve(rootDir, "standards", "sources", "source-register.yaml"), "utf8"),
  ) as { sources: RegisteredSource[] };
  return register.sources.map(({ sourceId, repository, revision, reviewStatus, attestationIds }) => ({
    sourceId,
    repository,
    revision,
    reviewStatus,
    attestationIds,
  }));
}

export function checkPrivateOwnerAttestations(rootDir: string): void {
  const attestations = loadPrivateOwnerAttestations(rootDir);
  const sources = loadRegisteredSources(rootDir);
  assertPrivateOwnerAttestations(attestations, sources);
  assertOwnerAttestedSourcesMatchAttestations(attestations, sources);
  console.log(`Private owner attestations: ${attestations.length}`);
  for (const { sourceId } of [...attestations].sort((a, b) => a.sourceId.localeCompare(b.sourceId))) {
    console.log(`  - ${sourceId}`);
  }
}

const isMainModule = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  try {
    checkPrivateOwnerAttestations(process.cwd());
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
