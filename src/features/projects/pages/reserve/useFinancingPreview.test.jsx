import { renderHook, waitFor, act, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);

vi.mock("@/lib/apiClient", () => ({
  apiClient: { get: vi.fn() },
}));

import { apiClient } from "@/lib/apiClient";
import {
  useFinancingPreview,
  PRICING_ERROR_CODES,
} from "./useFinancingPreview";

const baseParams = {
  price: 750000,
  reserve: 5000,
  downPayment: 112500,
  paymentTerm: 12,
  financingType: "direct",
};

const renderPreview = (props = {}) =>
  renderHook(
    ({ overrides }) =>
      useFinancingPreview({
        ...baseParams,
        enabled: true,
        debounceMs: 0,
        ...overrides,
      }),
    { initialProps: { overrides: props } }
  );

beforeEach(() => {
  apiClient.get.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("useFinancingPreview", () => {
  it("requests the preview endpoint with the contract params", async () => {
    apiClient.get.mockResolvedValue({ payments: [], summary: {} });
    const { result } = renderPreview();

    await waitFor(() =>
      expect(result.current.preview).toEqual({ payments: [], summary: {} })
    );
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/v1/public/financing/preview",
      expect.objectContaining({
        params: {
          price: 750000,
          reserve: 5000,
          down_payment: 112500,
          payment_term: 12,
          financing_type: "direct",
        },
      })
    );
    expect(apiClient.get.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(result.current.error).toBeNull();
  });

  it("sends max_payment_date only when the modality collects one", async () => {
    apiClient.get.mockResolvedValue({ payments: [], summary: {} });
    const { result } = renderPreview({
      financingType: "cash",
      maxPaymentDate: "2027-02-01",
    });

    await waitFor(() =>
      expect(result.current.preview).toEqual({ payments: [], summary: {} })
    );
    expect(apiClient.get.mock.calls[0][1].params).toMatchObject({
      financing_type: "cash",
      max_payment_date: "2027-02-01",
    });
  });

  it("omits max_payment_date for modalities without a date", async () => {
    apiClient.get.mockResolvedValue({ payments: [], summary: {} });
    renderPreview({ maxPaymentDate: "" });

    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(1));
    expect(apiClient.get.mock.calls[0][1].params).not.toHaveProperty(
      "max_payment_date"
    );
  });

  it("waits for the debounce window before fetching", async () => {
    apiClient.get.mockResolvedValue({ payments: [], summary: {} });
    const { result } = renderPreview({ debounceMs: 120 });

    expect(apiClient.get).not.toHaveBeenCalled();
    await waitFor(
      () => expect(apiClient.get).toHaveBeenCalledTimes(1),
      { timeout: 2000 }
    );
    await waitFor(() => expect(result.current.preview).not.toBeNull());
  });

  it("does not fetch while disabled", async () => {
    apiClient.get.mockResolvedValue({ payments: [], summary: {} });
    const { result, rerender } = renderPreview({ enabled: false });

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(apiClient.get).not.toHaveBeenCalled();
    expect(result.current.preview).toBeNull();

    rerender({ overrides: { enabled: true } });
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(1));
  });

  it("ignores stale responses after the inputs change", async () => {
    let resolveFirst;
    apiClient.get
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      )
      .mockResolvedValueOnce({ marker: "second" });

    const { result, rerender } = renderPreview();
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(1));

    rerender({ overrides: { price: 800000 } });
    await waitFor(() =>
      expect(result.current.preview).toEqual({ marker: "second" })
    );

    await act(async () => {
      resolveFirst({ marker: "first" });
    });
    expect(result.current.preview).toEqual({ marker: "second" });
  });

  it("surfaces known pricing codes as errors and clears them on change", async () => {
    apiClient.get.mockRejectedValue({
      message: "prima baja",
      status: 400,
      code: "DOWN_PAYMENT_BELOW_MINIMUM",
      body: { min_amount: 200000, min_percent: 27 },
    });
    const { result, rerender } = renderPreview();

    await waitFor(() =>
      expect(result.current.error?.code).toBe("DOWN_PAYMENT_BELOW_MINIMUM")
    );

    rerender({ overrides: { downPayment: 300000 } });
    expect(result.current.error).toBeNull();
    expect(result.current.preview).toBeNull();
    expect(result.current.loading).toBe(true);
  });

  it("stays silent on transport failures so consumers fall back to the local plan", async () => {
    apiClient.get.mockRejectedValue(new Error("Network error"));
    const { result } = renderPreview();

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.preview).toBeNull();
  });

  it("aborts the in-flight request on unmount", async () => {
    let captured;
    apiClient.get.mockImplementation((url, options) => {
      captured = options;
      return new Promise(() => {});
    });
    const { unmount } = renderPreview();

    await waitFor(() => expect(apiClient.get).toHaveBeenCalledTimes(1));
    unmount();
    expect(captured.signal.aborted).toBe(true);
  });

  it("lists the pricing codes the wizard maps to field errors", () => {
    expect(PRICING_ERROR_CODES).toEqual(
      expect.arrayContaining([
        "DOWN_PAYMENT_BELOW_MINIMUM",
        "RESERVE_BELOW_MINIMUM_PERCENT",
        "RESERVE_ABOVE_DOWN_PAYMENT",
        "DOWN_PAYMENT_ABOVE_MAXIMUM",
        "PAYMENT_TERM_OUT_OF_RANGE",
      ])
    );
  });
});
