import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ROUTES } from "../web/src/app/route-manifest.js";

const SITE_ORIGIN = "https://inner.lens.io.vn";
const EXPECTED_HEADERS = `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'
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

describe("Cloudflare static asset cutover", () => {
  it("pins the complete static asset configuration while retaining Worker identity", () => {
    const config = JSON.parse(fs.readFileSync("wrangler.jsonc", "utf8")) as Record<string, unknown>;

    expect(config).toMatchObject({
      name: "inner-lens",
      main: "src/index.ts",
      compatibility_date: "2026-08-24",
      workers_dev: true,
      routes: [{ pattern: "inner.lens.io.vn", custom_domain: true }],
      observability: { enabled: true, head_sampling_rate: 0.1 },
    });
    expect(config.assets).toEqual({
      directory: "./dist-site",
      not_found_handling: "404-page",
      html_handling: "drop-trailing-slash",
      run_worker_first: ["/mcp", "/health"],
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
