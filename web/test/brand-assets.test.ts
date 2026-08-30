import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const publicDir = path.resolve("web/public");
const sha256 = (file: string) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const pngSize = (file: string) => {
  const data = fs.readFileSync(file);
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
};

const expectedMasters = [
  "brand/master/inner-lens-horizontal-no-tagline.svg",
  "brand/master/inner-lens-icon-color.svg",
  "brand/master/inner-lens-icon-primary.svg",
  "brand/master/inner-lens-icon-reverse.svg",
];

const expectedAssetMappings = [
  ["01-master/inner-lens-horizontal-no-tagline.svg", "brand/master/inner-lens-horizontal-no-tagline.svg"],
  ["01-master/inner-lens-icon-color.svg", "brand/master/inner-lens-icon-color.svg"],
  ["01-master/inner-lens-icon-primary.svg", "brand/master/inner-lens-icon-primary.svg"],
  ["01-master/inner-lens-icon-reverse.svg", "brand/master/inner-lens-icon-reverse.svg"],
  ["02-web/favicon.svg", "favicon.svg"],
  ["02-web/favicon.ico", "favicon.ico"],
  ["02-web/favicon-32x32.png", "favicon-32x32.png"],
  ["02-web/apple-touch-icon.png", "apple-touch-icon.png"],
  ["02-web/icon-192.png", "icon-192.png"],
  ["02-web/icon-512.png", "icon-512.png"],
  ["02-web/maskable-192.png", "maskable-192.png"],
  ["02-web/maskable-512.png", "maskable-512.png"],
  ["02-web/site.webmanifest", "site.webmanifest"],
  ["04-social/open-graph-1200x630.png", "open-graph-vi-1200x630.png"],
  ["05-guidelines/README.md", "brand/provenance/README.md"],
  ["05-guidelines/SHA256SUMS.txt", "brand/provenance/SHA256SUMS.txt"],
];

const checksumManifestSource = "05-guidelines/SHA256SUMS.txt";
const checksumManifestDigest = "94e63b6582c390ab5fb8948a1637829ab6bc900d352e218a31ee8fd89cb77c44";

const mappedAssets = () => {
  const manifest = fs.readFileSync(path.join(publicDir, "brand/provenance/ASSET-MAP.md"), "utf8");
  return [...manifest.matchAll(/\| `([^`]+)` \| `([^`]+)` \| `([a-f0-9]{64})` \|/gu)].map(([, source, destination, digest]) => ({
    source,
    destination,
    digest,
  }));
};

const sourceDigests = () => new Map(
  fs.readFileSync(path.join(publicDir, "brand/provenance/SHA256SUMS.txt"), "utf8")
    .split("\n")
    .flatMap((line) => {
      const match = line.match(/^([a-f0-9]{64})  (.+)$/u);
      return match ? [[match[2], match[1]] as const] : [];
    }),
);

const mtimeNs = (file: string) => fs.statSync(file, { bigint: true }).mtimeNs;

describe("brand assets v2", () => {
  it("ships the approved no-tagline and icon masters", () => {
    for (const master of expectedMasters) expect(fs.existsSync(path.join(publicDir, master))).toBe(true);
    expect(fs.readFileSync(path.join(publicDir, "brand/master/inner-lens-horizontal-no-tagline.svg"), "utf8")).toContain("INNER LENS");
    expect(fs.readFileSync(path.join(publicDir, "brand/master/inner-lens-icon-color.svg"), "utf8")).not.toContain("DẤU HIỆU BẢN THÂN");
  });

  it("preserves every approved source byte-for-byte against the archive checksum manifest", () => {
    const documentedAssets = mappedAssets();
    expect(documentedAssets.map(({ source, destination }) => [source, destination])).toEqual(expectedAssetMappings);

    const checksums = sourceDigests();
    for (const [source, destination] of expectedAssetMappings) {
      const expectedDigest = source === checksumManifestSource ? checksumManifestDigest : checksums.get(source);
      expect(expectedDigest).toMatch(/^[a-f0-9]{64}$/u);
      expect(sha256(path.join(publicDir, destination))).toBe(expectedDigest);
      expect(documentedAssets.find((asset) => asset.source === source)?.digest).toBe(expectedDigest);
    }
  });

  it("reproduces locale-safe social derivatives without changing approved masters or committed outputs on import", async () => {
    const masterDigestsBefore = expectedMasters.map((master) => sha256(path.join(publicDir, master)));
    const committedSource = path.join(publicDir, "brand/generated/open-graph-en.svg");
    const committedOutput = path.join(publicDir, "brand/generated/open-graph-en-1200x630.png");
    const committedContentsBefore = [fs.readFileSync(committedSource), fs.readFileSync(committedOutput)];
    const committedMtimesBefore = [mtimeNs(committedSource), mtimeNs(committedOutput)];
    const scriptUrl = pathToFileURL(path.resolve("web/scripts/export-social-assets.mjs")).href;
    const { exportSocialAssets } = await import(`${scriptUrl}?test=${Date.now()}`);

    expect([fs.readFileSync(committedSource), fs.readFileSync(committedOutput)]).toEqual(committedContentsBefore);
    expect([mtimeNs(committedSource), mtimeNs(committedOutput)]).toEqual(committedMtimesBefore);

    const temporaryDirectory = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "inner-lens-social-"));
    const generatedSource = path.join(temporaryDirectory, "open-graph-en.svg");
    const generatedOutput = path.join(temporaryDirectory, "open-graph-en-1200x630.png");
    try {
      await exportSocialAssets({ source: generatedSource, output: generatedOutput });
      expect(fs.readFileSync(generatedSource)).toEqual(committedContentsBefore[0]);
      expect(fs.readFileSync(generatedOutput)).toEqual(committedContentsBefore[1]);
    } finally {
      fs.rmSync(temporaryDirectory, { recursive: true, force: true });
    }

    expect(expectedMasters.map((master) => sha256(path.join(publicDir, master)))).toEqual(masterDigestsBefore);
    const englishSource = committedContentsBefore[0].toString("utf8");
    for (const forbidden of ["DẤU HIỆU BẢN THÂN", "Bát Tự", "Tử Vi", "Lục Hào"]) {
      expect(englishSource).not.toContain(forbidden);
    }
    expect(pngSize(path.join(publicDir, "open-graph-vi-1200x630.png"))).toEqual({ width: 1200, height: 630 });
    expect(pngSize(path.join(publicDir, "brand/generated/open-graph-en-1200x630.png"))).toEqual({ width: 1200, height: 630 });
    expect(sha256(path.join(publicDir, "open-graph-vi-1200x630.png"))).not.toBe(sha256(path.join(publicDir, "brand/generated/open-graph-en-1200x630.png")));
  });
});
