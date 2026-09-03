import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";

import {
  assertPrivateOwnerAttestations,
  loadPrivateOwnerAttestations,
} from "../src/standards/private-owner-attestation.js";

function loadAttestedSourceRefs(rootDir: string): Array<{ sourceId: string; revision: string }> {
  const register = parse(
    readFileSync(resolve(rootDir, "standards", "sources", "source-register.yaml"), "utf8"),
  ) as { sources: Array<{ sourceId: string; revision: string }> };
  return register.sources.map(({ sourceId, revision }) => ({ sourceId, revision }));
}

export function checkPrivateOwnerAttestations(rootDir: string): void {
  const attestations = loadPrivateOwnerAttestations(rootDir);
  assertPrivateOwnerAttestations(attestations, loadAttestedSourceRefs(rootDir));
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
