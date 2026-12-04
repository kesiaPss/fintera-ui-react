import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearReserveDraft,
  reserveDraftKey,
  useReserveDraft,
} from "./useReserveDraft";

const KEY = "fintera:reserve-draft:14:239";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

describe("reserveDraftKey", () => {
  it("scopes the draft to the project and lot", () => {
    expect(reserveDraftKey(14, 239)).toBe(KEY);
    expect(reserveDraftKey(null, 239)).toBeNull();
    expect(reserveDraftKey(14, "")).toBeNull();
  });
});

describe("useReserveDraft", () => {
  it("restores a saved draft once the key is available", () => {
    localStorage.setItem(KEY, JSON.stringify({ step: 1, fullName: "Ana" }));
    const onRestore = vi.fn();

    const { result } = renderHook(() =>
      useReserveDraft({
        projectId: 14,
        lotId: 239,
        draft: { step: 1, fullName: "Ana" },
        onRestore,
      })
    );

    expect(result.current.restored).toBe(true);
    expect(onRestore).toHaveBeenCalledWith({ step: 1, fullName: "Ana" });
  });

  it("clamps a restored draft before returning it", () => {
    localStorage.setItem(KEY, JSON.stringify({ step: 1, downPayment: "999999" }));
    const clampDraft = vi.fn(() => ({ step: 1, downPayment: "600000" }));
    const onRestore = vi.fn();

    renderHook(() =>
      useReserveDraft({
        projectId: 14,
        lotId: 239,
        draft: { step: 1, downPayment: "600000" },
        onRestore,
        clampDraft,
      })
    );

    expect(clampDraft).toHaveBeenCalledWith({
      step: 1,
      downPayment: "999999",
    });
    expect(onRestore).toHaveBeenCalledWith({
      step: 1,
      downPayment: "600000",
    });
  });

  it("autosaves meaningful changes after the debounce", async () => {
    vi.useFakeTimers();
    const onRestore = vi.fn();

    const { rerender } = renderHook(
      ({ draft }) =>
        useReserveDraft({
          projectId: 14,
          lotId: 239,
          draft,
          onRestore,
          debounceMs: 400,
        }),
      { initialProps: { draft: { step: 0 } } }
    );

    expect(localStorage.getItem(KEY)).toBeNull();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ step: 0 });

    rerender({ draft: { step: 1 } });
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ step: 1 });
  });

  it("saves immediately with saveNow and reports the saved state", () => {
    const onRestore = vi.fn();
    const { result } = renderHook(() =>
      useReserveDraft({
        projectId: 14,
        lotId: 239,
        draft: { step: 2 },
        onRestore,
      })
    );

    let saved;
    act(() => {
      saved = result.current.saveNow();
    });

    expect(saved).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY))).toEqual({ step: 2 });
    expect(result.current.savedAt).toEqual(expect.any(Number));
  });

  it("clears the draft and cancels a pending autosave", async () => {
    const onRestore = vi.fn();
    const { result } = renderHook(() =>
      useReserveDraft({
        projectId: 14,
        lotId: 239,
        draft: { step: 2 },
        onRestore,
      })
    );

    act(() => {
      result.current.saveNow();
      result.current.clear();
    });

    expect(localStorage.getItem(KEY)).toBeNull();
    expect(result.current.savedAt).toBeNull();
    await waitFor(() => expect(localStorage.getItem(KEY)).toBeNull());
  });

  it("does nothing without a project or lot key", () => {
    const onRestore = vi.fn();
    const { result } = renderHook(() =>
      useReserveDraft({
        projectId: null,
        lotId: null,
        draft: { step: 0 },
        onRestore,
      })
    );

    expect(result.current.restored).toBe(true);
    act(() => {
      expect(result.current.saveNow()).toBe(false);
    });
    expect(onRestore).not.toHaveBeenCalled();
  });

  it("clears a stored draft by project and lot", () => {
    localStorage.setItem(KEY, JSON.stringify({ step: 2 }));

    expect(clearReserveDraft(14, 239)).toBe(true);
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
