import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

import { renderProbeHtml } from "./html-template.js";

const here = fileURLToPath(new URL(".", import.meta.url));

/** Bundle the probe client into a plain iife and inline it into the widget HTML. */
export async function buildProbeHtml(): Promise<string> {
  const result = await build({
    entryPoints: [`${here}client-main.ts`],
    bundle: true,
    format: "iife",
    target: "es2020",
    write: false,
    legalComments: "none",
  });
  // A literal closing script tag inside the bundle would end the inline script early.
  const script = result.outputFiles[0]!.text.replaceAll("</script", "<\\/script");
  return renderProbeHtml(script);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const html = await buildProbeHtml();
  writeFileSync(`${here}generated/widget-html.ts`, `export const PROBE_WIDGET_HTML = ${JSON.stringify(html)};\n`);
}
