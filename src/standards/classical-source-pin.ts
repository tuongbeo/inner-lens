/// <reference types="node" />

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export type FetchLike = (url: string) => Promise<{ status: number; text(): Promise<string> }>;

export interface PinClassicPageOptions {
  title: string;
  slug: string;
  outDir: string;
  fetch: FetchLike;
  sleep: (ms: number) => Promise<void>;
  maxRetries?: number;
}

export interface PinnedPage {
  revid: number;
  sha256: string;
  /** Path relative to `outDir`. */
  path: string;
}

const API = "https://zh.wikisource.org/w/api.php";
const DEFAULT_MAX_RETRIES = 5;

const sha256 = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");
const sanitizeTitle = (title: string): string => title.replace(/[\\/:*?"<>|\s]+/g, "_");

async function fetchWithBackoff(url: string, opts: PinClassicPageOptions): Promise<string> {
  const maxRetries = opts.maxRetries ?? DEFAULT_MAX_RETRIES;
  for (let attempt = 0; ; attempt += 1) {
    const response = await opts.fetch(url);
    if (response.status === 200) return response.text();
    if (response.status !== 429) throw new Error(`Wikisource request for ${opts.title} failed with HTTP ${response.status}`);
    if (attempt >= maxRetries) {
      throw new Error(`Wikisource request for ${opts.title} still rate limited (HTTP 429) after ${maxRetries} retries`);
    }
    await opts.sleep(Math.min(2 ** attempt * 1000, 30000));
  }
}

function parseRevision(body: string, title: string): { revid: number; content: string } {
  const page = (JSON.parse(body) as {
    query?: { pages?: Array<{ missing?: boolean; revisions?: Array<{ revid?: number; slots?: { main?: { content?: string } } }> }> };
  }).query?.pages?.[0];
  const revision = page?.revisions?.[0];
  const content = revision?.slots?.main?.content;
  if (page?.missing || typeof revision?.revid !== "number" || typeof content !== "string") {
    throw new Error(`Wikisource page ${title} has no readable current revision`);
  }
  return { revid: revision.revid, content };
}

/** Pin the current Wikisource revision of `title`; writes only after the whole fetch succeeded. */
export async function pinClassicPage(opts: PinClassicPageOptions): Promise<PinnedPage> {
  const params = new URLSearchParams({
    action: "query",
    prop: "revisions",
    rvprop: "ids|content",
    rvslots: "main",
    titles: opts.title,
    format: "json",
    formatversion: "2",
  });
  const { revid, content } = parseRevision(await fetchWithBackoff(`${API}?${params}`, opts), opts.title);
  const hash = sha256(content);
  const fileName = `${sanitizeTitle(opts.title)}.txt`;
  const relativePath = join(opts.slug, String(revid), fileName);

  mkdirSync(opts.outDir, { recursive: true });
  const staging = mkdtempSync(join(opts.outDir, ".pin-"));
  try {
    writeFileSync(join(staging, fileName), content, "utf8");
    writeFileSync(
      join(staging, "manifest.json"),
      `${JSON.stringify({ title: opts.title, slug: opts.slug, revid, sha256: hash, file: fileName }, null, 2)}\n`,
      "utf8",
    );
    const finalDir = join(opts.outDir, opts.slug, String(revid));
    mkdirSync(dirname(finalDir), { recursive: true });
    rmSync(finalDir, { recursive: true, force: true });
    renameSync(staging, finalDir);
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }
  return { revid, sha256: hash, path: relativePath };
}

export function verifyPinnedSource(
  rootDir: string,
  record: { pinnedFiles: readonly { path: string; sha256: string }[] },
): void {
  for (const pinned of record.pinnedFiles) {
    const file = join(rootDir, pinned.path);
    if (!existsSync(file)) throw new Error(`Pinned file missing: ${pinned.path}`);
    const actual = sha256(readFileSync(file, "utf8"));
    if (actual !== pinned.sha256) {
      throw new Error(`Pinned file hash mismatch for ${pinned.path}: expected ${pinned.sha256}, got ${actual}`);
    }
  }
}
