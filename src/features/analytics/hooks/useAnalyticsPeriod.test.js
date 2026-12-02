import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAnalyticsPeriod } from "./useAnalyticsPeriod";

// Pin "today" by injecting a stable now through a wrapper is not supported by
// the hook signature; instead the hook freezes Date() at first render, so we
// fake the timer for determinism.
const NOW = new Date(2026, 10, 11, 15, 0, 0); // Nov 11 2026

afterEach(() => vi.useRealTimers());

describe("useAnalyticsPeriod", () => {
  it("defaults to the current year up to today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result } = renderHook(() => useAnalyticsPeriod());
    expect(result.current.mode).toBe("year");
    expect(result.current.period.startDate).toBe("2026-01-01");
    expect(result.current.period.endDate).toBe("2026-11-11");
    vi.useRealTimers();
  });

  it("derives the same range shifted one year back", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result } = renderHook(() => useAnalyticsPeriod());
    expect(result.current.period.prevStartDate).toBe("2025-01-01");
    expect(result.current.period.prevEndDate).toBe("2025-11-11");
    vi.useRealTimers();
  });

  it("computes month mode", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result } = renderHook(() => useAnalyticsPeriod());
    act(() => result.current.setMode("month"));
    expect(result.current.period.startDate).toBe("2026-11-01");
    expect(result.current.period.endDate).toBe("2026-11-30");
    expect(result.current.period.prevStartDate).toBe("2025-11-01");
    expect(result.current.period.prevEndDate).toBe("2025-11-30");
    vi.useRealTimers();
  });

  it("computes quarter mode", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result } = renderHook(() => useAnalyticsPeriod());
    act(() => result.current.setMode("quarter"));
    expect(result.current.period.startDate).toBe("2026-10-01");
    expect(result.current.period.endDate).toBe("2026-12-31");
    expect(result.current.period.quarter).toBe(4);
    vi.useRealTimers();
  });

  it("steps the anchor by mode", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result } = renderHook(() => useAnalyticsPeriod());
    act(() => result.current.step(-1));
    expect(result.current.period.year).toBe(2025);
    expect(result.current.period.startDate).toBe("2025-01-01");
    // A past year spans the whole calendar year
    expect(result.current.period.endDate).toBe("2025-12-31");
    act(() => result.current.step(1));
    expect(result.current.period.year).toBe(2026);
    vi.useRealTimers();
  });

  it("accepts a custom range", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result } = renderHook(() => useAnalyticsPeriod());
    act(() =>
      result.current.applyCustomRange(
        new Date(2026, 4, 15),
        new Date(2026, 6, 20)
      )
    );
    expect(result.current.mode).toBe("custom");
    expect(result.current.period.startDate).toBe("2026-05-15");
    expect(result.current.period.endDate).toBe("2026-07-20");
    expect(result.current.period.prevStartDate).toBe("2025-05-15");
    expect(result.current.period.prevEndDate).toBe("2025-07-20");
    vi.useRealTimers();
  });

  it("labels ranges like Ene–Nov 2026", () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    const { result } = renderHook(() => useAnalyticsPeriod());
    expect(result.current.period.label).toBe("Ene–Nov 2026");
    expect(result.current.period.prevLabel).toBe("Ene–Nov 2025");
    act(() => result.current.setMode("month"));
    expect(result.current.period.label).toBe("Nov 2026");
    vi.useRealTimers();
  });
});
