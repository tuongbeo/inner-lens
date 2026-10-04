import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import {
  escapeHtmlAttribute,
  outputFileFor,
  prerenderAll,
  resolveOutputDestination,
} from "../scripts/prerender";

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

async function makeFixture(
  entryFile = "assets/entry-client-abc123.js",
  cssFiles: readonly string[] = ["assets/site-def456.css"],
): Promise<{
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
        file: entryFile,
        name: "entry-client",
        src: "src/app/entry-client.tsx",
        isEntry: true,
        css: cssFiles,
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
  it("escapes fallback-document attribute values defensively", () => {
    expect(escapeHtmlAttribute('/assets/x\"><script>&\'')).toBe(
      "/assets/x&quot;&gt;&lt;script&gt;&amp;&#39;",
    );
  });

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

  it.each(["/safe/../../outside", "/safe\\..\\..\\outside"])(
    "rejects a non-canonical route pathname before deriving an output file: %s",
    (pathname) => {
      expect(() => outputFileFor(pathname)).toThrow(
        `Non-canonical route pathname: ${pathname}`,
      );
    },
  );

  it("keeps every output destination inside the configured root", () => {
    const root = path.join(tmpdir(), "inner-lens-output-root");

    expect(resolveOutputDestination(root, "index.html")).toBe(
      path.join(root, "index.html"),
    );
    expect(resolveOutputDestination(root, "en/privacy.html")).toBe(
      path.join(root, "en/privacy.html"),
    );
    expect(() => resolveOutputDestination(root, "../../outside.html")).toThrow(
      "Prerender output escapes the configured root",
    );
    expect(() =>
      resolveOutputDestination(root, "..\\..\\outside.html"),
    ).toThrow("Prerender output escapes the configured root");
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

  it.each([
    "/\\evil.example/a.css",
    "/\n/evil.example/a.css",
    "//evil.example/a.css",
    '/assets/x\"><script>',
    "/assets/%2e/a.css",
    "/assets/%2E/a.css",
    "/assets/.%2e/a.css",
    "/assets/%2e./a.css",
    "https://evil.example/a.css",
  ])(
    "rejects an unsafe stylesheet from the Vite manifest: %s",
    async (asset) => {
      const { outDir, manifestPath } = await makeFixture(
        "assets/entry-client-abc123.js",
        [asset],
      );

      await expect(prerenderAll(outDir, manifestPath)).rejects.toThrow(
        "Document assets must use root-relative URLs",
      );
    },
  );

  it("rejects an unsafe entry script from the Vite manifest", async () => {
    const { outDir, manifestPath } = await makeFixture(
      "//evil.example/entry.js",
    );

    await expect(prerenderAll(outDir, manifestPath)).rejects.toThrow(
      "Document assets must use root-relative URLs",
    );
  });

  it("does not follow a pre-existing parent-directory symlink", async () => {
    const { outDir, manifestPath } = await makeFixture();
    const outside = path.join(path.dirname(outDir), "outside-parent");
    await mkdir(outDir, { recursive: true });
    await mkdir(outside, { recursive: true });
    await symlink(outside, path.join(outDir, "en"), "dir");

    await expect(prerenderAll(outDir, manifestPath)).rejects.toThrow(
      "Prerender output path contains a symbolic link",
    );
    expect(await readdir(outside)).toEqual([]);
  });

  it("does not follow a pre-existing final-file symlink", async () => {
    const { outDir, manifestPath } = await makeFixture();
    const outside = path.join(path.dirname(outDir), "outside-file");
    await mkdir(path.join(outDir, "en"), { recursive: true });
    await mkdir(outside, { recursive: true });
    await symlink(
      path.join(outside, "privacy.html"),
      path.join(outDir, "en/privacy.html"),
      "file",
    );

    await expect(prerenderAll(outDir, manifestPath)).rejects.toThrow(
      "Prerender output path contains a symbolic link",
    );
    expect(await readdir(outside)).toEqual([]);
  });

  it("writes canonical outputs through a pre-existing ordinary directory", async () => {
    const { outDir, manifestPath } = await makeFixture();
    await mkdir(path.join(outDir, "en"), { recursive: true });

    await prerenderAll(outDir, manifestPath);

    const privacy = await readFile(path.join(outDir, "en/privacy.html"), "utf8");
    expect(privacy).toContain(
      '<link rel="canonical" href="https://inner.lens.io.vn/en/privacy"/>',
    );
  });
});
