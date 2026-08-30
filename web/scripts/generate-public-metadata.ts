import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { ROUTES } from "../src/app/route-manifest";

export const SITE_ORIGIN = "https://inner.lens.io.vn";

export function canonicalUrls(): string[] {
  const urls = ROUTES.flatMap(({ viPath, enPath }) => [viPath, enPath]).map(
    (pathname) => `${SITE_ORIGIN}${pathname}`,
  );

  if (urls.length !== 20 || new Set(urls).size !== 20) {
    throw new Error(`Expected 20 unique canonical URLs, received ${new Set(urls).size}`);
  }

  return urls;
}

export function renderRobots(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

export function renderSitemap(): string {
  const entries = canonicalUrls()
    .map((url) => `  <url><loc>${url}</loc></url>`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export async function generatePublicMetadata(publicDir: string): Promise<void> {
  await mkdir(publicDir, { recursive: true });
  await Promise.all([
    writeFile(path.join(publicDir, "robots.txt"), renderRobots(), "utf8"),
    writeFile(path.join(publicDir, "sitemap.xml"), renderSitemap(), "utf8"),
  ]);
}

const invokedPath = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : undefined;

if (invokedPath === import.meta.url) {
  await generatePublicMetadata(path.resolve("web/public"));
}
