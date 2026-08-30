import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { outputFileFor, prerenderAll } from "../scripts/prerender";

const EXPECTED_OUTPUTS = [
  "index.html",
  "en.html",
  "about.html",
  "en/about.html",
  "bazi.html",
  "en/bazi.html",
  "ziwei.html",
  "en/ziwei.html",
  "liuyao.html",
  "en/liuyao.html",
  "how-it-works.html",
  "en/how-it-works.html",
  "methodology.html",
  "en/methodology.html",
  "privacy.html",
  "en/privacy.html",
  "terms.html",
  "en/terms.html",
  "support.html",
  "en/support.html",
] as const;

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

async function makeFixture(): Promise<{
  outDir: string;
  manifestPath: string;
}> {
  const directory = await mkdtemp(path.join(tmpdir(), "inner-lens-prerender-"));
  temporaryDirectories.push(directory);
  const outDir = path.join(directory, "dist-site");
  const manifestPath = path.join(directory, "manifest.json");

  await writeFile(
    manifestPath,
    JSON.stringify({
      "src/app/entry-client.tsx": {
        file: "assets/entry-client-abc123.js",
        name: "entry-client",
        src: "src/app/entry-client.tsx",
        isEntry: true,
        css: ["assets/site-def456.css"],
      },
    }),
  );

  return { outDir, manifestPath };
}

async function listHtmlFiles(directory: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(path.join(directory, prefix), {
    withFileTypes: true,
  });
  const files: string[] = [];

  for (const entry of entries) {
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listHtmlFiles(directory, relative)));
    } else if (entry.name.endsWith(".html")) {
      files.push(relative);
    }
  }

  return files.sort();
}

describe("static route prerendering", () => {
  it("maps every canonical route to the exact flat HTML contract", () => {
    const paths = [
      "/",
      "/en",
      "/about",
      "/en/about",
      "/bazi",
      "/en/bazi",
      "/ziwei",
      "/en/ziwei",
      "/liuyao",
      "/en/liuyao",
      "/how-it-works",
      "/en/how-it-works",
      "/methodology",
      "/en/methodology",
      "/privacy",
      "/en/privacy",
      "/terms",
      "/en/terms",
      "/support",
      "/en/support",
    ] as const;

    expect(paths.map(outputFileFor)).toEqual(EXPECTED_OUTPUTS);
    expect(new Set(paths.map(outputFileFor))).toHaveLength(20);
    expect(paths.map(outputFileFor).some((file) => file.includes("/.html"))).toBe(
      false,
    );
  });

  it("writes 20 complete route documents plus a neutral 404", async () => {
    const { outDir, manifestPath } = await makeFixture();

    await prerenderAll(outDir, manifestPath);

    expect(await listHtmlFiles(outDir)).toEqual(
      [...EXPECTED_OUTPUTS, "404.html"].sort(),
    );

    const home = await readFile(path.join(outDir, "index.html"), "utf8");
    expect(home).toContain('<html lang="vi">');
    expect(home).toContain("Nhìn vào bên trong, với dữ liệu rõ ràng hơn.");
    expect(home).toContain(
      '<link rel="canonical" href="https://inner.lens.io.vn/"/>',
    );
    expect(home).toContain(
      '<script type="module" src="/assets/entry-client-abc123.js"></script>',
    );

    const englishPrivacy = await readFile(
      path.join(outDir, "en/privacy.html"),
      "utf8",
    );
    expect(englishPrivacy).toContain('<html lang="en">');
    expect(englishPrivacy).toContain("Data Inner Lens may process");
    expect(englishPrivacy).toContain(
      '<link rel="stylesheet" href="/assets/site-def456.css"/>',
    );
    expect(englishPrivacy).toContain(
      '<link rel="canonical" href="https://inner.lens.io.vn/en/privacy"/>',
    );

    const notFound = await readFile(path.join(outDir, "404.html"), "utf8");
    expect(notFound).toMatch(/^<!doctype html><html lang="en">/);
    expect(notFound).toContain("Page not found");
    expect(notFound).toContain('<a href="/">Tiếng Việt</a>');
    expect(notFound).toContain('<a href="/en">English</a>');
    expect(notFound).not.toContain("<script");
  });

  it("fails clearly when the deterministic Vite entry is missing", async () => {
    const { outDir, manifestPath } = await makeFixture();
    await writeFile(manifestPath, JSON.stringify({}));

    await expect(prerenderAll(outDir, manifestPath)).rejects.toThrow(
      'Vite manifest entry "src/app/entry-client.tsx" is missing',
    );
  });
});
