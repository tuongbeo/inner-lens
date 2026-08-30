import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { createServer } from "./server/create-server.js";
import { publicSiteResponse } from "./site/public-site.js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, mcp-session-id, mcp-protocol-version",
};

function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(corsHeaders)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function handleMcp(request: Request) {
  // A new server/transport for every request makes the endpoint explicitly
  // stateless: no profile, chart, or session data survives an invocation.
  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  await server.connect(transport);
  return transport.handleRequest(request);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/.well-known/openai-apps-challenge") {
      return new Response("8QeiMVV_w3-pdDJgSCFSVJYwdBPCtv33gFrXEMRB0sQ", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
    if (url.pathname === "/health" && request.method === "GET") {
      return Response.json({ status: "ok", service: "inner-lens", persistence: "none" }, { headers: corsHeaders });
    }
    if (url.pathname === "/mcp") return withCors(await handleMcp(request));
    if (request.method === "GET") {
      const page = publicSiteResponse(url.pathname);
      if (page) return page;
    }
    return new Response("Not found", { status: 404, headers: corsHeaders });
  },
} satisfies ExportedHandler;
