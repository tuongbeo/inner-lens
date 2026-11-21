import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import * as OpenCC from "opencc-js";

import { loadMethodActivationRegistry } from "../src/standards/method-activation.js";

/** Two quotes are independent when their longest common substring is shorter than this (characters). */
export const INDEPENDENCE_THRESHOLD = 8;

const CLASSICS_DIRECTORY = join("standards", "vendor", "classics");

export interface SourceQuote {
  sourceId: string;
  quote: string;
}

export interface IndependenceResult {
  longestCommonSubstring: number;
  independent: boolean;
}

/** Longest common substring length in Unicode code points (characters, punctuation included). */
export function longestCommonSubstringLength(left: string, right: string): number {
  const a = [...left];
  const b = [...right];
  let previous = new Array<number>(b.length + 1).fill(0);
  let best = 0;
  for (let i = 1; i <= a.length; i += 1) {
    const current = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j += 1) {
      if (a[i - 1] === b[j - 1]) {
        current[j] = previous[j - 1]! + 1;
        if (current[j]! > best) best = current[j]!;
      }
    }
    previous = current;
  }
  return best;
}

/**
 * Measures whether two source quotes are textually independent, using the method of
 * docs/research/classics-survey-round2-2026-10.md section 2: both quotes are normalised with
 * opencc `cn -> tw` (as `assertAttributionCatalog` does), each must occur verbatim in its
 * source's normalised pinned text, and the pair is independent when the longest common
 * substring is shorter than 8 characters.
 */
export function measureIndependence(rootDir: string, a: SourceQuote, b: SourceQuote): IndependenceResult {
  const normalize = OpenCC.Converter({ from: "cn", to: "tw" });
  const sourceRecords = loadMethodActivationRegistry(rootDir).sourceRecords;

  const checked = (input: SourceQuote): string => {
    const source = sourceRecords.get(input.sourceId);
    if (!source) throw new Error(`Unknown source ${input.sourceId}`);
    const files = source.pinnedFiles ?? [];
    if (files.length === 0) throw new Error(`Source ${input.sourceId} has no pinned files`);
    const text = normalize(
      files.map((file) => readFileSync(join(rootDir, CLASSICS_DIRECTORY, file.path), "utf8")).join("\n"),
    );
    const quote = normalize(input.quote);
    if (quote.length === 0) throw new Error(`Empty quote for ${input.sourceId}`);
    if (!text.includes(quote)) {
      throw new Error(`Quote not found verbatim in pinned text of ${input.sourceId} (after opencc cn -> tw): ${input.quote}`);
    }
    return quote;
  };

  const longestCommonSubstring = longestCommonSubstringLength(checked(a), checked(b));
  return { longestCommonSubstring, independent: longestCommonSubstring < INDEPENDENCE_THRESHOLD };
}

function parseArgument(argument: string): SourceQuote {
  const separator = argument.indexOf("=");
  if (separator <= 0 || separator === argument.length - 1) {
    throw new Error(`Expected sourceId=quote, got: ${argument}`);
  }
  return { sourceId: argument.slice(0, separator), quote: argument.slice(separator + 1) };
}

function runCli(args: string[]): void {
  if (args.length !== 2) {
    throw new Error("Usage: tsx scripts/measure-source-independence.ts <sourceId>=<quote> <sourceId>=<quote>");
  }
  const result = measureIndependence(process.cwd(), parseArgument(args[0]!), parseArgument(args[1]!));
  console.log(JSON.stringify(result));
}

const isMainModule =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  try {
    runCli(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
