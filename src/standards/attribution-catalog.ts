/// <reference types="node" />

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import * as OpenCC from "opencc-js";
import { parse } from "yaml";
import { omdsCatalogData } from "./generated/omds-catalog.js";
import { loadMethodActivationRegistry } from "./method-activation.js";
import { reviewedTextDigest } from "./attribution-digest.js";
import { lintAttributionDetail, lintAttributionText } from "./attribution-lint.js";
import type { AttributionRecord } from "./types.js";

/** The subset of a source-register record the attribution checks need. */
export interface AttributionSourceInfo {
  role: string;
  lineageGroup?: string;
  pinnedFiles?: readonly { path: string }[];
}

export interface AssertAttributionOptions {
  /** Source map to check against; defaults to the real `source-register.yaml` under `rootDir`. */
  sources?: ReadonlyMap<string, AttributionSourceInfo>;
  /**
   * Method card IDs allowed to own attribution records; defaults to the cards flagged
   * `attributionCatalog: true` in the generated OMDS catalog.
   */
  flaggedMethodCardIds?: ReadonlySet<string>;
}

/** Registered canonical ids by definition kind, read from the generated catalog (offline). */
function registeredIdsByKind(): ReadonlyMap<string, ReadonlySet<string>> {
  const byKind = new Map<string, Set<string>>();
  for (const definition of omdsCatalogData.definitions as readonly { id: string; kind: string }[]) {
    const ids = byKind.get(definition.kind) ?? new Set<string>();
    ids.add(definition.id);
    byKind.set(definition.kind, ids);
  }
  return byKind;
}

function defaultFlaggedMethodCardIds(): ReadonlySet<string> {
  return new Set(
    (omdsCatalogData.methodCards as readonly { id: string; attributionCatalog?: boolean }[])
      .filter((card) => card.attributionCatalog === true)
      .map((card) => card.id),
  );
}

const SCHEMA_ID = "https://inner.lens/omds/schemas/attribution.schema.json";
const ATTRIBUTIONS_DIRECTORY = join("standards", "registry", "attributions");
const CLASSICS_DIRECTORY = join("standards", "vendor", "classics");
const AUTOMATED_REVIEWER = "ai-automated-review-no-human-expert";
const UNVERIFIED_LINEAGE = "unverified";

function walkYamlFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  const files: string[] = [];
  const entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkYamlFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".yaml")) files.push(path);
  }
  return files;
}

/** Loads and schema-validates every `standards/registry/attributions/**\/*.yaml` file; a missing or empty directory is an empty catalog. */
export function loadAttributionCatalog(rootDir: string): AttributionRecord[] {
  const files = walkYamlFiles(join(rootDir, ATTRIBUTIONS_DIRECTORY));
  if (files.length === 0) return [];

  const schema = JSON.parse(readFileSync(join(rootDir, "standards", "schemas", "attribution.schema.json"), "utf8")) as object;
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(schema);
  const validate = ajv.getSchema(SCHEMA_ID);
  if (!validate) throw new Error(`Missing attribution schema ${SCHEMA_ID}`);

  const records: AttributionRecord[] = [];
  for (const file of files) {
    const document = parse(readFileSync(file, "utf8")) as unknown;
    if (!validate(document)) {
      const details = validate.errors?.map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`).join("; ");
      throw new Error(`Invalid attribution file ${file}: ${details ?? "schema validation failed"}`);
    }
    records.push(...(document as { records: AttributionRecord[] }).records);
  }
  return records;
}

function defaultSources(rootDir: string): ReadonlyMap<string, AttributionSourceInfo> {
  return loadMethodActivationRegistry(rootDir).sourceRecords;
}

/**
 * Semantic checks the schema cannot express. Errors are aggregated and each names the
 * offending record id. Quotes are compared after opencc `cn -> tw` normalisation of both
 * sides only; variants opencc does not fold (煞/殺, 尅, 葢, 嵗) must be copied exactly.
 */
export function assertAttributionCatalog(
  records: readonly AttributionRecord[],
  rootDir: string,
  options: AssertAttributionOptions = {},
): void {
  const sources = options.sources ?? defaultSources(rootDir);
  const flaggedMethodCardIds = options.flaggedMethodCardIds ?? defaultFlaggedMethodCardIds();
  const normalize = OpenCC.Converter({ from: "cn", to: "tw" });
  const pinnedCache = new Map<string, string>();
  const errors: string[] = [];
  const registeredIds = registeredIdsByKind();
  const seenIds = new Set<string>();

  const pinnedText = (sourceId: string, info: AttributionSourceInfo): string => {
    const cached = pinnedCache.get(sourceId);
    if (cached !== undefined) return cached;
    const files = info.pinnedFiles ?? [];
    if (files.length === 0) throw new Error(`source ${sourceId} has no pinned files`);
    const text = normalize(files.map((file) => readFileSync(join(rootDir, CLASSICS_DIRECTORY, file.path), "utf8")).join("\n"));
    pinnedCache.set(sourceId, text);
    return text;
  };

  for (const record of records) {
    const fail = (message: string): void => void errors.push(`${record.id}: ${message}`);

    if (seenIds.has(record.id)) fail("Duplicate attribution record id");
    seenIds.add(record.id);

    if (!flaggedMethodCardIds.has(record.methodCardId)) {
      fail(`method card ${record.methodCardId} is not flagged attributionCatalog: true`);
    }

    if (record.sources.length === 0) fail("requires at least one source");

    // A well-formed id that is not registered would leave the record inert, so every subject id must resolve.
    const checkRegistered = (field: string, kind: string, label: string, ids: readonly string[]): void => {
      for (const id of ids) {
        if (!registeredIds.get(kind)?.has(id)) fail(`${field} ${id} is not a registered ${label} id`);
      }
    };
    const checkTenGods = (field: string, ids: readonly string[]): void => checkRegistered(field, "ten-god", "Ten God", ids);

    if (record.subject.kind === "ten-god-exposed") {
      if (record.subject.tenGodId !== undefined) checkTenGods("tenGodId", [record.subject.tenGodId]);
      checkTenGods("tenGodIds", record.subject.tenGodIds ?? []);
      (record.subject.requires ?? []).forEach((requirement, index) => {
        if (requirement.kind === "ten-god-present" || requirement.kind === "ten-god-absent") {
          checkTenGods(`requires[${index}].tenGodIds`, requirement.tenGodIds);
        }
      });
    }

    if (record.subject.kind === "ziwei-palace-stars") {
      const { palaceId, starIds } = record.subject;
      checkRegistered("palaceId", "palace", "palace", [palaceId]);
      checkRegistered("starIds", "star", "star", starIds);
      (record.subject.requires ?? []).forEach((requirement, index) => {
        checkRegistered(`requires[${index}].starId`, "star", "star", [requirement.starId]);
        checkRegistered(`requires[${index}].brightnessIds`, "brightness", "brightness", requirement.brightnessIds);
        if (!starIds.includes(requirement.starId)) {
          fail(`star-brightness requirement starId ${requirement.starId} is not one of subject.starIds`);
        }
      });
    }

    if (record.subject.kind === "ziwei-annual-transformation") {
      checkRegistered("transformationId", "transformation", "transformation", [record.subject.transformationId]);
      checkRegistered("palaceId", "palace", "palace", [record.subject.palaceId]);
    }

    // Spec §5.3 / final review I2: the attributionText style lint is part of the catalog gate.
    for (const violation of lintAttributionText(record.attributionText)) fail(`attributionText ${violation}`);

    for (const violation of record.attributionDetail ? lintAttributionDetail(record.attributionDetail) : []) fail(`attributionDetail ${violation}`);

    const shortLayer = normalize(record.attributionText.normalize("NFC"));
    if (!record.sources.some((ref) => shortLayer.includes(`「${normalize(ref.quote.normalize("NFC"))}」`))) {
      fail("attributionText must contain a source quote verbatim in the bracketed form 「quote」 (after opencc cn -> tw)");
    }

    if (!record.attributionDetail && ("requires" in record.subject ? record.subject.requires ?? [] : []).some((requirement) => requirement.kind === "day-master-strong")) {
      fail(`a record using day-master-strong requires attributionDetail (its machineCondition must say the criterion is a project definition)`);
    }

    const lineages: string[] = [];
    for (const ref of record.sources) {
      const info = sources.get(ref.sourceId);
      if (!info) {
        fail(`Unknown source ${ref.sourceId}`);
        continue;
      }
      if (info.role !== "classical-text") {
        fail(`source ${ref.sourceId} must have role classical-text, found ${info.role}`);
        continue;
      }
      lineages.push(info.lineageGroup ?? UNVERIFIED_LINEAGE);
      try {
        if (!pinnedText(ref.sourceId, info).includes(normalize(ref.quote))) {
          fail(`quote not found verbatim in pinned text of ${ref.sourceId} (${ref.locator}): ${ref.quote}`);
        }
      } catch (error) {
        fail(error instanceof Error ? error.message : String(error));
      }
    }

    // `partial` / `conflict` mean the sources differ at one point, so they need two distinct sources;
    // a record only one source states is `single-source`, never a mislabelled partial.
    if (record.concordance === "partial" || record.concordance === "conflict") {
      if (new Set(record.sources.map((ref) => ref.sourceId)).size < 2) {
        fail(`concordance ${record.concordance} requires at least two distinct sources (use single-source for a one-source record)`);
      }
    }

    if (record.concordance === "single-source") {
      if (!record.attributionDetail) fail("concordance single-source requires attributionDetail");
      if (record.sources.length !== 1) fail("concordance single-source requires exactly one source");
      if (lineages.includes(UNVERIFIED_LINEAGE)) fail(`concordance single-source cannot rely on a source with lineageGroup "${UNVERIFIED_LINEAGE}"`);
    }

    if (record.concordance === "agree") {
      if (record.sources.length < 2) fail("concordance agree requires at least two sources");
      if (lineages.includes(UNVERIFIED_LINEAGE)) fail(`concordance agree cannot rely on a source with lineageGroup "${UNVERIFIED_LINEAGE}"`);
      else if (new Set(lineages).size < lineages.length) fail("concordance agree requires sources from distinct lineage groups");
    }

    if (record.attributionDetail) {
      const primary = record.sources[0] ? sources.get(record.sources[0].sourceId) : undefined;
      const primaryLineage = primary ? (primary.lineageGroup ?? UNVERIFIED_LINEAGE) : undefined;
      for (const variant of record.attributionDetail.variants) {
        const info = sources.get(variant.sourceId);
        if (!info) {
          fail(`Unknown variant source ${variant.sourceId}`);
          continue;
        }
        if (info.role !== "classical-text") {
          fail(`variant source ${variant.sourceId} must have role classical-text, found ${info.role}`);
          continue;
        }
        const lineage = info.lineageGroup ?? UNVERIFIED_LINEAGE;
        if (primaryLineage !== undefined && lineage !== primaryLineage) {
          fail(`variant source lineageGroup "${lineage}" of ${variant.sourceId} must equal the primary source lineageGroup "${primaryLineage}"`);
        }
        try {
          if (!pinnedText(variant.sourceId, info).includes(normalize(variant.quote))) {
            fail(`variant quote not found verbatim in pinned text of ${variant.sourceId} (${variant.locator}): ${variant.quote}`);
          }
        } catch (error) {
          fail(error instanceof Error ? error.message : String(error));
        }
      }
    }

    const approvals = record.reviews.filter((review) => review.reviewer === AUTOMATED_REVIEWER && review.decision === "approved");
    if (approvals.length === 0) {
      fail(`requires an approved review by ${AUTOMATED_REVIEWER}`);
    } else if (record.attributionDetail) {
      const digest = reviewedTextDigest(record);
      if (!approvals.some((review) => review.reviewedTextDigest === digest)) {
        fail(`approved review by ${AUTOMATED_REVIEWER} needs a reviewedTextDigest matching the current attributionText and attributionDetail (${digest})`);
      }
    }
  }

  if (errors.length > 0) throw new Error(`Invalid attribution catalog:\n${errors.join("\n")}`);
}
