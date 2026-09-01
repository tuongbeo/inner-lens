import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { checkBundleBudget, measureClientJavaScript } from "../scripts/check-bundle-budget";

async function fixture(files: Record<string, string>) {
  const root = await mkdtemp(join(tmpdir(), "inner-lens-bundle-budget-"));
  const assets = join(root, "assets");
  await mkdir(assets);
  await Promise.all(Object.entries(files).map(([name, value]) => writeFile(join(assets, name), value)));
  return root;
}

describe("client JavaScript bundle budget", () => {
  it("measures raw bytes for fingerprinted JavaScript assets only", async () => {
    const outDir = await fixture({ "app-a1b2c3.js": "12345", "chunk-d4e5f6.js": "678", "plain.js": "ignored", "app.css": "ignored" });
    await expect(measureClientJavaScript(outDir)).resolves.toMatchObject({ bytes: 8, files: ["app-a1b2c3.js", "chunk-d4e5f6.js"] });
  });

  it("passes at the inclusive ten-percent boundary", () => {
    expect(checkBundleBudget({ baselineBytes: 100, actualBytes: 110 })).toMatchObject({ limitBytes: 110, passed: true });
  });

  it("fails when raw bytes exceed the baseline by more than ten percent", () => {
    expect(checkBundleBudget({ baselineBytes: 100, actualBytes: 111 })).toMatchObject({ limitBytes: 110, passed: false });
  });

  it("fails clearly when no fingerprinted JavaScript assets exist", async () => {
    const outDir = await fixture({ "app.css": "body{}" });
    await expect(measureClientJavaScript(outDir)).rejects.toThrow(/no fingerprinted JavaScript assets/i);
  });
});
