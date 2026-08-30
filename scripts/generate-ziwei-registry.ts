import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { stringify } from "yaml";

import {
  ziweiStaticTables,
  type ZiweiIdentityRecord,
} from "../src/calculators/ziwei/static-tables.js";

const REVISION = "9d39f1743bf31c2b3c635c9b9556215d9c90ee2c";

function locatorFor(record: ZiweiIdentityRecord): string {
  switch (record.kind) {
    case "palace":
      return "tag:2.5.8/src/data/constants.ts#PALACES; src/i18n/locales/{zh-CN,zh-TW,vi-VN}/palace.ts";
    case "star":
      return "tag:2.5.8/src/star/{majorStar,minorStar,adjectiveStar}.ts; src/i18n/locales/{zh-CN,zh-TW,vi-VN}/star.ts";
    case "transformation":
      return "tag:2.5.8/src/data/{heavenlyStems,stars}.ts; src/i18n/locales/{zh-CN,zh-TW,vi-VN}/mutagen.ts";
    case "brightness":
      return "tag:2.5.8/src/data/stars.ts#STARS_INFO; src/i18n/locales/{zh-CN,zh-TW,vi-VN}/brightness.ts";
    case "star-type":
      return "tag:2.5.8/src/data/types/general.ts#StarType; npm:iztro@2.5.8/lib/data/types/general.d.ts#StarType; tag:2.5.8/src/star/{majorStar,minorStar,adjectiveStar}.ts";
    case "star-scope":
      return "tag:2.5.8/src/data/types/general.ts#Scope; npm:iztro@2.5.8/lib/data/types/general.d.ts#Scope; tag:2.5.8/src/star/{majorStar,minorStar,adjectiveStar}.ts";
    case "palace-relation":
      return "tag:2.5.8/src/astro/FunctionalSurpalaces.ts; OMDS chart-array modulo-12 relation contract";
    default:
      throw new Error(`Unsupported Ziwei registry kind: ${record.kind}`);
  }
}

function definition(record: ZiweiIdentityRecord) {
  return {
    id: record.id,
    system: "ziwei",
    kind: record.kind,
    labels: { ...record.labels },
    aliases: Object.fromEntries(
      Object.entries(record.aliases).map(([locale, values]) => [locale, [...values]]),
    ),
    status: "source-checked",
    sources: [{
      sourceId: "iztro",
      locator: locatorFor(record),
      revision: REVISION,
      note: "Package identity keys plus Chinese and Vietnamese labels are source-checked. English labels are neutral Inner Lens identity transliterations or structural terms, not package interpretation glosses; only aliases present in the locked package locales are retained.",
    }],
  };
}

function writeRegistry(relativePath: string, records: readonly ZiweiIdentityRecord[]): void {
  const target = join(process.cwd(), "standards", "registry", "ziwei", relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, stringify({ definitions: records.map(definition) }, { lineWidth: 0 }), "utf8");
}

writeRegistry("palaces.yaml", ziweiStaticTables.palaces);
writeRegistry("stars.yaml", [
  ...ziweiStaticTables.stars,
  ...ziweiStaticTables.starTypes,
  ...ziweiStaticTables.scopes,
]);
writeRegistry("transformations.yaml", ziweiStaticTables.transformations);
writeRegistry("brightness.yaml", ziweiStaticTables.brightness);
writeRegistry("palace-relations.yaml", ziweiStaticTables.palaceRelations);
