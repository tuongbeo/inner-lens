import { describe, expect, it, vi } from "vitest";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
import { prepareInterpretation } from "../../src/interpretation/runtime/prepare-interpretation.js";
import { createServer } from "../../src/server/create-server.js";
import { installLiuyaoCallPreflight } from "../../src/server/liuyao-call-preflight.js";
import { installPrepareInterpretationCallPreflight } from "../../src/server/prepare-interpretation-call-preflight.js";

function transportFixture() {
  const sdkDispatch = vi.fn();
  const send = vi.fn(() => Promise.resolve());
  const transport = { onmessage: sdkDispatch, send, onerror: vi.fn() } as any;
  installLiuyaoCallPreflight(transport);
  installPrepareInterpretationCallPreflight(transport);
  return { sdkDispatch, send, transport };
}

async function connectedTransportFixture() {
  const server = createServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  installLiuyaoCallPreflight(serverTransport as any);
  installPrepareInterpretationCallPreflight(serverTransport as any);
  await clientTransport.start();
  return { clientTransport, server };
}

function sendAndReceive(clientTransport: InMemoryTransport, message: Record<string, unknown>): Promise<unknown> {
  return new Promise((resolve, reject) => {
    clientTransport.onerror = reject;
    clientTransport.onmessage = resolve;
    void clientTransport.send(message as any).catch(reject);
  });
}

describe("prepare_interpretation transport preflight", () => {
  it("intercepts an accessor-bearing validator call on a connected MCP server without invoking or leaking it", async () => {
    const { clientTransport, server } = await connectedTransportFixture();
    const marker = "ACCESSOR_SECRET_KEY_91";
    const getter = vi.fn(() => marker);
    const params: Record<string, unknown> = { name: "validate_interpretation_report" };
    Object.defineProperty(params, "arguments", { enumerable: true, get: getter });

    try {
      const response = await sendAndReceive(clientTransport, {
        jsonrpc: "2.0",
        id: 69,
        method: "tools/call",
        params,
      });

      expect(getter).not.toHaveBeenCalled();
      expect(response).toEqual({
        jsonrpc: "2.0",
        id: 69,
        result: {
          isError: true,
          content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
        },
      });
      expect(JSON.stringify(response)).not.toContain(marker);
    } finally {
      await clientTransport.close();
      await server.close();
    }
  });

  it("intercepts custom-prototype and cyclic validator arguments on a connected MCP server", async () => {
    const marker = "UNSAFE_VALIDATOR_ARGUMENTS_MARKER_37";
    const customPrototype = Object.setPrototypeOf({ marker }, { inherited: marker });
    const cyclic: Record<string, unknown> = { marker };
    cyclic.self = cyclic;

    for (const [index, args] of [customPrototype, cyclic].entries()) {
      const { clientTransport, server } = await connectedTransportFixture();
      try {
        const response = await sendAndReceive(clientTransport, {
          jsonrpc: "2.0",
          id: 690 + index,
          method: "tools/call",
          params: { name: "validate_interpretation_report", arguments: args },
        });
        expect(response).toEqual({
          jsonrpc: "2.0",
          id: 690 + index,
          result: {
            isError: true,
            content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
          },
        });
        expect(JSON.stringify(response)).not.toContain(marker);
      } finally {
        await clientTransport.close();
        await server.close();
      }
    }
  });

  it("does not invoke accessor or ambiguous shapes and leaves them on the composed SDK path", () => {
    const { sdkDispatch, send, transport } = transportFixture();
    const getter = vi.fn(() => {
      throw new Error("must not be called");
    });
    const params: Record<string, unknown> = { name: "prepare_interpretation" };
    Object.defineProperty(params, "arguments", { enumerable: true, get: getter });
    const accessorRequest = { jsonrpc: "2.0", id: 70, method: "tools/call", params };
    const ambiguousRequest = { jsonrpc: "2.0", id: 71, method: "tools/call", params: [] };

    transport.onmessage(accessorRequest, undefined);
    transport.onmessage(ambiguousRequest, undefined);

    expect(getter).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    expect(sdkDispatch).toHaveBeenNthCalledWith(1, accessorRequest, undefined);
    expect(sdkDispatch).toHaveBeenNthCalledWith(2, ambiguousRequest, undefined);
  });

  it("preserves the existing Liuyao invalid-input preflight when composed", () => {
    const { sdkDispatch, send, transport } = transportFixture();
    transport.onmessage({
      jsonrpc: "2.0",
      id: 72,
      method: "tools/call",
      params: { name: "calculate_liuyao_chart", arguments: { lines: [] } },
    }, undefined);

    expect(sdkDispatch).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      jsonrpc: "2.0",
      id: 72,
      result: expect.objectContaining({
        isError: true,
        structuredContent: { error: { code: "LIUYAO_INVALID_INPUT", message: "The Liuyao request is invalid." } },
      }),
    }));
  });

  it("passes a valid preparation call unchanged to the SDK dispatch", async () => {
    const { sdkDispatch, send, transport } = transportFixture();
    const request = {
      jsonrpc: "2.0",
      id: 73,
      method: "tools/call",
      params: {
        name: "prepare_interpretation",
        arguments: {
          system: "liuyao",
          canonicalResult: await new LiuyaoCalculator().calculate({
            system: "liuyao",
            liuyao: { lines: [7, 8, 9, 7, 8, 6] },
          }),
          readingContract: {
            requestType: "question",
            domains: ["question"],
            targetPeriod: null,
            language: "en",
            schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
          },
        },
      },
    };

    transport.onmessage(request, undefined);

    expect(send).not.toHaveBeenCalled();
    expect(sdkDispatch).toHaveBeenCalledWith(request, undefined);
  });

  it("returns the fixed validation envelope before SDK validation can echo hostile fields", async () => {
    const { sdkDispatch, send, transport } = transportFixture();
    const marker = "validator-preflight-hostile-marker";
    transport.onmessage({
      jsonrpc: "2.0",
      id: 74,
      method: "tools/call",
      params: {
        name: "validate_interpretation_report",
        arguments: {
          canonicalResult: {},
          readingContract: {},
          preparedContextDigest: marker,
          report: {},
          attempt: 3,
          unexpectedPersonName: marker,
        },
      },
    }, undefined);

    expect(sdkDispatch).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith({
      jsonrpc: "2.0",
      id: 74,
      result: {
        isError: true,
        content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
      },
    });
    expect(JSON.stringify(send.mock.calls)).not.toContain(marker);
  });

  it("passes a valid validation call unchanged through the composed preflights", async () => {
    const { sdkDispatch, send, transport } = transportFixture();
    const canonicalResult = await new LiuyaoCalculator().calculate({
      system: "liuyao",
      liuyao: { lines: [7, 8, 9, 7, 8, 6] },
    });
    const readingContract = {
      requestType: "question" as const,
      domains: ["question"],
      targetPeriod: null,
      language: "en" as const,
      schoolProfileId: "liuyao.school.jingfang-zengshan.v1",
    };
    const context = await prepareInterpretation({ system: "liuyao", canonicalResult, readingContract });
    const request = {
      jsonrpc: "2.0",
      id: 75,
      method: "tools/call",
      params: {
        name: "validate_interpretation_report",
        arguments: {
          canonicalResult,
          readingContract,
          preparedContextDigest: context.calculationDigest,
          report: context.reportScaffold,
          attempt: 1,
        },
      },
    };

    transport.onmessage(request, undefined);

    expect(send).not.toHaveBeenCalled();
    expect(sdkDispatch).toHaveBeenCalledWith(request, undefined);
  });
});
