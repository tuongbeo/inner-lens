import { expect, test } from "vitest";
import { build } from "esbuild";
import { runInNewContext } from "node:vm";
import { createContext, runInContext } from "node:vm";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

test("Liuyao validator stays byte-stable in relocated checkouts with linked dependencies", () => {
  const root = process.cwd();
  const fixture = mkdtempSync(join(tmpdir(), "inner-lens-validator-relocated-"));
  const artifact = "src/calculators/liuyao/generated/temporal-validator.ts";
  try {
    for (const path of ["scripts/generate-liuyao-validator.mjs", "standards/schemas/source-ref.schema.json", "standards/schemas/liuyao-temporal-context.schema.json", artifact]) {
      mkdirSync(dirname(join(fixture, path)), { recursive: true });
      cpSync(join(root, path), join(fixture, path));
    }
    symlinkSync(join(root, "node_modules"), join(fixture, "node_modules"), "dir");
    const before = readFileSync(join(fixture, artifact), "utf8");
    for (const cwd of [fixture, tmpdir()]) {
      const result = spawnSync(process.execPath, [join(fixture, "scripts/generate-liuyao-validator.mjs"), "--check"], { cwd, encoding: "utf8" });
      expect(result.status, result.stderr).toBe(0);
      expect(readFileSync(join(fixture, artifact), "utf8")).toBe(before);
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test("standalone Liuyao validator loads as native ESM without runtime code generation", () => {
  const result = spawnSync(process.execPath, ["--disallow-code-generation-from-strings", "--input-type=module", "--eval", `
    import { readFileSync } from "node:fs";
    import assert from "node:assert/strict";
    const source = readFileSync("src/calculators/liuyao/generated/temporal-validator.ts", "utf8");
    const { default: validate } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
    const context = {
      schemaVersion: "omds.liuyao-temporal-context.v1", granularity: "casting-moment",
      castingInstant: null, timeBasis: null, timezone: null, effectiveTraditionalDate: null,
      monthPillar: null, dayPillar: null, sixSpirits: null, voidBranchIds: null,
      strengthStateProvenance: [], questionHorizon: "within-three-months"
    };
    assert.equal(validate(context), true);
    assert.equal(validate({ ...context, timezone: "Asia/Ho_Chi_Minh" }), true);
    assert.equal(validate({ ...context, timezone: "" }), false);
    assert.equal(validate({ ...context, questionHorizon: "invalid" }), false);
  `], { encoding: "utf8", maxBuffer: 1024 * 1024 });
  expect(result.status, result.stderr).toBe(0);
});

test("Liuyao calculator runs where string code generation is disabled", async () => {
  const bundle = await build({ entryPoints: ["src/calculators/liuyao-calculator.ts"], bundle: true, write: false, platform: "node", format: "cjs" });
  const module = { exports: {} as any };
  const result = await runInNewContext(bundle.outputFiles[0]!.text + '\nmodule.exports.LiuyaoCalculator && new module.exports.LiuyaoCalculator().calculate({system: "liuyao", liuyao: {lines: [7,8,9,7,8,6]}})', { module, exports: module.exports, console: {log(){},error(){}}, require: () => { throw new Error("unexpected external dependency"); } }, { contextCodeGeneration: { strings: false, wasm: false } });
  expect(result.lines).toHaveLength(6);
});

test.each(["bazi", "ziwei"])("%s temporal validator compiles before request handling", async (system) => {
  const bundle = await build({entryPoints: [`src/calculators/${system}/temporal-types.ts`], bundle: true, write: false, platform: "node", format: "cjs"});
  const module = {exports: {}};
  const context = createContext({module, exports: module.exports, console: {log(){}, error(){}}});
  // The configured Worker compatibility date permits startup compilation, not request-time eval.
  runInContext(bundle.outputFiles[0]!.text, context);
  runInContext('globalThis.Function = function () { throw new EvalError("request-time code generation forbidden"); };', context);
  const name = system === "bazi" ? "parseBaziTemporalProfile" : "parseZiweiTemporalProfile";
  expect(() => runInContext(`module.exports.${name}({})`, context)).toThrow(new RegExp(`Invalid ${system === "bazi" ? "Bazi" : "Ziwei"} temporal profile`));
});
