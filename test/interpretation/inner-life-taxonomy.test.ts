import { describe, expect, it } from "vitest";

import worker from "../../src/index.js";
import { DOMAIN_TAXONOMY } from "../../src/interpretation/domain-taxonomy.js";
import { COMMON_DOMAINS } from "../../src/interpretation/routing.js";
import { DOMAIN_TIER } from "../../src/interpretation/routing.js";
import { ziweiTargetPalaces, isZiweiCommonDomainMapped, ZIWEI_EXTENSION_DOMAINS } from "../../src/interpretation/domain-palace-map.js";
import { cardInScope } from "../../src/interpretation/runtime/attribution-scope.js";
import {
  BAZI_DOMAIN_UNAVAILABLE_LIMITATION, DOMAIN_LIMITATIONS, MAPPING_REVIEW_LIMITATION, domainLimitations,
} from "../../src/interpretation/runtime/domain-limitations.js";
import type { CommonDomain } from "../../src/interpretation/domain-taxonomy.js";
import type { ReadingContractV2 } from "../../src/reports/v2-types.js";
import { CLOSED_BLOCK_TEXT, INNER_LIFE_CARD_ID, INNER_LIFE_DOMAIN } from "../support/closed-block-2b.js";

/**
 * Wave 2b taxonomy regression (design section 6): the ninth common domain inner_life_leisure is part of the enum,
 * of DOMAIN_TAXONOMY (with the same value as its Ziwei method domain) and of the get_service_capabilities payload.
 * The existing eight-domain pin in test/domain-taxonomy.test.ts ("keeps eight common domains (wave 2b is skipped)")
 * is intentionally untouched here and must be updated by the implementation task.
 */
describe("inner_life_leisure in the taxonomy", () => {
  it("COMMON_DOMAINS contains it and has nine values", () => {
    expect(COMMON_DOMAINS as readonly string[]).toContain(INNER_LIFE_DOMAIN);
    expect(COMMON_DOMAINS).toHaveLength(9);
  });

  it("DOMAIN_TAXONOMY has an entry whose Ziwei method domain is inner_life_leisure and which names no Bazi or Liuyao domain", () => {
    const entry = DOMAIN_TAXONOMY.find(({ commonDomain }) => (commonDomain as string) === INNER_LIFE_DOMAIN);
    expect(entry).toBeDefined();
    expect(entry!.methodDomains.ziwei).toEqual([INNER_LIFE_DOMAIN]);
    expect(entry!.methodDomains.bazi ?? []).toEqual([]);
    expect(entry!.methodDomains.liuyao ?? []).toEqual([]);
  });

  it("get_service_capabilities.domainTaxonomy lists it", async () => {
    const response = await worker.fetch(new Request("https://inner-lens.test/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 91, method: "tools/call", params: { name: "get_service_capabilities", arguments: {} } }),
    }), {} as never, {} as never);
    const body = await response.text();
    const rpc = JSON.parse(body.replace("event: message\ndata: ", "")) as { result: { content: { text: string }[] } };
    const capabilities = JSON.parse(rpc.result.content[0]!.text) as { domainTaxonomy: { commonDomain: string }[] };
    expect(capabilities.domainTaxonomy.map(({ commonDomain }) => commonDomain)).toContain(INNER_LIFE_DOMAIN);
  });
});

/** Task 4b-i: the routing, limitation, palace-map and card-scope tables that make the ninth value usable (cards, rules, renderer come later). */
describe("inner_life_leisure in the routing tables (Task 4b-i)", () => {
  const domain = INNER_LIFE_DOMAIN as CommonDomain;
  const contract = (language: "vi" | "en") => ({ commonDomain: domain, language }) as unknown as ReadingContractV2;

  it("DOMAIN_TIER is structure-only", () => {
    expect(DOMAIN_TIER[domain]).toBe("structure-only");
  });

  it("DOMAIN_LIMITATIONS carries L verbatim in vi and en", () => {
    expect(DOMAIN_LIMITATIONS[domain]).toEqual({ vi: CLOSED_BLOCK_TEXT.vi.limitation, en: CLOSED_BLOCK_TEXT.en.limitation });
  });

  it("domainLimitations for ziwei is [L, MAPPING_REVIEW_LIMITATION] in both languages", () => {
    for (const language of ["vi", "en"] as const) {
      expect(domainLimitations("ziwei", contract(language))).toEqual([CLOSED_BLOCK_TEXT[language].limitation, MAPPING_REVIEW_LIMITATION[language]]);
    }
  });

  it("domainLimitations for bazi is [L, BAZI_DOMAIN_UNAVAILABLE_LIMITATION] (L is per domain, applied to every system like STRUCTURE_ONLY)", () => {
    for (const language of ["vi", "en"] as const) {
      expect(domainLimitations("bazi", contract(language))).toEqual([CLOSED_BLOCK_TEXT[language].limitation, BAZI_DOMAIN_UNAVAILABLE_LIMITATION[language]]);
    }
  });

  it("Ziwei maps it to ziwei.palace.fortune and the S4 static set lists it", () => {
    expect(isZiweiCommonDomainMapped(domain)).toBe(true);
    expect(ziweiTargetPalaces(INNER_LIFE_DOMAIN, domain)).toEqual(["ziwei.palace.fortune"]);
    expect(ZIWEI_EXTENSION_DOMAINS.has(INNER_LIFE_DOMAIN)).toBe(true);
  });

  it("the inner-life card is in scope only for inner_life_leisure", () => {
    const domains = COMMON_DOMAINS as readonly CommonDomain[];
    for (const d of domains) expect(cardInScope(INNER_LIFE_CARD_ID, d), d).toBe(d === domain);
    expect(cardInScope(INNER_LIFE_CARD_ID, undefined)).toBe(false);
  });
});
