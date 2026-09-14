import { expect, test } from "vitest";
import { build } from "esbuild";
import { runInNewContext } from "node:vm";
import { createContext, runInContext } from "node:vm";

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
