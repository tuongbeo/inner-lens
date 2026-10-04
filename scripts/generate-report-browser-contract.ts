import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import standaloneCode from "ajv/dist/standalone/index.js";
import { build } from "esbuild";
import { zodToJsonSchema } from "zod-to-json-schema";

import reportV2Schema from "../standards/schemas/interpretation-report-v2.schema.json" with { type: "json" };
import { TARGET_PERIOD_PRECISION_SOURCES } from "../src/interpretation/runtime/target-period.js";
import { interpretationValidationResultSchema } from "../src/tools/validate-interpretation-report.js";

type JsonObject = Record<string, unknown>;

const OUTPUT = join("src", "presentation", "generated", "report-browser-contract.ts");
const REPORT_SCHEMA_ID = reportV2Schema.$id;

function object(value: unknown, label: string): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Report browser contract generation failed: ${label} is not an object.`);
  }
  return value as JsonObject;
}

function browserContractSchema(): JsonObject {
  const schema = structuredClone(zodToJsonSchema(interpretationValidationResultSchema, {
    target: "jsonSchema2019-09",
    $refStrategy: "none",
  })) as JsonObject;
  delete schema.$schema;
  const variants = schema.anyOf;
  if (!Array.isArray(variants) || variants.length !== 3) {
    throw new Error("Report browser contract generation failed: result union must have three variants.");
  }
  const validatedVariant = variants.find((variant) => {
    const properties = object(object(variant, "result variant").properties, "result properties");
    const nextAction = object(properties.nextAction, "nextAction");
    return nextAction.const === "render-validated";
  });
  if (!validatedVariant) {
    throw new Error("Report browser contract generation failed: validated result variant is missing.");
  }
  const properties = object(object(validatedVariant, "validated variant").properties, "validated properties");
  properties.validatedReport = { $ref: REPORT_SCHEMA_ID };
  // z.tuple([]) is emitted as draft-07 tuple syntax; normalize the empty tuple
  // for the AJV 2020 compiler without changing the authoritative Zod meaning.
  properties.errors = { type: "array", maxItems: 0 };
  return schema;
}

function compileBrowserValidator(schema: JsonObject): string {
  const ajv = new Ajv2020({ code: { source: true }, strict: true });
  // Target-period semantics are checked with the shared runtime function in
  // the browser dispatcher. This registration retains strict schema parsing
  // while keeping the standalone structural validator derived from report v2.
  ajv.addKeyword({
    keyword: "x-inner-lens-target-period",
    type: "object",
    schemaType: "object",
    metaSchema: {
      type: "object",
      required: ["version"],
      properties: { version: { const: 1 } },
      additionalProperties: false,
    },
    code() {},
  });
  ajv.addSchema(reportV2Schema);
  return standaloneCode(ajv, ajv.compile(schema));
}

function browserTargetValidatorSource(): string {
  const patterns = JSON.stringify(TARGET_PERIOD_PRECISION_SOURCES);
  return `(value)=>{if(!value||typeof value!=='object'||Array.isArray(value))return false;const {start,end,granularity}=value;if(typeof start!=='string'||typeof end!=='string'||typeof granularity!=='string')return false;const source=${patterns}[granularity];if(source===undefined||!(new RegExp(source,'u')).test(start)||!(new RegExp(source,'u')).test(end)||start>end)return false;const calendarDate=candidate=>{const match=/^(\\d{4})-(\\d{2})-(\\d{2})$/u.exec(candidate);if(!match)return false;const date=new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3])));return date.getUTCFullYear()===Number(match[1])&&date.getUTCMonth()===Number(match[2])-1&&date.getUTCDate()===Number(match[3])};if(granularity==='daily')return start===end&&calendarDate(start)&&calendarDate(end);if(granularity==='casting-moment')return start===end&&calendarDate(start.split('T')[0])&&calendarDate(end.split('T')[0]);return granularity==='annual'||start===end}`;
}

const RENDERER_ENTRY = resolve(join("src", "presentation", "report-renderer.ts"));
const RENDERER_GLOBAL_NAME = "__innerLensReportRenderer";

/**
 * Bundles `renderReportBodyHtml` (the single markup-building implementation
 * `report-renderer.ts` also exports as `renderInterpretationReport`'s core)
 * into a self-contained, dependency-free browser global. This is the same
 * "compile once at generation time, embed as a checked-in string, evaluate
 * inside the widget's own sandboxed script" pattern the ajv validator above
 * already uses -- one authoritative rendering implementation, reused by
 * both the live MCP widget resource and the standalone Node-side export,
 * never duplicated by hand for the browser.
 */
async function bundleReportRendererSource(): Promise<string> {
  const result = await build({
    entryPoints: [RENDERER_ENTRY],
    bundle: true,
    format: "iife",
    globalName: RENDERER_GLOBAL_NAME,
    platform: "browser",
    target: "es2020",
    write: false,
  });
  const output = result.outputFiles[0];
  if (!output) throw new Error("Report browser contract generation failed: renderer bundle produced no output.");
  return output.text;
}

export async function renderReportBrowserContractModule(): Promise<string> {
  const validatorSource = compileBrowserValidator(browserContractSchema());
  const rendererSource = await bundleReportRendererSource();
  return [
    "// Generated by scripts/generate-report-browser-contract.ts. Do not edit.",
    `export const REPORT_BROWSER_VALIDATOR_SOURCE = ${JSON.stringify(validatorSource)};`,
    `export const REPORT_BROWSER_TARGET_VALIDATOR_SOURCE = ${JSON.stringify(browserTargetValidatorSource())};`,
    `export const REPORT_BROWSER_RENDERER_SOURCE = ${JSON.stringify(rendererSource)};`,
    `export const REPORT_BROWSER_RENDERER_GLOBAL = ${JSON.stringify(RENDERER_GLOBAL_NAME)};`,
    "",
  ].join("\n");
}

async function runCli(args: string[]): Promise<void> {
  if (args.length !== 1 || (args[0] !== "--write" && args[0] !== "--check")) {
    throw new Error("Usage: tsx scripts/generate-report-browser-contract.ts --write|--check");
  }
  const output = resolve(OUTPUT);
  const rendered = await renderReportBrowserContractModule();
  if (args[0] === "--write") {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, rendered, "utf8");
    return;
  }
  const current = existsSync(output) ? readFileSync(output, "utf8") : undefined;
  if (current !== rendered) {
    throw new Error("Report browser contract is stale; run npm run generate:report-browser-contract");
  }
}

const isMainModule = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMainModule) {
  try {
    await runCli(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
