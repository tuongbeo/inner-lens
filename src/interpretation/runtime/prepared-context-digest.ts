import { assertJsonSafe } from "./json-path.js";

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(Object.keys(value as Record<string, unknown>)
    .sort()
    .map((key) => [key, stableValue((value as Record<string, unknown>)[key])]));
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Stable identity for the complete authoritative preparation context, excluding this digest itself. */
export async function preparedContextDigest(value: unknown): Promise<string> {
  assertJsonSafe(value);
  const normalized = JSON.stringify(stableValue(value));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return `sha256:${hex(new Uint8Array(digest))}`;
}
