import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const [, , sizeArg, outArg] = process.argv;

if (!sizeArg) {
  console.error("Usage: node scripts/export-app-icon.mjs <size-in-px> [output-path]");
  console.error("Confirm <size-in-px> against the live OpenAI app-directory submission form before running.");
  process.exit(1);
}

const size = Number(sizeArg);
if (!Number.isInteger(size) || size <= 0) {
  console.error(`Invalid size: ${sizeArg}. Pass a positive integer number of pixels.`);
  process.exit(1);
}

const svg = readFileSync("assets/app-directory/inner-lens-mark.svg", "utf8");
const resvg = new Resvg(svg, {
  fitTo: { mode: "width", value: size },
  font: { loadSystemFonts: true },
});
const rendered = resvg.render();
const png = rendered.asPng();

const outPath = outArg ?? `assets/app-directory/inner-lens-mark-${size}.png`;
writeFileSync(outPath, png);
console.log(`Wrote ${outPath} (${rendered.width}x${rendered.height}, ${png.length} bytes)`);
