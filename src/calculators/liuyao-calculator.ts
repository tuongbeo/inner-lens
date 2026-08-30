import type { CalculationRequest, CalculatorPort, LiuyaoLineValue } from "../core/contracts.js";
import { parseCanonicalId, type CanonicalId } from "../standards/canonical-id.js";
import { omdsCatalog } from "../standards/catalog.js";
import type { SourceRef } from "../standards/types.js";
import { assembleLines } from "./liuyao/assemble-lines.js";
import { computeGanzhiContext, ganzhiSourceRefs } from "./liuyao/ganzhi.js";
import { liuyaoNajiaStemTables } from "./liuyao/generated/najia-stems.js";
import { liuyaoStaticTables } from "./liuyao/generated/static-tables.js";
import { deriveHexagrams } from "./liuyao/hexagrams.js";
import { hiddenLineSourceRefs } from "./liuyao/hidden-lines.js";
import { sixSpiritSourceRefs } from "./liuyao/six-spirits.js";
import { strengthSourceRefs } from "./liuyao/strength.js";
import type {
  GanzhiContext,
  HexagramFact,
  LiuyaoHexagramDisplay,
  LiuyaoLineDisplay,
  LiuyaoReading,
  LiuyaoRequestContext,
  LiuyaoTransitionalDisplay,
} from "./liuyao/types.js";

const relationSource: SourceRef = {
  sourceId: "yigram-najia-rules",
  revision: "0bb53f14c1cd379afeeccaa5a3dbb8531686ffe9",
  locator: "rules/six-relatives.md:Five-Element relation between line and palace",
  note: "Pinned relation orientation and palace-element-by-line-element table.",
};

const polaritySource: SourceRef = {
  sourceId: "yaomancy-liuyao-engine",
  revision: "53291663a4c733c4cbdfa174a8d3075475c07fd3",
  locator: "liuyao/hexagram.py:Yao.yin_yang; cast_chart",
  note: "Pinned binary-line polarity mapping used for primary and changed line facts.",
};

const pureHexagramByTrigram = new Map<CanonicalId, Readonly<HexagramFact>>(
  liuyaoStaticTables.hexagrams
    .filter((hexagram) => hexagram.lowerTrigramId === hexagram.upperTrigramId)
    .map((hexagram) => [hexagram.lowerTrigramId, hexagram] as const),
);

function trigramDisplay(trigramId: CanonicalId) {
  const definition = omdsCatalog.getDefinition(trigramId);
  const pureHexagram = pureHexagramByTrigram.get(trigramId);
  if (!pureHexagram) throw new Error(`Missing generated pure-hexagram fact for ${trigramId}`);
  const slug = trigramId.slice(trigramId.lastIndexOf(".") + 1);
  const chinese = definition.labels["zh-Hant"] ?? definition.labels["zh-Hans"];
  const element = omdsCatalog.getDefinition(pureHexagram.palaceElementId).labels.en;
  if (!chinese || !element) throw new Error(`Missing display labels for ${trigramId}`);
  return {
    name: `${slug[0]!.toUpperCase()}${slug.slice(1)}`,
    chinese,
    element,
  };
}

function hexagramDisplay(hexagram: HexagramFact): LiuyaoHexagramDisplay {
  const definition = omdsCatalog.getDefinition(hexagram.id);
  const name = definition.labels.en;
  if (definition.kind !== "hexagram" || !name) {
    throw new Error(`Missing OMDS hexagram display label for ${hexagram.id}`);
  }
  return {
    kingWenNumber: hexagram.kingWenNumber,
    name,
    binary: hexagram.binary,
    lowerTrigram: trigramDisplay(hexagram.lowerTrigramId),
    upperTrigram: trigramDisplay(hexagram.upperTrigramId),
  };
}

function lineDisplay(values: readonly LiuyaoLineValue[]): LiuyaoLineDisplay[] {
  return values.map((value, index) => ({
    position: (index + 1) as LiuyaoLineDisplay["position"],
    value,
    polarity: value === 7 || value === 9 ? "yang" : "yin",
    changing: value === 6 || value === 9,
  }));
}

function requestContext(request: Extract<CalculationRequest, { system: "liuyao" }>): LiuyaoRequestContext {
  const context: LiuyaoRequestContext = {};
  if (request.liuyao.question !== undefined) context.question = request.liuyao.question;
  if (request.liuyao.castAt !== undefined) context.castAt = request.liuyao.castAt;
  if (request.liuyao.timezone !== undefined) context.timezone = request.liuyao.timezone;
  return context;
}

function readingProvenance(hasGanzhi: boolean): SourceRef[] {
  const sources: SourceRef[] = [
    ...liuyaoStaticTables.provenance.map((source) => ({ ...source })),
    ...liuyaoNajiaStemTables.provenance.map((source) => ({ ...source })),
    { ...relationSource },
    { ...polaritySource },
    ...hiddenLineSourceRefs.map((source) => ({ ...source })),
  ];
  if (hasGanzhi) {
    sources.push(
      ...ganzhiSourceRefs.map((source) => ({ ...source })),
      ...sixSpiritSourceRefs.map((source) => ({ ...source })),
      ...strengthSourceRefs.map((source) => ({ ...source })),
    );
  }
  return sources;
}

function buildLiuyaoReading(input: {
  request: Extract<CalculationRequest, { system: "liuyao" }>;
  primary: HexagramFact;
  changed: HexagramFact | null;
  lines: LiuyaoReading["lines"];
  ganzhi: GanzhiContext | null;
}): LiuyaoReading {
  const changingLines = input.lines
    .filter((line) => line.changing)
    .map((line) => line.position);
  const display: LiuyaoTransitionalDisplay = {
    lines: lineDisplay(input.request.liuyao.lines),
    changingLines,
    primary: hexagramDisplay(input.primary),
    changed: input.changed ? hexagramDisplay(input.changed) : null,
  };

  return {
    system: "liuyao",
    schemaVersion: "omds.liuyao-reading.v1",
    schoolProfileId: parseCanonicalId("liuyao.school.jingfang-zengshan.v1"),
    lineOrder: "bottom-to-top",
    primary: input.primary,
    changed: input.changed,
    lines: input.lines,
    ganzhi: input.ganzhi,
    provenance: readingProvenance(input.ganzhi !== null),
    context: requestContext(input.request),
    display,
    assumptions: [
      "Lines are supplied and returned from bottom to top.",
      "Values use the three-coin convention: 6 old yin, 7 young yang, 8 young yin, and 9 old yang.",
      "Hidden lines are derived structurally from the primary palace base and visible primary relations.",
      input.ganzhi
        ? "Ganzhi, Six Spirits, and independent strength states use the explicit casting instant and timezone."
        : "Ganzhi, Six Spirits, and strength states are absent because no explicit casting instant and timezone were supplied.",
      "The calculation is structural and does not provide a prediction or certainty claim.",
    ],
  };
}

/** Deterministic, interpretation-free conversion of six coin-method line values. */
export class LiuyaoCalculator implements CalculatorPort {
  async calculate(request: CalculationRequest): Promise<LiuyaoReading> {
    if (request.system !== "liuyao" || !request.liuyao) {
      throw new Error("Six Liuyao line values are required.");
    }
    const values = request.liuyao.lines;
    if (values.length !== 6 || values.some((value) => ![6, 7, 8, 9].includes(value))) {
      throw new Error("Liuyao lines must contain exactly six values (6, 7, 8, or 9), bottom line first.");
    }

    const { castAt, timezone } = request.liuyao;
    const hasCastAt = castAt !== undefined;
    const hasTimezone = timezone !== undefined;
    if (hasCastAt !== hasTimezone) {
      throw new Error("castAt and timezone must be supplied together.");
    }

    const { primary, changed } = deriveHexagrams(values);
    const ganzhi: GanzhiContext | null = hasCastAt && hasTimezone
      ? computeGanzhiContext(castAt, timezone)
      : null;
    const lines = assembleLines({ values, primary, changed, ganzhi });
    return buildLiuyaoReading({ request, primary, changed, lines, ganzhi });
  }
}
