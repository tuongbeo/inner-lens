import { describe, expect, it } from "vitest";

import { publicSiteResponse } from "../src/site/public-site.js";

describe("public website", () => {
  it.each(["/", "/privacy", "/privacy/", "/terms", "/support"])("serves %s", async (path) => {
    const response = publicSiteResponse(path);
    expect(response?.status).toBe(200);
    expect(response?.headers.get("content-type")).toContain("text/html");
    expect(response?.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(await response?.text()).toContain("Inner Lens");
  });

  it("does not claim unknown paths", () => {
    expect(publicSiteResponse("/not-a-page")).toBeUndefined();
  });

  it("publishes stable policy and support links from the home page", async () => {
    const html = await publicSiteResponse("/")?.text();
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('href="/terms"');
    expect(html).toContain('href="/support"');
  });
});
