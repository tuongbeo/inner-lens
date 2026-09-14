import { normalizeForMatching } from "../text/normalize.js";

/** Lowercase, fold đ/Đ to d, strip diacritics via NFD, and remove every remaining non-alphanumeric character (fully space/case/diacritic-insensitive). */
export function normalizePlaceName(input: string): string {
  return normalizeForMatching(input);
}

export interface VietnamPlace {
  canonicalName: string;
  lat: number;
  lon: number;
}

/**
 * 63 tỉnh/thành, administrative-center coordinates (city-level precision —
 * disclosed as an approximation to the user in confirm_birth_details /
 * confirm_casting_details, never applied silently). Spot-check a sample
 * against a public source before relying on this table further; these
 * values come from general geographic knowledge, not a single cited survey.
 */
export const VIETNAM_PROVINCES: readonly VietnamPlace[] = [
  { canonicalName: "Hà Nội", lat: 21.0285, lon: 105.8542 },
  { canonicalName: "TP. Hồ Chí Minh", lat: 10.7769, lon: 106.7009 },
  { canonicalName: "Hải Phòng", lat: 20.8449, lon: 106.6881 },
  { canonicalName: "Đà Nẵng", lat: 16.0544, lon: 108.2022 },
  { canonicalName: "Cần Thơ", lat: 10.0452, lon: 105.7469 },
  { canonicalName: "An Giang", lat: 10.3860, lon: 105.4351 },
  { canonicalName: "Bà Rịa - Vũng Tàu", lat: 10.5030, lon: 107.1671 },
  { canonicalName: "Bạc Liêu", lat: 9.2941, lon: 105.7278 },
  { canonicalName: "Bắc Giang", lat: 21.2731, lon: 106.1946 },
  { canonicalName: "Bắc Kạn", lat: 22.1470, lon: 105.8348 },
  { canonicalName: "Bắc Ninh", lat: 21.1861, lon: 106.0763 },
  { canonicalName: "Bến Tre", lat: 10.2433, lon: 106.3756 },
  { canonicalName: "Bình Định", lat: 13.7830, lon: 109.2196 },
  { canonicalName: "Bình Dương", lat: 10.9804, lon: 106.6519 },
  { canonicalName: "Bình Phước", lat: 11.5364, lon: 106.9013 },
  { canonicalName: "Bình Thuận", lat: 10.9289, lon: 108.1022 },
  { canonicalName: "Cà Mau", lat: 9.1769, lon: 105.1524 },
  { canonicalName: "Cao Bằng", lat: 22.6666, lon: 106.2639 },
  { canonicalName: "Đắk Lắk", lat: 12.6667, lon: 108.0500 },
  { canonicalName: "Đắk Nông", lat: 12.0045, lon: 107.6877 },
  { canonicalName: "Điện Biên", lat: 21.3856, lon: 103.0169 },
  { canonicalName: "Đồng Nai", lat: 10.9574, lon: 106.8426 },
  { canonicalName: "Đồng Tháp", lat: 10.4593, lon: 105.6318 },
  { canonicalName: "Gia Lai", lat: 13.9833, lon: 108.0000 },
  { canonicalName: "Hà Giang", lat: 22.8025, lon: 104.9784 },
  { canonicalName: "Hà Nam", lat: 20.5417, lon: 105.9139 },
  { canonicalName: "Hà Tĩnh", lat: 18.3559, lon: 105.8877 },
  { canonicalName: "Hải Dương", lat: 20.9373, lon: 106.3145 },
  { canonicalName: "Hậu Giang", lat: 9.7845, lon: 105.4700 },
  { canonicalName: "Hòa Bình", lat: 20.8171, lon: 105.3376 },
  { canonicalName: "Hưng Yên", lat: 20.6464, lon: 106.0512 },
  { canonicalName: "Khánh Hòa", lat: 12.2388, lon: 109.1967 },
  { canonicalName: "Kiên Giang", lat: 10.0125, lon: 105.0808 },
  { canonicalName: "Kon Tum", lat: 14.3545, lon: 108.0076 },
  { canonicalName: "Lai Châu", lat: 22.3964, lon: 103.4703 },
  { canonicalName: "Lâm Đồng", lat: 11.9404, lon: 108.4583 },
  { canonicalName: "Lạng Sơn", lat: 21.8530, lon: 106.7610 },
  { canonicalName: "Lào Cai", lat: 22.4809, lon: 103.9755 },
  { canonicalName: "Long An", lat: 10.5330, lon: 106.4130 },
  { canonicalName: "Nam Định", lat: 20.4341, lon: 106.1675 },
  { canonicalName: "Nghệ An", lat: 18.6733, lon: 105.6922 },
  { canonicalName: "Ninh Bình", lat: 20.2506, lon: 105.9744 },
  { canonicalName: "Ninh Thuận", lat: 11.5674, lon: 108.9899 },
  { canonicalName: "Phú Thọ", lat: 21.3227, lon: 105.4023 },
  { canonicalName: "Phú Yên", lat: 13.0955, lon: 109.2929 },
  { canonicalName: "Quảng Bình", lat: 17.4696, lon: 106.5905 },
  { canonicalName: "Quảng Nam", lat: 15.5736, lon: 108.4740 },
  { canonicalName: "Quảng Ngãi", lat: 15.1214, lon: 108.8044 },
  { canonicalName: "Quảng Ninh", lat: 20.9600, lon: 107.0736 },
  { canonicalName: "Quảng Trị", lat: 16.8163, lon: 107.1004 },
  { canonicalName: "Sóc Trăng", lat: 9.6003, lon: 105.9800 },
  { canonicalName: "Sơn La", lat: 21.3272, lon: 103.9145 },
  { canonicalName: "Tây Ninh", lat: 11.3352, lon: 106.1099 },
  { canonicalName: "Thái Bình", lat: 20.4463, lon: 106.3365 },
  { canonicalName: "Thái Nguyên", lat: 21.5928, lon: 105.8442 },
  { canonicalName: "Thanh Hóa", lat: 19.8067, lon: 105.7852 },
  { canonicalName: "Thừa Thiên Huế", lat: 16.4637, lon: 107.5909 },
  { canonicalName: "Tiền Giang", lat: 10.3600, lon: 106.3600 },
  { canonicalName: "Trà Vinh", lat: 9.9347, lon: 106.3452 },
  { canonicalName: "Tuyên Quang", lat: 21.8237, lon: 105.2280 },
  { canonicalName: "Vĩnh Long", lat: 10.2537, lon: 105.9722 },
  { canonicalName: "Vĩnh Phúc", lat: 21.3089, lon: 105.6049 },
  { canonicalName: "Yên Bái", lat: 21.7229, lon: 104.9111 },
];

/** Colloquial names that are not spelling variants of their canonical entry (normalization alone cannot bridge them). */
const ALIASES: Readonly<Record<string, string>> = {
  "saigon": "TP. Hồ Chí Minh",
  "hochiminhcity": "TP. Hồ Chí Minh",
  "thanhphohochiminh": "TP. Hồ Chí Minh",
  "tphcm": "TP. Hồ Chí Minh",
};

export interface PlaceLookupResult extends VietnamPlace {
  timezone: "Asia/Ho_Chi_Minh";
  matchType: "exact" | "partial";
}

function toResult(place: VietnamPlace, matchType: "exact" | "partial"): PlaceLookupResult {
  return { ...place, timezone: "Asia/Ho_Chi_Minh", matchType };
}

export function lookupVietnamPlace(input: string): PlaceLookupResult | null {
  const normalizedInput = normalizePlaceName(input);
  const aliasInput = normalizePlaceName(input.replace(/,\s*(?:Vietnam|Việt Nam)\s*$/iu, ""));
  if (!normalizedInput) return null;

  const aliasTarget = ALIASES[aliasInput];
  if (aliasTarget) {
    const place = VIETNAM_PROVINCES.find((candidate) => candidate.canonicalName === aliasTarget);
    if (place) return toResult(place, aliasInput === normalizedInput ? "exact" : "partial");
  }

  for (const place of VIETNAM_PROVINCES) {
    if (normalizePlaceName(place.canonicalName) === normalizedInput) return toResult(place, "exact");
  }

  const partialMatches = VIETNAM_PROVINCES.filter((place) => {
    const normalizedName = normalizePlaceName(place.canonicalName);
    return normalizedName.includes(normalizedInput) || normalizedInput.includes(normalizedName);
  });
  if (partialMatches.length === 1) return toResult(partialMatches[0]!, "partial");

  return null;
}
