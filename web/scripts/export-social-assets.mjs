import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import * as fontkit from "fontkit";

const defaultPaths = {
  master: path.resolve("web/public/brand/master/inner-lens-icon-color.svg"),
  source: path.resolve("web/public/brand/generated/open-graph-en.svg"),
  output: path.resolve("web/public/brand/generated/open-graph-en-1200x630.png"),
};

const fonts = {
  inter500: path.resolve("web/scripts/fonts/inter-latin-500-normal.woff2"),
  inter700: path.resolve("web/scripts/fonts/inter-latin-700-normal.woff2"),
  notoSansTc700: path.resolve("web/scripts/fonts/noto-sans-tc-chinese-traditional-700-normal.woff2"),
};

const textAsPaths = ({ text, fontFile, x, y, fontSize, fill, letterSpacing = 0, textAnchor = "start" }) => {
  const font = fontkit.openSync(fontFile);
  const run = font.layout(text);
  const scale = fontSize / font.unitsPerEm;
  const spacingInFontUnits = letterSpacing / scale;
  const totalAdvance = run.positions.reduce((total, position) => total + position.xAdvance, 0)
    + spacingInFontUnits * Math.max(run.glyphs.length - 1, 0);
  let cursor = textAnchor === "middle" ? -totalAdvance / 2 : 0;
  const paths = run.glyphs.map((glyph, index) => {
    const position = run.positions[index];
    const translateX = x + (cursor + position.xOffset) * scale;
    const translateY = y - position.yOffset * scale;
    cursor += position.xAdvance + spacingInFontUnits;
    return `<path d="${glyph.path.toSVG()}" transform="translate(${translateX} ${translateY}) scale(${scale} ${-scale})"/>`;
  });
  return `<g fill="${fill}">${paths.join("")}</g>`;
};

export const exportSocialAssets = async ({
  master = defaultPaths.master,
  source = defaultPaths.source,
  output = defaultPaths.output,
} = {}) => {
  const masterSvg = await readFile(master, "utf8");
  const iconGlyph = textAsPaths({
    text: "內",
    fontFile: fonts.notoSansTc700,
    x: 512,
    y: 619.52,
    fontSize: 291.84,
    fill: "url(#brandGradient)",
    textAnchor: "middle",
  });
  const iconBody = masterSvg
    .replace(/^\s*<\?xml[^>]*>\s*/u, "")
    .replace(/^\s*<svg[^>]*>/u, "")
    .replace(/<\/svg>\s*$/u, "")
    .replace(/<text x="512\.0"[\s\S]*?<\/text>/u, iconGlyph);
  const heading = textAsPaths({
    text: "INNER LENS",
    fontFile: fonts.inter700,
    x: 555,
    y: 276,
    fontSize: 76,
    fill: "#FFFFFF",
    letterSpacing: 5,
  });
  const subtitle = textAsPaths({
    text: "Bazi · Ziwei · Liuyao",
    fontFile: fonts.inter500,
    x: 559,
    y: 348,
    fontSize: 34,
    fill: "#E7EBF3",
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0B132B"/>
  <g transform="translate(94 99) scale(.42)">${iconBody}</g>
  ${heading}
  ${subtitle}
</svg>`;

  for (const forbidden of ["DẤU HIỆU BẢN THÂN", "Bát Tự", "Tử Vi", "Lục Hào"]) {
    if (svg.includes(forbidden)) throw new Error(`English social asset contains ${forbidden}`);
  }

  await writeFile(source, svg);
  const rendered = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
    font: { loadSystemFonts: false },
  }).render();
  await writeFile(output, rendered.asPng());
};

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await exportSocialAssets();
}
