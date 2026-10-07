/// <reference types="node" />

import { pinClassicPage } from "../src/standards/classical-source-pin.js";

const [title, slug, outDir = "standards/classical"] = process.argv.slice(2);
if (!title || !slug) {
  console.error("Usage: npm run pin:classic -- <wikisource-title> <slug> [outDir]");
  process.exit(2);
}

const result = await pinClassicPage({
  title,
  slug,
  outDir,
  fetch: (url) => fetch(url, { headers: { "User-Agent": "inner-lens-pin-classic/1.0" } }),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
});
console.log(JSON.stringify(result, null, 2));
