import { constants, type Stats } from "node:fs";
import { lstat, mkdir, open, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as React from "react";

import { renderPageDocument } from "../src/app/render-page";
import { ROUTES } from "../src/app/route-manifest";
import { validateRootRelativeAssetUrl } from "../src/lib/asset-url";

// tsx executes the server tree through Node's loader; expose the classic JSX
// runtime it emits for imported TSX modules without changing the client bundle.
Object.assign(globalThis, { React });

const ENTRY_KEY = "src/app/entry-client.tsx";

interface ViteManifestChunk {
  file?: string;
  css?: string[];
  imports?: string[];
  isEntry?: boolean;
  name?: string;
  src?: string;
}

type ViteManifest = Record<string, ViteManifestChunk>;

function rootRelative(asset: string): string {
  return validateRootRelativeAssetUrl(
    asset.startsWith("/") ? asset : `/${asset}`,
  );
}

function assetsFromManifest(manifest: ViteManifest): {
  entryFile: string;
  cssFiles: string[];
} {
  const entry = manifest[ENTRY_KEY];
  if (!entry) {
    throw new Error(`Vite manifest entry "${ENTRY_KEY}" is missing`);
  }
  if (!entry.file) {
    throw new Error(`Vite manifest entry "${ENTRY_KEY}" has no output file`);
  }

  const cssFiles: string[] = [];
  const visited = new Set<string>();

  function collectCss(key: string): void {
    if (visited.has(key)) return;
    visited.add(key);

    const chunk = manifest[key];
    if (!chunk) {
      throw new Error(`Vite manifest import "${key}" is missing`);
    }

    for (const importedKey of chunk.imports ?? []) collectCss(importedKey);
    for (const cssFile of chunk.css ?? []) {
      const href = rootRelative(cssFile);
      if (!cssFiles.includes(href)) cssFiles.push(href);
    }
  }

  collectCss(ENTRY_KEY);

  return { entryFile: rootRelative(entry.file), cssFiles };
}

export function outputFileFor(pathname: string): string {
  if (pathname === "/") return "index.html";

  const canonicalPathname =
    /^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
  if (!canonicalPathname.test(pathname)) {
    throw new Error(`Non-canonical route pathname: ${pathname}`);
  }

  return `${pathname.slice(1)}.html`;
}

export function resolveOutputDestination(
  outDir: string,
  candidate: string,
): string {
  const root = path.resolve(outDir);
  const portableCandidate = candidate.replaceAll("\\", "/");
  const destination = path.resolve(root, portableCandidate);
  const relative = path.relative(root, destination);

  if (
    path.posix.isAbsolute(portableCandidate) ||
    path.win32.isAbsolute(candidate) ||
    relative === "" ||
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(
      `Prerender output escapes the configured root: ${candidate}`,
    );
  }

  return destination;
}

function hasErrorCode(error: unknown, code: string): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    (error as NodeJS.ErrnoException).code === code
  );
}

function assertRealPathContained(realRoot: string, candidate: string): void {
  const relative = path.relative(realRoot, candidate);
  if (
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    throw new Error(
      `Prerender output escapes the configured root: ${candidate}`,
    );
  }
}

async function lstatIfPresent(candidate: string): Promise<Stats | undefined> {
  try {
    return await lstat(candidate);
  } catch (error) {
    if (hasErrorCode(error, "ENOENT")) return undefined;
    throw error;
  }
}

async function prepareOutputRoot(outDir: string): Promise<string> {
  const root = path.resolve(outDir);
  await mkdir(root, { recursive: true });
  const realRoot = await realpath(root);
  const rootInfo = await lstat(realRoot);
  if (!rootInfo.isDirectory()) {
    throw new Error(`Prerender output root is not a directory: ${outDir}`);
  }
  return realRoot;
}

async function resolveSafeOutputDestination(
  realRoot: string,
  candidate: string,
  createParent: boolean,
): Promise<string> {
  const lexicalDestination = resolveOutputDestination(realRoot, candidate);
  const relative = path.relative(realRoot, lexicalDestination);
  const segments = relative.split(path.sep);
  const fileName = segments.pop();
  if (!fileName) {
    throw new Error(`Prerender output has no filename: ${candidate}`);
  }

  let parent = realRoot;
  for (const segment of segments) {
    const next = path.join(parent, segment);
    if (createParent) {
      try {
        await mkdir(next);
      } catch (error) {
        if (!hasErrorCode(error, "EEXIST")) throw error;
      }
    }

    const info = await lstatIfPresent(next);
    if (!info) {
      throw new Error(`Prerender output parent is missing: ${candidate}`);
    }
    if (info.isSymbolicLink()) {
      throw new Error(
        `Prerender output path contains a symbolic link: ${candidate}`,
      );
    }
    if (!info.isDirectory()) {
      throw new Error(
        `Prerender output parent is not a directory: ${candidate}`,
      );
    }

    parent = await realpath(next);
    assertRealPathContained(realRoot, parent);
  }

  const destination = path.join(parent, fileName);
  const destinationInfo = await lstatIfPresent(destination);
  if (destinationInfo?.isSymbolicLink()) {
    throw new Error(
      `Prerender output path contains a symbolic link: ${candidate}`,
    );
  }
  if (destinationInfo && !destinationInfo.isFile()) {
    throw new Error(`Prerender output is not a regular file: ${candidate}`);
  }

  return destination;
}

const NO_FOLLOW = constants.O_NOFOLLOW ?? 0;

async function writeSafeOutput(
  realRoot: string,
  candidate: string,
  contents: string,
): Promise<void> {
  const destination = await resolveSafeOutputDestination(
    realRoot,
    candidate,
    true,
  );
  let file;
  try {
    file = await open(
      destination,
      constants.O_WRONLY |
        constants.O_CREAT |
        constants.O_TRUNC |
        NO_FOLLOW,
      0o666,
    );
  } catch (error) {
    if (hasErrorCode(error, "ELOOP")) {
      throw new Error(
        `Prerender output path contains a symbolic link: ${candidate}`,
      );
    }
    throw error;
  }

  try {
    await file.writeFile(contents, "utf8");
  } finally {
    await file.close();
  }
}

async function statSafeOutput(
  realRoot: string,
  candidate: string,
): Promise<Stats> {
  const destination = await resolveSafeOutputDestination(
    realRoot,
    candidate,
    false,
  );
  let file;
  try {
    file = await open(destination, constants.O_RDONLY | NO_FOLLOW);
  } catch (error) {
    if (hasErrorCode(error, "ELOOP")) {
      throw new Error(
        `Prerender output path contains a symbolic link: ${candidate}`,
      );
    }
    throw error;
  }

  try {
    return await file.stat();
  } finally {
    await file.close();
  }
}

export function escapeHtmlAttribute(value: string): string {
  return value.replace(
    /[&"'<>]/g,
    (character) =>
      ({
        "&": "&amp;",
        '"': "&quot;",
        "'": "&#39;",
        "<": "&lt;",
        ">": "&gt;",
      })[character] ?? character,
  );
}

function renderNotFoundDocument(cssFiles: readonly string[]): string {
  const stylesheets = cssFiles
    .map(
      (cssFile) =>
        `<link rel="stylesheet" href="${escapeHtmlAttribute(cssFile)}"/>`,
    )
    .join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>Page not found — Inner Lens</title><meta name="description" content="The requested Inner Lens page could not be found."/><meta name="theme-color" content="#0B132B"/><link rel="icon" href="/favicon.ico" sizes="any"/><link rel="icon" href="/favicon.svg" type="image/svg+xml"/><link rel="apple-touch-icon" href="/apple-touch-icon.png"/><link rel="manifest" href="/site.webmanifest"/>${stylesheets}</head><body><main class="site-container flex min-h-screen flex-col justify-center gap-6 py-16"><p class="eyebrow">Inner Lens</p><h1 class="font-display text-5xl tracking-tight">Page not found</h1><p class="reading-measure text-lg leading-8 text-muted-foreground">Choose a language to return home.</p><nav aria-label="Language" class="flex flex-wrap gap-4"><a href="/">Tiếng Việt</a><a href="/en">English</a></nav></main></body></html>`;
}

export async function prerenderAll(
  outDir: string,
  manifestPath: string,
): Promise<void> {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as ViteManifest;
  const assets = assetsFromManifest(manifest);
  const routePaths = ROUTES.flatMap((route) => [route.viPath, route.enPath]);
  const outputFiles = routePaths.map(outputFileFor);

  if (new Set(outputFiles).size !== 20) {
    throw new Error(
      `Expected 20 unique prerender outputs, received ${new Set(outputFiles).size}`,
    );
  }
  const realOutDir = await prepareOutputRoot(outDir);

  await Promise.all(
    routePaths.map(async (pathname, index) => {
      const html = renderPageDocument(pathname, assets);
      if (!html) throw new Error(`Cannot prerender unknown route: ${pathname}`);

      await writeSafeOutput(realOutDir, outputFiles[index], html);
    }),
  );

  await writeSafeOutput(
    realOutDir,
    "404.html",
    renderNotFoundDocument(assets.cssFiles),
  );

  await Promise.all(
    outputFiles.map(async (outputFile) => {
      const file = await statSafeOutput(realOutDir, outputFile);
      if (!file.isFile() || file.size === 0) {
        throw new Error(`Prerender output is missing or empty: ${outputFile}`);
      }
    }),
  );
}

const invokedPath = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : undefined;

if (invokedPath === import.meta.url) {
  await prerenderAll(
    path.resolve("dist-site"),
    path.resolve("dist-site/.vite/manifest.json"),
  );
}
