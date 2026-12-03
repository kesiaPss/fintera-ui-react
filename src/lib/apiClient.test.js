import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deriveResourcePrefix, request, setAuthToken } from "./apiClient";
import { purgeApiCache } from "./apiCache";
import {
  clearQueryCache,
  fetchQuery,
  readEntry,
} from "@/shared/api/queryCache";

vi.mock("./apiCache", () => ({
  API_CACHE_NAME: "api-cache",
  IMAGE_CACHE_NAME: "image-cache",
  purgeApiCache: vi.fn(),
}));

const jsonResponse = (status, body = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: () => "application/json" },
  text: async () => JSON.stringify(body),
});

describe("apiClient auth handling", () => {
  beforeEach(() => {
    setAuthToken(null);
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setAuthToken(null);
    localStorage.clear();
  });

  it("falls back to the persisted token before the context hydrates", async () => {
    localStorage.setItem("token", "stored-token");
    fetch.mockResolvedValue(jsonResponse(200, { ok: true }));

    await request("/api/v1/notifications");

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe(
      "Bearer stored-token"
    );
  });

  it("does not broadcast an unauthorized event for an anonymous 401", async () => {
    const listener = vi.fn();
    window.addEventListener("auth:unauthorized", listener);
    fetch.mockResolvedValue(jsonResponse(401, { error: "Unauthorized" }));

    await expect(request("/api/v1/notifications")).rejects.toMatchObject({
      status: 401,
    });

    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener("auth:unauthorized", listener);
  });

  it("broadcasts unauthorized when the request carried a token", async () => {
    const listener = vi.fn();
    window.addEventListener("auth:unauthorized", listener);
    setAuthToken("current-token");
    fetch.mockResolvedValue(jsonResponse(401, { error: "Unauthorized" }));

    await expect(request("/api/v1/notifications")).rejects.toMatchObject({
      status: 401,
    });

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("auth:unauthorized", listener);
  });

  it("serializes query params and drops empty values", async () => {
    fetch.mockResolvedValue(jsonResponse(200, {}));

    await request("/api/v1/payments", {
      params: { page: 2, status: "submitted", search: "" },
    });

    expect(fetch.mock.calls[0][0]).toContain(
      "/api/v1/payments?page=2&status=submitted"
    );
  });

  it("returns the raw Response in raw-response mode", async () => {
    const raw = {
      ok: true,
      status: 200,
      headers: { get: () => "application/pdf" },
    };
    fetch.mockResolvedValue(raw);

    const result = await request("/api/v1/historical_sales/1/evidence", {
      responseType: "response",
    });

    expect(result).toBe(raw);
  });

  it("returns non-ok statuses untouched in raw-response mode", async () => {
    const raw = { ok: false, status: 404, headers: { get: () => "" } };
    fetch.mockResolvedValue(raw);

    const result = await request("/api/v1/historical_sales/1/evidence", {
      responseType: "response",
    });

    expect(result).toBe(raw);
  });

  it("exposes the API error code on rejected responses", async () => {
    fetch.mockResolvedValue(
      jsonResponse(503, { error: "No hay vendedores activos", code: "NO_ACTIVE_SELLERS" })
    );

    await expect(request("/api/v1/projects/1/lots/2/contracts")).rejects.toMatchObject({
      status: 503,
      code: "NO_ACTIVE_SELLERS",
    });
  });

  it("defaults the error code to null when the body has none", async () => {
    fetch.mockResolvedValue(jsonResponse(400, { error: "Bad request" }));

    await expect(request("/api/v1/projects")).rejects.toMatchObject({
      status: 400,
      code: null,
    });
  });

  it("still broadcasts 401 in raw-response mode", async () => {
    const listener = vi.fn();
    window.addEventListener("auth:unauthorized", listener);
    setAuthToken("current-token");
    fetch.mockResolvedValue(jsonResponse(401, { error: "Unauthorized" }));

    await expect(
      request("/api/v1/historical_sales/1/evidence", {
        responseType: "response",
      })
    ).rejects.toMatchObject({ status: 401 });

    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("auth:unauthorized", listener);
  });
});

describe("api cache invalidation", () => {
  beforeEach(() => {
    setAuthToken("current-token");
    purgeApiCache.mockClear();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setAuthToken(null);
  });

  it("purges the service worker API cache after a successful write", async () => {
    fetch.mockResolvedValue(jsonResponse(201, { project: { id: 1 } }));

    await request("/api/v1/projects", { body: { name: "A" } });

    expect(purgeApiCache).toHaveBeenCalledTimes(1);
  });

  it("purges after a successful PUT in raw-response mode", async () => {
    fetch.mockResolvedValue(jsonResponse(200, {}));

    await request("/api/v1/projects/1", {
      method: "PUT",
      body: { name: "B" },
      responseType: "response",
    });

    expect(purgeApiCache).toHaveBeenCalledTimes(1);
  });

  it("does not purge for GET responses", async () => {
    fetch.mockResolvedValue(jsonResponse(200, { projects: [] }));

    await request("/api/v1/projects");

    expect(purgeApiCache).not.toHaveBeenCalled();
  });

  it("does not purge when the write fails", async () => {
    fetch.mockResolvedValue(jsonResponse(500, { error: "boom" }));

    await expect(
      request("/api/v1/projects", { body: { name: "A" } })
    ).rejects.toMatchObject({ status: 500 });

    expect(purgeApiCache).not.toHaveBeenCalled();
  });
});

describe("query cache invalidation on writes", () => {
  beforeEach(() => {
    clearQueryCache();
    setAuthToken("current-token");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setAuthToken(null);
    clearQueryCache();
  });

  it("derives the resource root from the endpoint", () => {
    expect(deriveResourcePrefix("/api/v1/projects/7/lots?page=2")).toBe(
      "/api/v1/projects"
    );
    expect(deriveResourcePrefix("/api/v1/branding/logo")).toBe(
      "/api/v1/branding"
    );
    expect(deriveResourcePrefix("/health")).toBe("/health");
  });

  it("invalidates cached GETs of the mutated resource", async () => {
    await fetchQuery("GET /api/v1/projects?page=1", async () => ({ ok: 1 }), {
      ttl: 60_000,
    });
    expect(readEntry("GET /api/v1/projects?page=1")).toBeDefined();
    fetch.mockResolvedValue(jsonResponse(201, { id: 9 }));

    await request("/api/v1/projects", { body: { name: "A" } });

    expect(readEntry("GET /api/v1/projects?page=1")).toBeUndefined();
  });

  it("honors an explicit invalidate option and keeps it out of fetch config", async () => {
    await fetchQuery("GET /api/v1/reports/commissions?start_date=1", async () => ({}), {
      ttl: 60_000,
    });
    fetch.mockResolvedValue(jsonResponse(200, {}));

    await request("/api/v1/contracts/abc/commission/pay", {
      method: "PATCH",
      body: {},
      invalidate: ["/api/v1/reports", "/api/v1/contracts"],
    });

    expect(
      readEntry("GET /api/v1/reports/commissions?start_date=1")
    ).toBeUndefined();
    expect(fetch.mock.calls[0][1]).not.toHaveProperty("invalidate");
  });

  it("leaves the query cache untouched for GETs and failed writes", async () => {
    await fetchQuery("GET /api/v1/projects", async () => ({}), { ttl: 60_000 });
    fetch.mockResolvedValue(jsonResponse(200, {}));
    await request("/api/v1/projects");
    expect(readEntry("GET /api/v1/projects")).toBeDefined();

    fetch.mockResolvedValue(jsonResponse(400, { error: "bad" }));
    await expect(
      request("/api/v1/projects", { body: {} })
    ).rejects.toMatchObject({ status: 400 });
    expect(readEntry("GET /api/v1/projects")).toBeDefined();
  });
});
