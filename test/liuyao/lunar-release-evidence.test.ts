import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const TAG_COMMIT = "0f3e95d15e31f1a7c7b93d624542649347328a20";
const PACKAGE_GIT_HEAD = "a376ec2b8fd1b3069e24c92801bab8707fccd49d";
const VENDOR_ROOT = "standards/vendor/liuyao/lunar-typescript";

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function gitBlobId(bytes: Buffer): string {
  return createHash("sha1")
    .update(`blob ${bytes.length}\0`)
    .update(bytes)
    .digest("hex");
}

describe("lunar-typescript 1.8.6 release evidence", () => {
  it.each([
    ["Lunar.ts", "91217f0d1e12dab85fd6b785a0b3a96e45fbfabd04982df04a7ff48c3d9f2362", "8d817cf68ad2924b7c6acad6ba297519e89c0576"],
    ["LunarYear.ts", "73d77e580b7944bb956d94cbe5d6a414c24ddc7abf4c07ddb68e4eef185c7314", "b6124bbdb28706c6447688707fb5421f36ccb58d"],
    ["ShouXingUtil.ts", "8e2fe09d364540c67ffe201d157bd99402452f9056b42c5e7e510863ee8f6c44", "d753f56ab7636808df3038325423398e0770e712"],
  ] as const)("proves tag and npm gitHead use byte-identical %s", (filename, expectedSha256, expectedBlobId) => {
    const tagBytes = readFileSync(`${VENDOR_ROOT}/tag-${TAG_COMMIT}/src/lib/${filename}`);
    const packageGitHeadBytes = readFileSync(
      `${VENDOR_ROOT}/npm-githead-${PACKAGE_GIT_HEAD}/src/lib/${filename}`,
    );

    expect(sha256(tagBytes)).toBe(expectedSha256);
    expect(sha256(packageGitHeadBytes)).toBe(expectedSha256);
    expect(gitBlobId(tagBytes)).toBe(expectedBlobId);
    expect(gitBlobId(packageGitHeadBytes)).toBe(expectedBlobId);
    expect(packageGitHeadBytes.equals(tagBytes)).toBe(true);
  });

  it.each([
    ["Lunar.mjs", "4f075d1a52bfba210d5b4be643f6b70674224a7dd17f6340e86c0d76bdd61ae4"],
    ["LunarYear.mjs", "c59e81957731265d530e4a2c5a0fff3552bc721909a0f5cb5ae50d622727d0ef"],
    ["ShouXingUtil.mjs", "ab0524167bfe3c5eef50792efb00b8d15fcced4ae91d0467bd1e517e5bd23f6b"],
  ] as const)("hash-locks npm tarball runtime module %s", (filename, expectedSha256) => {
    expect(sha256(readFileSync(`node_modules/lunar-typescript/dist/lib/${filename}`)))
      .toBe(expectedSha256);
  });
});
