import { assertJsonSafe } from "./json-path.js";

const PRESENTATION_PROPERTIES = new Set(["display", "overview", "presentation", "viewModel"]);

function canonicalJson(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (typeof value !== "object" || value === null) return value;

  const output: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    if (PRESENTATION_PROPERTIES.has(key)) continue;
    output[key] = canonicalJson((value as Record<string, unknown>)[key]);
  }
  return output;
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Returns a stable SHA-256 digest over canonical JSON, excluding presentation extras. */
export async function calculationDigest(value: unknown): Promise<string> {
  assertJsonSafe(value);
  const normalized = JSON.stringify(canonicalJson(value));
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return `sha256:${hex(new Uint8Array(digest))}`;
}
