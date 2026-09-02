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
});
