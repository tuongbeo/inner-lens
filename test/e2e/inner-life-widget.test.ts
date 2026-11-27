import { resolve } from "node:path";

import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";

import { type ClosedLanguage } from "../support/closed-block-2b.js";
import { closedBlock, prepareZiwei, reportWith, validate } from "../support/inner-life-helpers.js";

/**
 * B1: the widget must render the closed block of a palace without a major star (vô chính diệu), whose evidence is
 * legitimately empty, end to end: validator valid:true, then the bundled widget script in JSDOM.
 */
let html: Promise<string> | undefined;
function bundledWidgetHtml(): Promise<string> {
  html ??= (async () => {
    const entry = resolve(process.cwd(), "src/presentation/report-app.ts");
    const bundle = await build({
      stdin: { contents: `import { renderReportAppHtml } from ${JSON.stringify(entry)}; export default renderReportAppHtml();`, resolveDir: process.cwd() },
      bundle: true, format: "esm", keepNames: true, platform: "node", write: false,
    });
    const bundled = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0]!.text).toString("base64")}`) as { default: string };
    return bundled.default;
  })();
  return html;
}

function render(toolOutput: unknown) {
  return bundledWidgetHtml().then((source) => new JSDOM(source, {
    runScripts: "dangerously",
    beforeParse(window) { (window as unknown as { openai: unknown }).openai = { toolOutput }; },
  }).window.document.getElementById("root")!);
}

describe.each(["vi", "en"] as const)("closed block of an acentric palace in the widget (%s)", (language: ClosedLanguage) => {
  it("validator valid:true and the widget renders the claim", async () => {
    const value = await prepareZiwei({ chart: "acentricMale", language });
    const result = await validate(value, reportWith(value, [closedBlock(value)]));
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    const root = await render({ ...result, nextAction: "render-validated" });
    expect(root.textContent).not.toContain("Report unavailable");
    expect(root.querySelector("[data-claim-id]")).not.toBeNull();
  });

  it("a free-text block (expressions are not N) without evidence is still not rendered", async () => {
    const value = await prepareZiwei({ chart: "acentricMale", language });
    const forged = closedBlock(value, { favorableExpression: "Free text.", adverseExpression: "Free text." });
    const root = await render({
      schemaVersion: "omds.interpretation-validation.v1", valid: true, attempt: 1,
      calculationDigest: value.context.calculationDigest, errors: [],
      validatedReport: reportWith(value, [forged]), nextAction: "render-validated",
    });
    expect(root.querySelector("[data-claim-id]")).toBeNull();
  });
});
