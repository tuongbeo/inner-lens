import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const defaultPaths = {
  master: path.resolve("web/public/brand/master/inner-lens-icon-color.svg"),
  source: path.resolve("web/public/brand/generated/open-graph-en.svg"),
  output: path.resolve("web/public/brand/generated/open-graph-en-1200x630.png"),
};

export const exportSocialAssets = async ({
  master = defaultPaths.master,
  source = defaultPaths.source,
  output = defaultPaths.output,
} = {}) => {
  const masterSvg = await readFile(master, "utf8");
  const iconBody = masterSvg
    .replace(/^\s*<\?xml[^>]*>\s*/u, "")
    .replace(/^\s*<svg[^>]*>/u, "")
    .replace(/<\/svg>\s*$/u, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0B132B"/>
  <g transform="translate(94 99) scale(.42)">${iconBody}</g>
  <text x="555" y="276" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="76" font-weight="700" letter-spacing="5">INNER LENS</text>
  <text x="559" y="348" fill="#E7EBF3" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="500">Bazi · Ziwei · Liuyao</text>
</svg>`;

  for (const forbidden of ["DẤU HIỆU BẢN THÂN", "Bát Tự", "Tử Vi", "Lục Hào"]) {
    if (svg.includes(forbidden)) throw new Error(`English social asset contains ${forbidden}`);
  }

  await writeFile(source, svg);
  const rendered = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render();
  await writeFile(output, rendered.asPng());
};

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await exportSocialAssets();
}
