import { describe, expect, it } from "vitest";

import worker from "../../src/index.js";
import { DOMAIN_TAXONOMY } from "../../src/interpretation/domain-taxonomy.js";
import { COMMON_DOMAINS } from "../../src/interpretation/routing.js";
import { INNER_LIFE_DOMAIN } from "../support/closed-block-2b.js";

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
