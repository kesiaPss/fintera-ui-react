import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearQueryCache,
  fetchQuery,
  invalidatePrefix,
  normalizeKey,
  readEntry,
  subscribe,
} from "./queryCache";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

beforeEach(() => {
  clearQueryCache();
});

afterEach(() => {
  clearQueryCache();
});

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("normalizeKey", () => {
  it("uppercases the method and sorts query params", () => {
    expect(normalizeKey("get", "/api/v1/projects?b=2&a=1")).toBe(
      "GET /api/v1/projects?a=1&b=2"
    );
  });

  it("is order-insensitive for params", () => {
    expect(normalizeKey("GET", "/x?a=1&b=2")).toBe(
      normalizeKey("GET", "/x?b=2&a=1")
    );
  });
});

describe("fetchQuery TTL", () => {
  it("serves a fresh entry without calling the fetcher", async () => {
    const fetcher = vi.fn(async () => ({ n: 1 }));

    const first = await fetchQuery("GET /x", fetcher, { ttl: 60_000 });
    const second = await fetchQuery("GET /x", fetcher, { ttl: 60_000 });

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(first).toEqual({ n: 1 });
    expect(second).toEqual({ n: 1 });
  });

  it("refetches after the TTL expires", async () => {
    let n = 0;
    const fetcher = vi.fn(async () => ({ n: ++n }));

    await fetchQuery("GET /x", fetcher, { ttl: 1 });
    await sleep(15);
    const later = await fetchQuery("GET /x", fetcher, { ttl: 1 });

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(later).toEqual({ n: 2 });
  });

  it("never caches with the default ttl of 0", async () => {
    const fetcher = vi.fn(async () => ({}));

    await fetchQuery("GET /x", fetcher);
    await fetchQuery("GET /x", fetcher);

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("force bypasses a fresh entry", async () => {
    const fetcher = vi.fn(async () => ({}));

    await fetchQuery("GET /x", fetcher, { ttl: 60_000 });
    await fetchQuery("GET /x", fetcher, { ttl: 60_000, force: true });

    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});

describe("in-flight deduplication", () => {
  it("shares one request between concurrent identical calls", async () => {
    const { promise, resolve } = deferred();
    const fetcher = vi.fn(() => promise);

    const a = fetchQuery("GET /x", fetcher, { ttl: 1000 });
    const b = fetchQuery("GET /x", fetcher, { ttl: 1000 });
    resolve({ shared: true });

    expect(await a).toEqual({ shared: true });
    expect(await b).toEqual({ shared: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("stores the result once for both callers", async () => {
    const fetcher = vi.fn(async () => ({ v: 1 }));

    await Promise.all([
      fetchQuery("GET /x", fetcher, { ttl: 1000 }),
      fetchQuery("GET /x", fetcher, { ttl: 1000 }),
    ]);

    expect(readEntry("GET /x").data).toEqual({ v: 1 });
  });
});

describe("invalidatePrefix", () => {
  it("drops entries whose URL starts with the prefix only", async () => {
    const projects = vi.fn(async () => ({ list: true }));
    const users = vi.fn(async () => ({ list: true }));
    await fetchQuery("GET /api/v1/projects?page=1", projects, { ttl: 60_000 });
    await fetchQuery("GET /api/v1/users/stats", users, { ttl: 60_000 });

    invalidatePrefix("/api/v1/projects");

    await fetchQuery("GET /api/v1/projects?page=1", projects, { ttl: 60_000 });
    await fetchQuery("GET /api/v1/users/stats", users, { ttl: 60_000 });
    expect(projects).toHaveBeenCalledTimes(2);
    expect(users).toHaveBeenCalledTimes(1);
  });

  it("prevents an in-flight response from overwriting fresh server state", async () => {
    const { promise, resolve } = deferred();
    const fetcher = vi.fn(() => promise);
    const started = fetchQuery("GET /api/v1/projects", fetcher, { ttl: 60_000 });

    invalidatePrefix("/api/v1/projects");
    resolve({ stale: true });
    await started;

    expect(readEntry("GET /api/v1/projects")).toBeUndefined();
  });

  it("does not discard a response fetched after the invalidation", async () => {
    invalidatePrefix("/api/v1/projects");

    await fetchQuery("GET /api/v1/projects", async () => ({ fresh: true }), {
      ttl: 60_000,
    });

    expect(readEntry("GET /api/v1/projects").data).toEqual({ fresh: true });
  });
});

describe("staleWhileRevalidate", () => {
  it("resolves cached data immediately and delivers the refresh", async () => {
    const { promise, resolve } = deferred();
    const fetcher = vi.fn(() => promise);
    const onRefreshed = vi.fn();

    await fetchQuery("GET /x", async () => ({ v: 1 }), { ttl: 1 });
    await sleep(15);

    const returned = fetchQuery("GET /x", fetcher, {
      ttl: 60_000,
      staleWhileRevalidate: true,
      onRefreshed,
    });
    expect(await returned).toEqual({ v: 1 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(onRefreshed).not.toHaveBeenCalled();

    resolve({ v: 2 });
    await promise;
    await waitForRefresh();
    expect(onRefreshed).toHaveBeenCalledWith({ v: 2 });
  });

  it("reports background failures through onError without rejecting", async () => {
    const onError = vi.fn();
    const fetcher = vi.fn(() => Promise.reject(new Error("offline")));

    await fetchQuery("GET /x", async () => ({ v: 1 }), { ttl: 1 });
    await sleep(15);

    const returned = fetchQuery("GET /x", fetcher, {
      ttl: 60_000,
      staleWhileRevalidate: true,
      onError,
    });

    await expect(returned).resolves.toEqual({ v: 1 });
    await waitForRefresh();
    expect(onError).toHaveBeenCalled();
  });
});

// Lets the startFetch promise chain (fetcher result -> write -> subscribers)
// drain before asserting on callbacks.
const waitForRefresh = () => sleep(20);

describe("store internals", () => {
  it("evicts least-recently-used entries past the cap", async () => {
    for (let i = 0; i < 64; i++) {
      await fetchQuery(`GET /x/${i}`, async () => ({ i }), { ttl: 60_000 });
    }
    await fetchQuery("GET /x/0", async () => ({ i: 0 }), { ttl: 60_000 });
    const fetcher = vi.fn(async () => ({ i: 64 }));
    await fetchQuery("GET /x/64", fetcher, { ttl: 60_000 });

    expect(fetcher).toHaveBeenCalledTimes(1);
    // 64 is the LRU cap: the oldest untouched entry ("/x/1") is gone, so
    // fetching it hits the network again.
    const refetch = vi.fn(async () => ({ i: 1 }));
    await fetchQuery("GET /x/1", refetch, { ttl: 60_000 });
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("notifies subscribers when a write lands", async () => {
    const listener = vi.fn();
    subscribe("GET /x", listener);

    await fetchQuery("GET /x", async () => ({ v: 1 }), { ttl: 1000 });

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
