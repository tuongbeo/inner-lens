import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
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

const expectedArchiveSources = [
  "01-master/inner-lens-horizontal-no-tagline.svg",
  "01-master/inner-lens-icon-color.svg",
  "01-master/inner-lens-icon-primary.svg",
  "01-master/inner-lens-icon-reverse.svg",
  "02-web/favicon.svg",
  "02-web/favicon.ico",
  "02-web/favicon-32x32.png",
  "02-web/apple-touch-icon.png",
  "02-web/icon-192.png",
  "02-web/icon-512.png",
  "02-web/maskable-192.png",
  "02-web/maskable-512.png",
  "02-web/site.webmanifest",
  "04-social/open-graph-1200x630.png",
  "05-guidelines/README.md",
  "05-guidelines/SHA256SUMS.txt",
];

const mappedAssets = () => {
  const manifest = fs.readFileSync(path.join(publicDir, "brand/provenance/ASSET-MAP.md"), "utf8");
  return [...manifest.matchAll(/\| `([^`]+)` \| `([^`]+)` \| `([a-f0-9]{64})` \|/gu)].map(([, source, destination, digest]) => ({
    source,
    destination,
    digest,
  }));
};

describe("brand assets v2", () => {
  it("ships the approved no-tagline and icon masters", () => {
    for (const master of expectedMasters) expect(fs.existsSync(path.join(publicDir, master))).toBe(true);
    expect(fs.readFileSync(path.join(publicDir, "brand/master/inner-lens-horizontal-no-tagline.svg"), "utf8")).toContain("INNER LENS");
    expect(fs.readFileSync(path.join(publicDir, "brand/master/inner-lens-icon-color.svg"), "utf8")).not.toContain("DẤU HIỆU BẢN THÂN");
  });

  it("preserves every approved source byte-for-byte at its provenance-mapped destination", () => {
    const assets = mappedAssets();
    expect(assets.map(({ source }) => source)).toEqual(expectedArchiveSources);
    for (const { destination, digest } of assets) {
      expect(sha256(path.join(publicDir, destination))).toBe(digest);
    }
  });

  it("exports separate 1200x630 locale-safe social images", () => {
    const englishSource = fs.readFileSync(path.join(publicDir, "brand/generated/open-graph-en.svg"), "utf8");
    for (const forbidden of ["DẤU HIỆU BẢN THÂN", "Bát Tự", "Tử Vi", "Lục Hào"]) {
      expect(englishSource).not.toContain(forbidden);
    }
    expect(pngSize(path.join(publicDir, "open-graph-vi-1200x630.png"))).toEqual({ width: 1200, height: 630 });
    expect(pngSize(path.join(publicDir, "brand/generated/open-graph-en-1200x630.png"))).toEqual({ width: 1200, height: 630 });
    expect(sha256(path.join(publicDir, "open-graph-vi-1200x630.png"))).not.toBe(sha256(path.join(publicDir, "brand/generated/open-graph-en-1200x630.png")));
  });
});
