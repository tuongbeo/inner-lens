import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parse as parseYaml } from "yaml";

import { BaziCalculator } from "../src/calculators/bazi-calculator.js";
import { evaluateDayMasterStrength } from "../src/interpretation/runtime/day-master-strength.js";
import { matchAttributions } from "../src/interpretation/runtime/attribution-matcher.js";
import { prepareInterpretation } from "../src/interpretation/runtime/prepare-interpretation.js";
import type { AttributionRecord } from "../src/standards/types.js";

/** One clock time per 2-hour branch period; the zi hour is represented only by 00:30 (late zi); early zi (23:xx, which can cross the day boundary) is not sampled. */
export const SAMPLE_CLOCK_TIMES = [
  "00:30", "02:30", "04:30", "06:30", "08:30", "10:30", "12:30", "14:30", "16:30", "18:30", "20:30", "22:30",
] as const;
export const SAMPLE_YEARS = { from: 1950, to: 2004 } as const;
export const SAMPLE_MONTH_DAYS = ["01-15", "04-15", "07-15", "10-15"] as const;
export const SAMPLE_TIMEZONE = "Asia/Ho_Chi_Minh";

export interface BirthInput { birthDate: string; birthTime: string; timezone: string; gender: "M" }
export interface ChartCalculator { calculate(input: { system: "bazi"; birth: BirthInput }): Promise<unknown> }

export function buildSampleInputs(): BirthInput[] {
  const inputs: BirthInput[] = [];
  for (let year = SAMPLE_YEARS.from; year <= SAMPLE_YEARS.to; year += 1) {
    for (const monthDay of SAMPLE_MONTH_DAYS) {
      for (const birthTime of SAMPLE_CLOCK_TIMES) {
        inputs.push({ birthDate: `${year}-${monthDay}`, birthTime, timezone: SAMPLE_TIMEZONE, gender: "M" });
      }
    }
  }
  return inputs;
}

export async function* streamSampleCharts(calculator: ChartCalculator): AsyncGenerator<unknown> {
  for (const birth of buildSampleInputs()) yield await calculator.calculate({ system: "bazi", birth });
}

export function activationRatio(activated: number, total: number): number {
  return total === 0 ? 0 : activated / total;
}

function pct(activated: number, total: number): string {
  return `${activated} / ${total} (${(activationRatio(activated, total) * 100).toFixed(1)}%)`;
}

const readingContract = {
  requestType: "natal" as const,
  domains: ["career"],
  targetPeriod: null,
  language: "vi" as const,
  schoolProfileId: "bazi.school.ziping-structure.v1" as const,
};

async function measureCriterion(ks: number[], calculator: ChartCalculator): Promise<string> {
  let total = 0;
  let monthCommand = 0;
  const strong = new Map(ks.map((k) => [k, 0]));
  for await (const chart of streamSampleCharts(calculator)) {
    total += 1;
    if (evaluateDayMasterStrength(chart, 1).monthCommand) monthCommand += 1;
    for (const k of ks) if (evaluateDayMasterStrength(chart, k).strong) strong.set(k, strong.get(k)! + 1);
  }
  const rows = [
    "| measure | charts | activated | rate |",
    "| --- | ---: | ---: | ---: |",
    `| monthCommand | ${total} | ${monthCommand} | ${(activationRatio(monthCommand, total) * 100).toFixed(1)}% |`,
    ...ks.map((k) => `| strong (k=${k}) | ${total} | ${strong.get(k)} | ${(activationRatio(strong.get(k)!, total) * 100).toFixed(1)}% |`),
  ];
  return rows.join("\n");
}

async function measureRecords(path: string, calculator: ChartCalculator): Promise<string> {
  const parsed = parseYaml(readFileSync(path, "utf8")) as { records?: AttributionRecord[] } | null;
  const records = parsed?.records;
  if (!Array.isArray(records) || records.length === 0) throw new Error(`${path} has no non-empty "records:" array.`);
  const counts = new Map(records.map((record) => [record.id, 0]));
  let total = 0;
  for await (const chart of streamSampleCharts(calculator)) {
    total += 1;
    const context = await prepareInterpretation({
      system: "bazi", canonicalResult: chart, readingContract, attributionRecords: records,
    });
    const matches = matchAttributions({ system: "bazi", canonical: chart, evidenceIndex: context.evidenceIndex, records });
    for (const attributionId of new Set(matches.map((match) => match.attributionId))) {
      counts.set(attributionId, (counts.get(attributionId) ?? 0) + 1);
    }
  }
  return [
    "| attributionId | activated / total |",
    "| --- | ---: |",
    ...[...counts].map(([attributionId, count]) => `| ${attributionId} | ${pct(count, total)} |`),
  ].join("\n");
}

function arg(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
}

export async function main(argv: string[], calculator: ChartCalculator = new BaziCalculator() as unknown as ChartCalculator): Promise<void> {
  const recordsPath = arg(argv, "--records");
  const criterion = arg(argv, "--criterion");
  let table: string;
  if (recordsPath !== undefined) table = await measureRecords(recordsPath, calculator);
  else if (criterion === "day-master-strong") {
    const ks = (arg(argv, "--k") ?? "").split(",").filter(Boolean).map(Number);
    if (ks.length === 0 || ks.some((k) => !Number.isInteger(k) || k < 1)) throw new Error("--k needs a comma list of positive integers (each >= 1).");
    table = await measureCriterion(ks, calculator);
  } else throw new Error("Usage: --criterion day-master-strong --k 1,2,3,4 | --records <path.yaml> [--out <file>]");
  const out = arg(argv, "--out");
  if (out === undefined) console.log(table);
  else writeFileSync(out, `${table}\n`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => { console.error(error); process.exit(1); });
}
