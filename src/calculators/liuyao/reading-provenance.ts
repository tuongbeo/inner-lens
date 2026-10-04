import type { SourceRef } from "../../standards/types.js";
import { ganzhiSourceRefs } from "./ganzhi.js";
import { liuyaoNajiaStemTables } from "./generated/najia-stems.js";
import { liuyaoStaticTables } from "./generated/static-tables.js";
import { hiddenLineSourceRefs } from "./hidden-lines.js";
import { freezeSourceRefs } from "./provenance.js";
import { sixSpiritSourceRefs } from "./six-spirits.js";
import { strengthSourceRefs } from "./strength.js";

const structuralSourceRefs: readonly Readonly<SourceRef>[] = freezeSourceRefs([
  {
    sourceId: "yigram-najia-rules",
    revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
    locator: "rules/six-relatives.md:Five-Element relation between line and palace",
    note: "Pinned relation orientation and palace-element-by-line-element table.",
  },
  {
    sourceId: "yaomancy-liuyao-engine",
    revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
    locator: "liuyao/hexagram.py:Yao.yin_yang; cast_chart",
    note: "Pinned binary-line polarity mapping used for primary and changed line facts.",
  },
]);

function sourceRefKey(source: Readonly<SourceRef>): string {
  return JSON.stringify([source.sourceId, source.revision, source.locator, source.note]);
}

function deduplicateSourceRefs(sources: readonly Readonly<SourceRef>[]): SourceRef[] {
  const seen = new Set<string>();
  const result: SourceRef[] = [];
  for (const source of sources) {
    const key = sourceRefKey(source);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ ...source });
  }
  return result;
}

const timelessSourceRefs = freezeSourceRefs(deduplicateSourceRefs([
  ...liuyaoStaticTables.provenance,
  ...liuyaoNajiaStemTables.provenance,
  ...structuralSourceRefs,
  ...hiddenLineSourceRefs,
]));

const timedSourceRefs = freezeSourceRefs(deduplicateSourceRefs([
  ...timelessSourceRefs,
  ...ganzhiSourceRefs,
  ...sixSpiritSourceRefs,
  ...strengthSourceRefs,
]));

/** Return the exact, deduplicated evidence set for a timeless or timed reading. */
export function liuyaoReadingProvenance(timed: boolean): SourceRef[] {
  return (timed ? timedSourceRefs : timelessSourceRefs).map((source) => ({ ...source }));
}
