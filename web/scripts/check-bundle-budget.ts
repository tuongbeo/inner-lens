import { readFile, readdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export interface BundleMeasurement {
  bytes: number;
  files: string[];
}

export interface BundleBudgetResult {
  actualBytes: number;
  baselineBytes: number;
  limitBytes: number;
  passed: boolean;
}

interface BundleBudgetFile {
  baselineBytes: number;
  metric: "raw-bytes";
  tolerancePercent: 10;
}

const FINGERPRINTED_JAVASCRIPT = /^.+-[A-Za-z0-9_-]{6,}\.js$/;

export async function measureClientJavaScript(outDir: string): Promise<BundleMeasurement> {
  const assetsDir = join(outDir, "assets");
  const entries = await readdir(assetsDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && FINGERPRINTED_JAVASCRIPT.test(entry.name))
    .map((entry) => entry.name)
    .sort();

  if (files.length === 0) {
    throw new Error(`No fingerprinted JavaScript assets found in ${assetsDir}`);
  }

  const sizes = await Promise.all(files.map(async (file) => (await stat(join(assetsDir, file))).size));
  return { bytes: sizes.reduce((total, size) => total + size, 0), files };
}

export function checkBundleBudget({
  baselineBytes,
  actualBytes,
}: {
  baselineBytes: number;
  actualBytes: number;
}): BundleBudgetResult {
  if (!Number.isSafeInteger(baselineBytes) || baselineBytes <= 0) {
    throw new Error("Bundle baseline must be a positive integer number of raw bytes");
  }
  if (!Number.isSafeInteger(actualBytes) || actualBytes < 0) {
    throw new Error("Actual bundle size must be a non-negative integer number of raw bytes");
  }

  const limitBytes = Math.floor(baselineBytes * 1.1);
  return { actualBytes, baselineBytes, limitBytes, passed: actualBytes <= limitBytes };
}

async function main() {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = resolve(scriptDir, "../..");
  const budget = JSON.parse(
    await readFile(join(repoRoot, "web/bundle-budget.json"), "utf8"),
  ) as BundleBudgetFile;
  if (budget.metric !== "raw-bytes" || budget.tolerancePercent !== 10) {
    throw new Error("Bundle budget must use raw-bytes with a 10 percent tolerance");
  }

  const measurement = await measureClientJavaScript(join(repoRoot, "dist-site"));
  const result = checkBundleBudget({
    baselineBytes: budget.baselineBytes,
    actualBytes: measurement.bytes,
  });
  const summary = [
    `Client JavaScript (raw): ${result.actualBytes} bytes`,
    `Reviewed baseline: ${result.baselineBytes} bytes`,
    `Maximum (+10%): ${result.limitBytes} bytes`,
    `Files: ${measurement.files.join(", ")}`,
  ].join("\n");

  if (!result.passed) {
    throw new Error(`${summary}\nBundle budget exceeded. Review the change before updating web/bundle-budget.json.`);
  }
  console.log(summary);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
