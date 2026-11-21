import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";
import { buildCareerFixtures } from "./career-fixture.js";

const femaleBirth = { birthDate: "1993-03-15", birthTime: "08:30", timezone: "Asia/Ho_Chi_Minh", gender: "F" as const };

export interface RelationshipFixtures {
  male: { bazi: BaziProfile; ziwei: ZiweiProfile };
  female: { bazi: BaziProfile; ziwei: ZiweiProfile };
}

/**
 * Canonical Bazi and Ziwei envelopes for the relationship attribution flow: the male charts are the
 * career fixtures (born 1991-09-01 21:15, Ha Noi); the female charts are an anonymized subject born
 * 1993-03-15 08:30 (Asia/Ho_Chi_Minh). No subject name; gender sits at `display.input.gender`.
 */
export async function buildRelationshipFixtures(): Promise<RelationshipFixtures> {
  const male = await buildCareerFixtures();
  const bazi = await new BaziCalculator().calculate({ system: "bazi", birth: femaleBirth }) as unknown as BaziProfile;
  const ziwei = await new ZiweiCalculator().calculate({ system: "ziwei", birth: femaleBirth }) as unknown as ZiweiProfile;
  return { male, female: { bazi, ziwei } };
}
