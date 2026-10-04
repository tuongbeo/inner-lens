import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("distributable plugin connection", () => {
  it("uses the public HTTPS MCP endpoint rather than loopback", () => {
    const config = JSON.parse(readFileSync(new URL("../.mcp.json", import.meta.url), "utf8"));
    const endpoint = new URL(config.mcpServers["inner-lens"].url);

    expect(endpoint.protocol).toBe("https:");
    expect(endpoint.hostname).toBe("inner.lens.io.vn");
    expect(endpoint.pathname).toBe("/mcp");
    expect(["localhost", "127.0.0.1", "::1"]).not.toContain(endpoint.hostname);
  });

  it("keeps the registered App connection required for the production MCP server", () => {
    const app = JSON.parse(readFileSync(new URL("../.app.json", import.meta.url), "utf8"));

    expect(app.apps["inner-lens"]).toEqual({
      id: "plugin_asdk_app_6a8cf17622b081919d6a8b27deed4004",
      category: "Lifestyle",
      required: true,
    });
  });
});
