import { ZiweiCalculator } from "../../src/calculators/ziwei-calculator.js";
import { BaziCalculator } from "../../src/calculators/bazi-calculator.js";
import type { BaziProfile } from "../../src/calculators/bazi/types.js";
import type { ZiweiProfile } from "../../src/calculators/ziwei/types.js";

/**
 * Anonymized charts for wave 2b (no subject name), after test/support/career-fixture.ts.
 *
 *  - male / female: 1991-09-01 21:15 Asia/Ho_Chi_Minh. Phúc Đức (ziwei.palace.fortune) holds one major star
 *    (tian-tong) plus minor and adjective stars (wen-chang, long-chi, tian-yue-moon, xun-kong, tian-ku).
 *  - acentricMale ("vô chính diệu" at Phúc Đức): found by scanning the anonymous birth dates
 *    1991-09-01 .. 1991-09-28 at 21:15 (then 08:30) with ZiweiCalculator, gender M, same timezone, and taking
 *    the first chart whose ziwei.palace.fortune holds no star of type ziwei.star-type.major. First hit:
 *    1991-09-03 21:15 (fortune stars: wen-chang, long-chi, tian-yue-moon, xun-kong, tian-ku, all non-major).
 *    {@link assertAcentric} re-checks that property so a calculator change fails loudly here.
 *  - twoMajorMale: 1991-09-05 21:15 (found by the same scan): Phúc Đức holds two major stars, to test the full-set rule.
 */
const place = { birthTime: "21:15", timezone: "Asia/Ho_Chi_Minh" } as const;

async function ziwei(birthDate: string, gender: "M" | "F"): Promise<ZiweiProfile> {
  return await new ZiweiCalculator().calculate({ system: "ziwei", birth: { birthDate, gender, ...place } }) as unknown as ZiweiProfile;
}

export interface InnerLifeFixtures {
  male: ZiweiProfile;
  female: ZiweiProfile;
  acentricMale: ZiweiProfile;
  twoMajorMale: ZiweiProfile;
  baziMale: BaziProfile;
}

let cached: Promise<InnerLifeFixtures> | undefined;

export function buildInnerLifeFixtures(): Promise<InnerLifeFixtures> {
  cached ??= (async () => {
    const [male, female, acentricMale, twoMajorMale, baziMale] = await Promise.all([
      ziwei("1991-09-01", "M"),
      ziwei("1991-09-01", "F"),
      ziwei("1991-09-03", "M"),
    ziwei("1991-09-05", "M"),
      new BaziCalculator().calculate({ system: "bazi", birth: { birthDate: "1991-09-01", gender: "M", ...place } }) as unknown as Promise<BaziProfile>,
    ]);
    return { male, female, acentricMale, twoMajorMale, baziMale };
  })();
  return cached;
}

type StarLike = { typeId: string };
type PalaceLike = { palaceId: string; stars: StarLike[] };

/** Index in `palaces` of the palace with the given id. */
export function palaceIndex(profile: ZiweiProfile, palaceId: string): number {
  const index = (profile as unknown as { palaces: PalaceLike[] }).palaces.findIndex((palace) => palace.palaceId === palaceId);
  if (index < 0) throw new Error(`palace ${palaceId} missing`);
  return index;
}

export function majorStarCount(profile: ZiweiProfile, palaceId: string): number {
  const palaces = (profile as unknown as { palaces: PalaceLike[] }).palaces;
  return palaces[palaceIndex(profile, palaceId)]!.stars.filter((star) => star.typeId === "ziwei.star-type.major").length;
}
