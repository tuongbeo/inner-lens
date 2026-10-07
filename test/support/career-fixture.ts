import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";

const birth = { birthDate: "1991-09-01", birthTime: "21:15", timezone: "Asia/Ho_Chi_Minh", gender: "M" as const };

/** Canonical Bazi and Ziwei envelopes for a male born 1991-09-01 21:15 in Ha Noi (no subject name). */
export async function buildCareerFixtures(): Promise<{ bazi: BaziProfile; ziwei: ZiweiProfile }> {
  const bazi = await new BaziCalculator().calculate({ system: "bazi", birth }) as unknown as BaziProfile;
  const ziwei = await new ZiweiCalculator().calculate({ system: "ziwei", birth }) as unknown as ZiweiProfile;
  return { bazi, ziwei };
}
