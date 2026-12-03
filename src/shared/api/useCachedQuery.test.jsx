import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { clearQueryCache } from "./queryCache";
import { useCachedQuery } from "./useCachedQuery";

beforeEach(() => {
  clearQueryCache();
});

afterEach(() => {
  clearQueryCache();
});

describe("useCachedQuery", () => {
  it("loads data and reports loading transitions", async () => {
    const fetcher = vi.fn(async () => ({ v: 1 }));

    const { result } = renderHook(() => useCachedQuery("/x", fetcher, { ttl: 60_000 }));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ v: 1 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("serves a fresh cache on remount without a new request", async () => {
    const fetcher = vi.fn(async () => ({ v: 1 }));

    const first = renderHook(() =>
      useCachedQuery("/x", fetcher, { ttl: 60_000 })
    );
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    first.unmount();

    const second = renderHook(() =>
      useCachedQuery("/x", fetcher, { ttl: 60_000 })
    );
    await waitFor(() => expect(second.result.current.loading).toBe(false));
    expect(second.result.current.data).toEqual({ v: 1 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("keeps cached data visible and stays non-blocking when a refresh fails", async () => {
    const ok = vi.fn(async () => ({ v: 1 }));
    const { result, rerender } = renderHook(
      ({ fetcher }) =>
        useCachedQuery("/x", fetcher, { ttl: 60_000, staleWhileRevalidate: true }),
      { initialProps: { fetcher: ok } }
    );
    await waitFor(() => expect(result.current.data).toEqual({ v: 1 }));

    const failing = vi.fn(async () => {
      throw new Error("offline");
    });
    rerender({ fetcher: failing });
    act(() => result.current.refetch());

    await waitFor(() => expect(result.current.error).toBeTruthy());
    // The last known good data survives the failed refresh.
    expect(result.current.data).toEqual({ v: 1 });
    expect(result.current.loading).toBe(false);
  });

  it("refetch() bypasses the fresh cache", async () => {
    let n = 0;
    const fetcher = vi.fn(async () => ({ n: ++n }));

    const { result } = renderHook(() =>
      useCachedQuery("/x", fetcher, { ttl: 60_000 })
    );
    await waitFor(() => expect(result.current.data).toEqual({ n: 1 }));

    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.data).toEqual({ n: 2 }));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("swaps in the background refresh of a stale entry", async () => {
    const fetcher = vi.fn(async () => ({ v: 2 }));

    // Seed an already-expired entry so the hook takes the SWR path.
    const seeded = renderHook(() =>
      useCachedQuery("/x", async () => ({ v: 1 }), { ttl: 1 })
    );
    await waitFor(() => expect(seeded.result.current.data).toEqual({ v: 1 }));
    seeded.unmount();
    await new Promise((res) => setTimeout(res, 5));

    const { result } = renderHook(() =>
      useCachedQuery("/x", fetcher, { ttl: 60_000, staleWhileRevalidate: true })
    );
    // Cached value renders immediately, no loading spinner.
    expect(result.current.data).toEqual({ v: 1 });
    expect(result.current.loading).toBe(false);

    await waitFor(() => expect(result.current.data).toEqual({ v: 2 }));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("picks up writes made by another mounted consumer", async () => {
    let n = 0;
    const fetcher = vi.fn(async () => ({ v: ++n }));

    const first = renderHook(() =>
      useCachedQuery("/x", fetcher, { ttl: 60_000 })
    );
    await waitFor(() => expect(first.result.current.data).toEqual({ v: 1 }));

    // Second consumer hits the fresh cache: no extra request.
    const second = renderHook(() =>
      useCachedQuery("/x", fetcher, { ttl: 60_000 })
    );
    await waitFor(() => expect(second.result.current.data).toEqual({ v: 1 }));
    expect(fetcher).toHaveBeenCalledTimes(1);

    // A forced refetch on one consumer notifies the other through the store.
    act(() => second.result.current.refetch());
    await waitFor(() => expect(first.result.current.data).toEqual({ v: 2 }));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
