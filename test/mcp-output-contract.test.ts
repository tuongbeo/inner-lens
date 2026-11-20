import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createServer } from "../src/server/create-server.js";

/**
 * The official SDK client validates `structuredContent` against the `outputSchema` published by
 * `tools/list` and throws MCP error -32602 on a mismatch. A host that validates would reject any
 * result that drifts from the declared schema, so every calculator tool is called through it here.
 */
describe("published output schemas accept real calculator results", () => {
  let client: Client;

  beforeAll(async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await createServer().connect(serverTransport);
    client = new Client({ name: "contract-test", version: "1" });
    await client.connect(clientTransport);
    await client.listTools();
  });

  afterAll(async () => {
    await client.close();
  });

  async function profile(system: "ziwei" | "bazi") {
    const birth = { system, subjectName: "Nguyễn Văn A", birthDate: "1991-02-01", birthTime: "19:45", timezone: "Asia/Ho_Chi_Minh", gender: "M" };
    const confirmation = await client.callTool({ name: "confirm_birth_details", arguments: birth });
    const { confirmationToken } = confirmation.structuredContent as { confirmationToken: string };
    return client.callTool({ name: "generate_personal_profile", arguments: { ...birth, confirmationToken } });
  }

  it.each(["ziwei", "bazi"] as const)("generate_personal_profile (%s)", async (system) => {
    const result = await profile(system);
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toHaveProperty("canonicalResult");
  });

  it("calculate_liuyao_chart", async () => {
    const result = await client.callTool({
      name: "calculate_liuyao_chart",
      arguments: { lines: [7, 8, 9, 7, 6, 8], question: "Có nên nhận lời mời làm việc mới không?", confirmedQuestion: true },
    });
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toHaveProperty("interpretationPolicy");
  });
  it("cast_liuyao", async () => {
    const cast = { castAtLocal: "2026-11-20T09:30:00", timezone: "Asia/Ho_Chi_Minh" };
    const confirmation = await client.callTool({ name: "confirm_casting_details", arguments: cast });
    const { confirmationToken } = confirmation.structuredContent as { confirmationToken: string };
    const result = await client.callTool({
      name: "cast_liuyao",
      arguments: { ...cast, question: "Có nên nhận lời mời làm việc mới không?", confirmedQuestion: true, confirmationToken },
    });
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toHaveProperty("interpretationPolicy");
  });
  it("confirm_birth_details with open choices", async () => {
    const result = await client.callTool({
      name: "confirm_birth_details",
      arguments: { system: "ziwei", subjectName: "Nguyễn Văn An", birthDate: "2023-02-10", birthTime: "23:40", timezone: "Asia/Ho_Chi_Minh", gender: "M", calendar: "lunar", timeBasis: "civil" },
    });
    expect(result.isError).toBeFalsy();
    const summary = (result.structuredContent as { confirmationSummary: string }).confirmationSummary;
    expect(summary).toContain("Lựa chọn cần bạn xác nhận:");
  });
});
