import { describe, expect, it, vi } from "vitest";

import { LiuyaoCalculator } from "../../src/calculators/liuyao-calculator.js";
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

describe("prepare_interpretation transport preflight", () => {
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
});
