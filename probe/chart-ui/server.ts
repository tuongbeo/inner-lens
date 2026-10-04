import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { PROBE_WIDGET_HTML } from "./generated/widget-html.js";
import { MAX_PROBE_KB, PROBE_TOOL_NAME, PROBE_WIDGET_URI } from "./protocol.js";

/** Same payload on two channels with different markers, so the widget can tell which one it received. */
export function buildProbeResult(kb: number, nonce: string) {
  const filler = "x".repeat(kb * 1024);
  return {
    content: [{ type: "text" as const, text: `Probe result ${nonce} (kb=${kb}).` }],
    structuredContent: { marker: `S-${nonce}`, filler },
    _meta: { marker: `M-${nonce}`, filler },
  };
}

export function createProbeServer(): McpServer {
  const server = new McpServer({ name: "inner-lens-chart-probe", version: "0.0.0" });

  server.registerResource(
    "probe-widget",
    PROBE_WIDGET_URI,
    {
      title: "Inner Lens chart probe",
      description: "Throwaway widget that reports what window.openai exposes.",
      mimeType: "text/html+skybridge",
      _meta: {
        "openai/widgetDescription": "Diagnostic widget with fictional data only.",
        "openai/widgetPrefersBorder": true,
        "openai/widgetCSP": { connect_domains: [], resource_domains: [] },
      },
    },
    async () => ({ contents: [{ uri: PROBE_WIDGET_URI, mimeType: "text/html+skybridge", text: PROBE_WIDGET_HTML }] }),
  );

  server.registerTool(
    PROBE_TOOL_NAME,
    {
      description: "Return fictional probe data on structuredContent and _meta, padded by kb kilobytes each.",
      inputSchema: { kb: z.number().int().min(0).max(MAX_PROBE_KB).default(0) },
      annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
      _meta: {
        "openai/outputTemplate": PROBE_WIDGET_URI,
        "openai/toolInvocation/invoking": "Đang chạy probe…",
        "openai/toolInvocation/invoked": "Probe đã chạy xong",
      },
    },
    async ({ kb }) => buildProbeResult(kb, crypto.randomUUID()),
  );

  return server;
}
