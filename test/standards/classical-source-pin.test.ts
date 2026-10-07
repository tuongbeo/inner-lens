import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pinClassicPage, verifyPinnedSource, type FetchLike } from "../../src/standards/classical-source-pin.js";

const sha = (text: string) => createHash("sha256").update(text).digest("hex");

function apiBody(revid: number, content: string): string {
  return JSON.stringify({
    query: { pages: [{ title: "子平真詮", revisions: [{ revid, slots: { main: { content } } }] }] },
  });
}

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "pin-classic-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("pinClassicPage", () => {
  it("retries on 429 with increasing backoff, then writes the pinned file and manifest", async () => {
    const statuses = [429, 429, 200];
    const fetch: FetchLike = vi.fn(async () => {
      const status = statuses.shift()!;
      return { status, text: async () => (status === 200 ? apiBody(12345, "原文內容") : "slow down") };
    });
    const sleep = vi.fn(async () => {});

    const result = await pinClassicPage({ title: "子平真詮/卷一", slug: "ziping", outDir: dir, fetch, sleep });

    expect(sleep.mock.calls.map((call) => call[0])).toEqual([1000, 2000]);
    expect(result.revid).toBe(12345);
    expect(result.sha256).toBe(sha("原文內容"));
    expect(result.path).toBe(join("ziping", "12345", "子平真詮_卷一.txt"));
    expect(readFileSync(join(dir, result.path), "utf8")).toBe("原文內容");
    const manifest = JSON.parse(readFileSync(join(dir, "ziping", "12345", "manifest.json"), "utf8"));
    expect(manifest).toMatchObject({ title: "子平真詮/卷一", revid: 12345, sha256: result.sha256 });
  });

  it("writes nothing under outDir/<slug> when every attempt is rate limited", async () => {
    const fetch: FetchLike = async () => ({ status: 429, text: async () => "no" });
    const sleep = vi.fn(async () => {});
    await expect(
      pinClassicPage({ title: "X", slug: "never", outDir: dir, fetch, sleep, maxRetries: 3 }),
    ).rejects.toThrow(/429/);
    expect(existsSync(join(dir, "never"))).toBe(false);
    expect(sleep).toHaveBeenCalledTimes(3);
  });
});

describe("verifyPinnedSource", () => {
  it("accepts matching files and rejects a wrong hash or a missing file", () => {
    mkdirSync(join(dir, "a"), { recursive: true });
    writeFileSync(join(dir, "a", "f.txt"), "hello");
    expect(() => verifyPinnedSource(dir, { pinnedFiles: [{ path: "a/f.txt", sha256: sha("hello") }] })).not.toThrow();
    expect(() => verifyPinnedSource(dir, { pinnedFiles: [{ path: "a/f.txt", sha256: sha("other") }] })).toThrow(/hash/i);
    expect(() => verifyPinnedSource(dir, { pinnedFiles: [{ path: "a/missing.txt", sha256: sha("x") }] })).toThrow(/missing/i);
  });
});
