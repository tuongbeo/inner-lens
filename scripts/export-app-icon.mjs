import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

// Icon background must exactly match the SVG's own <rect fill="#0e1215"> so
// resvg has no transparent canvas to composite onto (see finding 1: no
// transparency is allowed in the submitted app mark).
const BACKGROUND = "#0e1215";

// The 內 glyph renders in this gold. If a machine has no CJK-capable font,
// resvg silently drops the glyph and renders only the ring, with exit code 0
// and a plausible-looking PNG (see finding 2).
const GOLD = { r: 240, g: 179, b: 91 };
const GOLD_TOLERANCE = 30;
const MIN_GOLD_FRACTION = 0.065;

const [, , sizeArg, outArg, maxBytesArg] = process.argv;

if (!sizeArg) {
  console.error("Usage: node scripts/export-app-icon.mjs <size-in-px> [output-path] [max-bytes]");
  console.error("Confirm <size-in-px> against the live OpenAI app-directory submission form before running.");
  process.exit(1);
}

const size = Number(sizeArg);
if (!Number.isInteger(size) || size <= 0) {
  console.error(`Invalid size: ${sizeArg}. Pass a positive integer number of pixels.`);
  process.exit(1);
}

let maxBytes;
if (maxBytesArg !== undefined) {
  maxBytes = Number(maxBytesArg);
  if (!Number.isInteger(maxBytes) || maxBytes <= 0) {
    console.error(`Invalid max-bytes: ${maxBytesArg}. Pass a positive integer number of bytes.`);
    process.exit(1);
  }
}

// Resolve relative to this script's own location, not the process cwd, so
// the script works when invoked from any directory (see finding 3).
const svgPath = new URL("../assets/app-directory/inner-lens-mark.svg", import.meta.url);
const svg = readFileSync(svgPath, "utf8");
const resvg = new Resvg(svg, {
  fitTo: { mode: "width", value: size },
  font: { loadSystemFonts: true },
  background: BACKGROUND,
});
const rendered = resvg.render();

// `rendered.pixels` is a getter that recomputes the raw RGBA buffer on every
// access — read it once into a local variable before scanning it.
const pixels = rendered.pixels;
const pixelCount = rendered.width * rendered.height;

let goldPixels = 0;
for (let i = 0; i < pixels.length; i += 4) {
  const r = pixels[i];
  const g = pixels[i + 1];
  const b = pixels[i + 2];
  if (
    Math.abs(r - GOLD.r) <= GOLD_TOLERANCE &&
    Math.abs(g - GOLD.g) <= GOLD_TOLERANCE &&
    Math.abs(b - GOLD.b) <= GOLD_TOLERANCE
  ) {
    goldPixels++;
  }
}
const goldFraction = goldPixels / pixelCount;

if (goldFraction < MIN_GOLD_FRACTION) {
  console.error(
    "CJK glyph 內 did not render — no CJK-capable font was found on this system. " +
      "Install a CJK font (e.g. Noto Sans CJK) or bundle one via resvg's font options, then retry.",
  );
  console.error(
    `(gold-pixel fraction ${(goldFraction * 100).toFixed(2)}% is below the ${(MIN_GOLD_FRACTION * 100).toFixed(1)}% threshold)`,
  );
  process.exit(1);
}

const png = rendered.asPng();

if (maxBytes !== undefined && png.length > maxBytes) {
  console.error(
    `Warning: rendered PNG is ${png.length} bytes, which exceeds the ${maxBytes}-byte ceiling. ` +
      "Re-check the required file-size ceiling against the live submission form.",
  );
}

const outPath =
  outArg ?? fileURLToPath(new URL(`../assets/app-directory/inner-lens-mark-${size}.png`, import.meta.url));
writeFileSync(outPath, png);
console.log(`Wrote ${outPath} (${rendered.width}x${rendered.height}, ${png.length} bytes)`);
