import fs from "node:fs";
import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ROUTES } from "../web/src/app/route-manifest.js";
import {
  canonicalUrls as generatedCanonicalUrls,
  generatePublicMetadata,
  nodeMetadataFileSystem,
  renderSitemap,
} from "../web/scripts/generate-public-metadata.js";

const SITE_ORIGIN = "https://inner.lens.io.vn";
const EXPECTED_HEADERS = `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; manifest-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;

function canonicalUrls(): string[] {
  return ROUTES.flatMap(({ viPath, enPath }) => [viPath, enPath]).map(
    (pathname) => `${SITE_ORIGIN}${pathname}`,
  );
}

function sitemapUrls(contents: string): string[] {
  return [...contents.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

async function withExistingMetadata(
  run: (fixture: {
    publicDir: string;
    robots: Uint8Array;
    sitemap: Uint8Array;
  }) => Promise<void>,
): Promise<void> {
  const publicDir = await mkdtemp(path.join(os.tmpdir(), "inner-lens-metadata-"));
  const robots = Buffer.from("original robots\n");
  const sitemap = Buffer.from("original sitemap\n");
  await Promise.all([
    writeFile(path.join(publicDir, "robots.txt"), robots),
    writeFile(path.join(publicDir, "sitemap.xml"), sitemap),
  ]);

  try {
    await run({ publicDir, robots, sitemap });
  } finally {
    await rm(publicDir, { recursive: true, force: true });
  }
}

async function expectOriginalMetadata(
  publicDir: string,
  robots: Uint8Array,
  sitemap: Uint8Array,
): Promise<void> {
  await expect(readFile(path.join(publicDir, "robots.txt"))).resolves.toEqual(robots);
  await expect(readFile(path.join(publicDir, "sitemap.xml"))).resolves.toEqual(sitemap);
  await expect(readdir(publicDir).then((entries) => entries.sort())).resolves.toEqual([
    "robots.txt",
    "sitemap.xml",
  ]);
}

describe("Cloudflare static asset cutover", () => {
  it("pins the complete static asset configuration while retaining Worker identity", () => {
    const config = JSON.parse(fs.readFileSync("wrangler.jsonc", "utf8")) as Record<string, unknown>;

    expect(config).toMatchObject({
      name: "inner-lens",
      main: "src/index.ts",
      compatibility_date: "2026-05-03",
      workers_dev: true,
      routes: [{ pattern: "inner.lens.io.vn", custom_domain: true }],
      observability: { enabled: true, head_sampling_rate: 0.1 },
    });
    expect(config.assets).toEqual({
      directory: "./dist-site",
      not_found_handling: "404-page",
      html_handling: "drop-trailing-slash",
      run_worker_first: ["/mcp", "/health", "/.well-known/openai-apps-challenge"],
    });
  });

  it("contains all canonical route files and the custom not-found page", () => {
    for (const file of [
      "index.html",
      "en.html",
      "bazi.html",
      "en/bazi.html",
      "privacy.html",
      "en/privacy.html",
      "404.html",
    ]) {
      expect(fs.existsSync(path.resolve("dist-site", file)), file).toBe(true);
    }
  });

  it("publishes the approved security and immutable-cache headers", () => {
    const sourceHeaders = fs.readFileSync("web/public/_headers", "utf8");
    const builtHeaders = fs.readFileSync("dist-site/_headers", "utf8");

    expect(sourceHeaders).toBe(EXPECTED_HEADERS);
    expect(builtHeaders).toBe(EXPECTED_HEADERS);
    expect(sourceHeaders).toContain("Content-Security-Policy: default-src 'none'");
    expect(sourceHeaders).toContain("frame-ancestors 'none'");
  });

  it("generates robots and exactly 20 sitemap URLs from the route registry", () => {
    const expectedUrls = canonicalUrls();
    const sourceRobots = fs.readFileSync("web/public/robots.txt", "utf8");
    const builtRobots = fs.readFileSync("dist-site/robots.txt", "utf8");
    const sourceSitemap = fs.readFileSync("web/public/sitemap.xml", "utf8");
    const builtSitemap = fs.readFileSync("dist-site/sitemap.xml", "utf8");

    expect(expectedUrls).toHaveLength(20);
    expect(new Set(expectedUrls)).toHaveLength(20);
    expect(sourceRobots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
    expect(builtRobots).toBe(sourceRobots);
    expect(sitemapUrls(sourceSitemap)).toEqual(expectedUrls);
    expect(sitemapUrls(builtSitemap)).toEqual(expectedUrls);
  });

  it("XML-escapes every sitemap location while preserving a valid document shape", () => {
    const urls = generatedCanonicalUrls();
    urls[3] = `${SITE_ORIGIN}/en/about?first=one&second=<two>`;

    const sitemap = renderSitemap(urls);

    expect(sitemap).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n/);
    expect(sitemap).toContain(
      "<loc>https://inner.lens.io.vn/en/about?first=one&amp;second=&lt;two&gt;</loc>",
    );
    expect(sitemap).not.toContain("first=one&second=<two>");
    expect(sitemap.match(/<url>/g)).toHaveLength(20);
    expect(sitemap.match(/<\/url>/g)).toHaveLength(20);
    expect(sitemap.endsWith("</urlset>\n")).toBe(true);
  });

  it("does not touch existing metadata when route validation fails", async () => {
    await withExistingMetadata(async ({ publicDir, robots, sitemap }) => {
      await expect(
        generatePublicMetadata(publicDir, {
          urls: generatedCanonicalUrls().slice(0, 19),
        }),
      ).rejects.toThrow("Expected 20 unique canonical URLs");

      await expectOriginalMetadata(publicDir, robots, sitemap);
    });
  });

  it("does not touch existing metadata when a staged write fails", async () => {
    await withExistingMetadata(async ({ publicDir, robots, sitemap }) => {
      const stagedWriteFailure = new Error("injected staged write failure");
      const fileSystem = {
        ...nodeMetadataFileSystem,
        async writeFile(filePath: string, contents: string | Uint8Array) {
          if (filePath.includes("sitemap.xml") && filePath.includes(".staged-")) {
            throw stagedWriteFailure;
          }
          await nodeMetadataFileSystem.writeFile(filePath, contents);
        },
      };

      await expect(
        generatePublicMetadata(publicDir, { fileSystem }),
      ).rejects.toBe(stagedWriteFailure);
      await expectOriginalMetadata(publicDir, robots, sitemap);
    });
  });

  it("rolls back the first replacement when the second rename fails", async () => {
    await withExistingMetadata(async ({ publicDir, robots, sitemap }) => {
      const secondRenameFailure = new Error("injected second rename failure");
      let injected = false;
      const fileSystem = {
        ...nodeMetadataFileSystem,
        async rename(from: string, to: string) {
          if (
            !injected &&
            from.includes(".staged-") &&
            path.basename(to) === "sitemap.xml"
          ) {
            injected = true;
            throw secondRenameFailure;
          }
          await nodeMetadataFileSystem.rename(from, to);
        },
      };

      await expect(
        generatePublicMetadata(publicDir, { fileSystem }),
      ).rejects.toBe(secondRenameFailure);
      await expectOriginalMetadata(publicDir, robots, sitemap);
    });
  });

  it("removes the string-rendered site from the Worker boundary", () => {
    const worker = fs.readFileSync("src/index.ts", "utf8");

    expect(worker).not.toMatch(/publicSiteResponse|\.\/site\//);
    expect(fs.existsSync("src/site")).toBe(false);
    expect(fs.existsSync("test/public-site.test.ts")).toBe(false);
  });

  it("keeps frontend dependencies out of Worker domain modules", () => {
    const workerRoots = [
      "src/calculators",
      "src/core",
      "src/tools",
      "src/time",
      "src/interpretation",
      "src/presentation",
    ];
    const files = workerRoots.flatMap((root) =>
      fs
        .readdirSync(root, { recursive: true })
        .filter((name) => String(name).endsWith(".ts"))
        .map((name) => path.join(root, String(name))),
    );

    for (const file of files) {
      expect(fs.readFileSync(file, "utf8"), file).not.toMatch(
        /from ["'](?:react|vite|@\/|\.\.\/web)/,
      );
    }
  });
});
