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

async function validationArgumentsFixture() {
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
  return {
    canonicalResult,
    readingContract,
    context,
    validatorArguments: {
      canonicalResult,
      readingContract,
      preparedContextDigest: context.preparedContextDigest,
      report: context.reportScaffold,
      attempt: 1,
    },
  };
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

  it("does not let a name accessor select the validator or expose its arguments to the connected SDK", async () => {
    const { clientTransport, server } = await connectedTransportFixture();
    const marker = "NAME_ACCESSOR_SECRET_KEY_47";
    const getter = vi.fn(() => "validate_interpretation_report");
    const params: Record<string, unknown> = {
      arguments: { [marker]: "hostile-value" },
    };
    Object.defineProperty(params, "name", { enumerable: true, get: getter });

    try {
      const response = await sendAndReceive(clientTransport, {
        jsonrpc: "2.0",
        id: 691,
        method: "tools/call",
        params,
      });

      expect(getter).not.toHaveBeenCalled();
      expect(response).toEqual({
        jsonrpc: "2.0",
        id: 691,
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

  it("owns accessor-bearing interpretation request envelopes without invoking their getters", () => {
    const marker = "ENVELOPE_ACCESSOR_SECRET_KEY_53";
    const boundaryValues = {
      jsonrpc: "2.0",
      id: 692,
      method: "tools/call",
      params: {
        name: "validate_interpretation_report",
        arguments: { [marker]: "hostile-value" },
      },
    } as const;

    for (const key of ["jsonrpc", "id", "method", "params"] as const) {
      const { sdkDispatch, send, transport } = transportFixture();
      const request: Record<string, unknown> = { ...boundaryValues };
      const getter = vi.fn(() => boundaryValues[key]);
      Object.defineProperty(request, key, { enumerable: true, get: getter });

      transport.onmessage(request, undefined);

      expect(getter).not.toHaveBeenCalled();
      expect(sdkDispatch).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledWith({
        jsonrpc: "2.0",
        id: key === "id" ? 0 : 692,
        result: {
          isError: true,
          content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
        },
      });
      expect(JSON.stringify(send.mock.calls)).not.toContain(marker);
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

  it("keeps proxy-backed validator input out of connected SDK diagnostics with the documented trap limitation", async () => {
    const { validatorArguments } = await validationArgumentsFixture();
    const marker = "PROXY_SDK_DIAGNOSTIC_MARKER_59";
    const get = vi.fn(() => {
      throw new Error(marker);
    });
    const getPrototypeOf = vi.fn(Reflect.getPrototypeOf);
    const ownKeys = vi.fn(Reflect.ownKeys);
    const getOwnPropertyDescriptor = vi.fn(Reflect.getOwnPropertyDescriptor);
    const args = new Proxy(validatorArguments, { get, getOwnPropertyDescriptor, getPrototypeOf, ownKeys });
    const { clientTransport, server } = await connectedTransportFixture();

    try {
      const response = await sendAndReceive(clientTransport, {
        jsonrpc: "2.0",
        id: 693,
        method: "tools/call",
        params: { name: "validate_interpretation_report", arguments: args },
      });

      expect(response).toEqual({
        jsonrpc: "2.0",
        id: 693,
        result: {
          isError: true,
          content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
        },
      });
      expect(JSON.stringify(response)).not.toContain(marker);
      expect(getPrototypeOf.mock.calls.length + ownKeys.mock.calls.length + getOwnPropertyDescriptor.mock.calls.length)
        .toBeGreaterThan(0);
      expect(get).not.toHaveBeenCalled();
    } finally {
      await clientTransport.close();
      await server.close();
    }
  });

  it("keeps a proxy-backed validator request envelope out of the connected SDK", async () => {
    const { validatorArguments } = await validationArgumentsFixture();
    const marker = "PROXY_ENVELOPE_MARKER_61";
    const get = vi.fn(() => {
      throw new Error(marker);
    });
    const getPrototypeOf = vi.fn(Reflect.getPrototypeOf);
    const ownKeys = vi.fn(Reflect.ownKeys);
    const getOwnPropertyDescriptor = vi.fn(Reflect.getOwnPropertyDescriptor);
    const params = new Proxy({
      name: "validate_interpretation_report",
      arguments: validatorArguments,
    }, { get, getOwnPropertyDescriptor, getPrototypeOf, ownKeys });
    const { clientTransport, server } = await connectedTransportFixture();

    try {
      const response = await sendAndReceive(clientTransport, {
        jsonrpc: "2.0",
        id: 694,
        method: "tools/call",
        params,
      });

      expect(response).toEqual({
        jsonrpc: "2.0",
        id: 694,
        result: {
          isError: true,
          content: [{ type: "text", text: "VALIDATION_UNAVAILABLE: Interpretation report validation is unavailable for this input." }],
        },
      });
      expect(JSON.stringify(response)).not.toContain(marker);
      expect(getPrototypeOf.mock.calls.length + ownKeys.mock.calls.length + getOwnPropertyDescriptor.mock.calls.length)
        .toBeGreaterThan(0);
      expect(get).not.toHaveBeenCalled();
    } finally {
      await clientTransport.close();
      await server.close();
    }
  });

  it("owns accessor-bearing preparation input but preserves the unrelated ambiguous SDK path", () => {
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
    expect(send).toHaveBeenCalledWith({
      jsonrpc: "2.0",
      id: 70,
      result: {
        isError: true,
        content: [{ type: "text", text: "PREPARATION_UNAVAILABLE: Interpretation preparation is unavailable for this result." }],
      },
    });
    expect(sdkDispatch).toHaveBeenCalledTimes(1);
    expect(sdkDispatch).toHaveBeenCalledWith(ambiguousRequest, undefined);
  });

  it("passes a normal unrelated tool call unchanged to the SDK", () => {
    const { sdkDispatch, send, transport } = transportFixture();
    const request = {
      jsonrpc: "2.0",
      id: 71,
      method: "tools/call",
      params: { name: "unrelated_tool", arguments: { value: "ordinary" } },
    };

    transport.onmessage(request, undefined);

    expect(send).not.toHaveBeenCalled();
    expect(sdkDispatch).toHaveBeenCalledWith(request, undefined);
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
    const { validatorArguments } = await validationArgumentsFixture();
    const request = {
      jsonrpc: "2.0",
      id: 75,
      method: "tools/call",
      params: {
        name: "validate_interpretation_report",
        arguments: validatorArguments,
      },
    };

    transport.onmessage(request, undefined);

    expect(send).not.toHaveBeenCalled();
    expect(sdkDispatch).toHaveBeenCalledWith(request, undefined);
  });
});
