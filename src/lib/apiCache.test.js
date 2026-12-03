import { afterEach, describe, expect, it, vi } from "vitest";
import { purgeApiCache, API_CACHE_NAME } from "./apiCache";

afterEach(() => {
  vi.unstubAllGlobals();
});

const stubCacheStorage = ({ urls = [], openError, deleteError } = {}) => {
  const deleted = [];
  const cache = {
    // Cache.keys() returns Requests, but purgeApiCache only forwards them to
    // cache.delete(), so plain { url } stand-ins are enough in jsdom.
    keys: async () => urls.map((url) => ({ url })),
    delete: async (request) => {
      if (deleteError) throw deleteError;
      deleted.push(request.url);
      return true;
    },
  };
  const open = vi.fn(async () => {
    if (openError) throw openError;
    return cache;
  });
  vi.stubGlobal("caches", { open });
  return { open, deleted };
};

describe("purgeApiCache", () => {
  it("opens the Workbox api-cache and deletes every entry", async () => {
    const { open, deleted } = stubCacheStorage({
      urls: ["https://api.test/api/v1/projects", "https://api.test/api/v1/users"],
    });

    await purgeApiCache();

    expect(open).toHaveBeenCalledWith(API_CACHE_NAME);
    expect(deleted).toEqual([
      "https://api.test/api/v1/projects",
      "https://api.test/api/v1/users",
    ]);
  });

  it("resolves without touching Cache Storage when it is unavailable", async () => {
    vi.stubGlobal("caches", undefined);

    await expect(purgeApiCache()).resolves.toBeUndefined();
  });

  it("swallows an open failure", async () => {
    stubCacheStorage({ openError: new Error("storage blocked") });

    await expect(purgeApiCache()).resolves.toBeUndefined();
  });

  it("swallows a delete failure", async () => {
    stubCacheStorage({ urls: ["https://api.test/api/v1/projects"], deleteError: new Error("nope") });

    await expect(purgeApiCache()).resolves.toBeUndefined();
  });
});
