import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { LunarUtil } from "lunar-typescript";
import { describe, expect, it } from "vitest";

import { baziStaticTables } from "../../src/calculators/bazi/static-tables.js";

const TAG_COMMIT = "0f3e95d15e31f1a7c7b93d624542649347328a20";
const PACKAGE_GIT_HEAD = "a376ec2b8fd1b3069e24c92801bab8707fccd49d";
const VENDOR_ROOT = "standards/vendor/liuyao/lunar-typescript";

const BRANCH_LABELS = {
  "common.branch.zi": "子", "common.branch.chou": "丑", "common.branch.yin": "寅",
  "common.branch.mao": "卯", "common.branch.chen": "辰", "common.branch.si": "巳",
  "common.branch.wu": "午", "common.branch.wei": "未", "common.branch.shen": "申",
  "common.branch.you": "酉", "common.branch.xu": "戌", "common.branch.hai": "亥",
} as const;

const STEM_IDS = {
  "甲": "common.stem.jia", "乙": "common.stem.yi", "丙": "common.stem.bing",
  "丁": "common.stem.ding", "戊": "common.stem.wu", "己": "common.stem.ji",
  "庚": "common.stem.geng", "辛": "common.stem.xin", "壬": "common.stem.ren",
  "癸": "common.stem.gui",
} as const;

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function gitBlobId(bytes: Buffer): string {
  return createHash("sha1")
    .update(`blob ${bytes.length}\0`)
    .update(bytes)
    .digest("hex");
}

describe("Bazi lunar-typescript 1.8.6 release evidence", () => {
  it.each([
    ["LunarUtil.ts", "bf42bab2a158dcbe59112111b097104574b5df5bfd5d27b8b63b7782f9403e1c", "e6dce393a28d895c889f2dc0268df8bb1a00bfab"],
    ["EightChar.ts", "e875e681f04cf6478cd3e5095bda1ba5ed4aec1ff0e825e117d5a134a4f15c36", "41acf17159b5405c501d065ca89f655871f54fa8"],
    ["Yun.ts", "0bdf5ffcac7bf4be49a7e2064c3fad3aaf33eb6f75b48356f58fde0d488fb90f", "d9d8edd43c00e69d2123f6e780abf09580d40f64"],
    ["DaYun.ts", "e96923b5857f21922046e031db18036cc812cac38fe3c8834de4f7ca615063d9", "ad1ad4a7f1e2c3e8248a2582d7662f07c0601066"],
  ] as const)("proves tag and npm gitHead use byte-identical %s", (filename, expectedSha256, expectedBlobId) => {
    const tagPath = `${VENDOR_ROOT}/tag-${TAG_COMMIT}/src/lib/${filename}`;
    const packageGitHeadPath = `${VENDOR_ROOT}/npm-githead-${PACKAGE_GIT_HEAD}/src/lib/${filename}`;
    expect(existsSync(tagPath), `missing exact-tag source evidence: ${tagPath}`).toBe(true);
    expect(existsSync(packageGitHeadPath), `missing npm-gitHead source evidence: ${packageGitHeadPath}`).toBe(true);
    if (!existsSync(tagPath) || !existsSync(packageGitHeadPath)) return;

    const tagBytes = readFileSync(tagPath);
    const packageGitHeadBytes = readFileSync(packageGitHeadPath);
    expect(sha256(tagBytes)).toBe(expectedSha256);
    expect(sha256(packageGitHeadBytes)).toBe(expectedSha256);
    expect(gitBlobId(tagBytes)).toBe(expectedBlobId);
    expect(gitBlobId(packageGitHeadBytes)).toBe(expectedBlobId);
    expect(packageGitHeadBytes.equals(tagBytes)).toBe(true);
  });

  it.each([
    ["LunarUtil.mjs", "91fa746093157e66911c8ee3876aa446a74628b64ebb42c25d8b329213b58d64"],
    ["EightChar.mjs", "37add0c64d2c59d044c61c0428709f7fdd5cab8c9771052113bed880cfbaf0ad"],
    ["Yun.mjs", "2ed582552a6360697a6b0b40ebac76af6bcae686d6c5310bc57abd2ee5e8629d"],
    ["DaYun.mjs", "51f8e02f883697be03d237d8d4f7742a4c84baf19316a51b4fd083a3c0d8aa75"],
  ] as const)("hash-locks npm tarball runtime module %s", (filename, expectedSha256) => {
    expect(sha256(readFileSync(`node_modules/lunar-typescript/dist/lib/${filename}`)))
      .toBe(expectedSha256);
  });

  it("matches all 60 Jiazi Nayin labels in the exact installed package", () => {
    const entries = Object.entries(baziStaticTables.nayinByGanzhi);
    expect(entries).toHaveLength(60);

    for (const [ganzhi, canonicalId] of entries) {
      const upstreamLabel = LunarUtil.NAYIN[ganzhi];
      expect(upstreamLabel, `missing upstream Nayin for ${ganzhi}`).toBeTypeOf("string");
      expect(baziStaticTables.nayinIdByLabel[upstreamLabel!]).toBe(canonicalId);
    }
  });

  it("matches all 12 hidden-stem mappings in the exact installed package", () => {
    expect(Object.keys(baziStaticTables.hiddenStemsByBranch)).toHaveLength(12);

    for (const [branchId, branchLabel] of Object.entries(BRANCH_LABELS)) {
      const upstreamLabels = LunarUtil.ZHI_HIDE_GAN[branchLabel];
      expect(upstreamLabels, `missing upstream hidden stems for ${branchLabel}`).toBeDefined();
      expect(upstreamLabels!.map((label) => STEM_IDS[label as keyof typeof STEM_IDS]))
        .toEqual(baziStaticTables.hiddenStemsByBranch[branchId]);
    }
  });
});
