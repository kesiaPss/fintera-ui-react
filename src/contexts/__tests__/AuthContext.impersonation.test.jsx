/**
 * @vitest-environment jsdom
 */
import { useContext } from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AuthContext, {
  AuthProvider,
  IMPERSONATION_STORAGE_KEY,
} from "../AuthContext";
import { authApi } from "../../features/auth/api";
import { clearQueryCache } from "../../shared/api/queryCache";
import { purgeApiCache } from "../../lib/apiCache";
import { setAuthToken } from "../../lib/apiClient";

vi.mock("../../lib/apiClient", () => ({
  setAuthToken: vi.fn(),
}));

vi.mock("../../lib/apiCache", () => ({
  purgeApiCache: vi.fn(),
}));

vi.mock("../../shared/api/queryCache", () => ({
  clearQueryCache: vi.fn(),
}));

vi.mock("../../features/auth/api", () => ({
  authApi: {
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    impersonate: vi.fn(),
  },
}));

// Tokens named "*-expired-*" decode as past-expiry; everything else is fresh.
vi.mock("jwt-decode", () => ({
  jwtDecode: vi.fn((token) => {
    const now = Math.floor(Date.now() / 1000);
    return String(token).includes("expired")
      ? { exp: now - 120 }
      : { exp: now + 3600 };
  }),
}));

let ctx;
const Probe = () => {
  ctx = useContext(AuthContext);
  return null;
};

const ADMIN = { id: 99, role: "admin", full_name: "Admin" };
const SELLER = { id: 7, role: "seller", full_name: "Ana Seller" };

const seedAdminSession = (token = "admin-token") => {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(ADMIN));
  localStorage.setItem("refresh_token", "admin-refresh");
};

const mount = async () => {
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );
  await waitFor(() => expect(ctx?.loading).toBe(false));
};

const startImpersonation = async () => {
  authApi.impersonate.mockResolvedValueOnce({
    token: "seller-token",
    refresh_token: "seller-refresh",
    user: SELLER,
  });
  let result;
  await act(async () => {
    result = await ctx.impersonate(SELLER.id);
  });
  return result;
};

// Seeds a mid-impersonation state directly (seller session active, admin stash
// possibly expired) so mount hydration never interferes.
const seedImpersonatedState = ({ adminToken = "admin-token" } = {}) => {
  localStorage.setItem("token", "seller-token");
  localStorage.setItem("user", JSON.stringify(SELLER));
  localStorage.setItem("refresh_token", "seller-refresh");
  sessionStorage.setItem(
    IMPERSONATION_STORAGE_KEY,
    JSON.stringify({
      token: adminToken,
      refresh_token: "admin-refresh",
      user: JSON.stringify(ADMIN),
    })
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  ctx = undefined;
});

describe("AuthContext impersonation swap", () => {
  it("stashes the admin session and publishes the seller session on success", async () => {
    seedAdminSession();
    await mount();

    const result = await startImpersonation();

    expect(result).toEqual({ success: true, user: SELLER });
    expect(JSON.parse(sessionStorage.getItem(IMPERSONATION_STORAGE_KEY))).toEqual({
      token: "admin-token",
      refresh_token: "admin-refresh",
      user: JSON.stringify(ADMIN),
    });
    expect(localStorage.getItem("token")).toBe("seller-token");
    expect(JSON.parse(localStorage.getItem("user"))).toEqual(SELLER);
    expect(localStorage.getItem("refresh_token")).toBe("seller-refresh");
    expect(clearQueryCache).toHaveBeenCalled();
    expect(purgeApiCache).toHaveBeenCalled();
    expect(setAuthToken).toHaveBeenCalledWith("seller-token");
    expect(ctx.impersonating).toBe(true);
    expect(ctx.user).toEqual(SELLER);
  });

  it("leaves the session untouched when the server rejects the request", async () => {
    seedAdminSession();
    await mount();

    authApi.impersonate.mockRejectedValueOnce({ message: "forbidden", status: 403 });
    let result;
    await act(async () => {
      result = await ctx.impersonate(SELLER.id);
    });

    expect(result.success).toBe(false);
    expect(result.status).toBe(403);
    expect(sessionStorage.getItem(IMPERSONATION_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem("token")).toBe("admin-token");
    expect(ctx.user).toEqual(ADMIN);
    expect(ctx.impersonating).toBe(false);
  });

  it("hydrates impersonating from the stash on mount", async () => {
    seedAdminSession();
    sessionStorage.setItem(
      IMPERSONATION_STORAGE_KEY,
      JSON.stringify({ token: "admin-token", user: JSON.stringify(ADMIN) })
    );
    localStorage.setItem("token", "seller-token");
    localStorage.setItem("user", JSON.stringify(SELLER));

    await mount();

    expect(ctx.impersonating).toBe(true);
    expect(ctx.user).toEqual(SELLER);
  });
});

describe("AuthContext stopImpersonating", () => {
  it("restores a still-valid admin session without refreshing", async () => {
    seedAdminSession();
    await mount();
    await startImpersonation();

    let result;
    await act(async () => {
      result = await ctx.stopImpersonating();
    });

    expect(result).toEqual({ success: true });
    expect(localStorage.getItem("token")).toBe("admin-token");
    expect(JSON.parse(localStorage.getItem("user"))).toEqual(ADMIN);
    expect(sessionStorage.getItem(IMPERSONATION_STORAGE_KEY)).toBeNull();
    expect(authApi.refresh).not.toHaveBeenCalled();
    expect(ctx.user).toEqual(ADMIN);
    expect(ctx.impersonating).toBe(false);
  });

  it("refreshes the admin session when the stashed token is expired", async () => {
    seedImpersonatedState({ adminToken: "admin-token-expired" });
    await mount();
    expect(ctx.impersonating).toBe(true);

    authApi.refresh.mockResolvedValueOnce({
      token: "admin-token-2",
      user: ADMIN,
      refresh_token: "admin-refresh-2",
    });

    let result;
    await act(async () => {
      result = await ctx.stopImpersonating();
    });

    expect(result).toEqual({ success: true });
    expect(authApi.refresh).toHaveBeenCalledWith("admin-refresh");
    expect(localStorage.getItem("token")).toBe("admin-token-2");
  });

  it("logs out fully when the expired admin session cannot be refreshed", async () => {
    seedImpersonatedState({ adminToken: "admin-token-expired" });
    await mount();
    expect(ctx.impersonating).toBe(true);

    authApi.refresh.mockRejectedValueOnce({ message: "gone" });

    let result;
    await act(async () => {
      result = await ctx.stopImpersonating();
    });

    expect(result).toEqual({ success: false });
    expect(localStorage.getItem("token")).toBeNull();
    expect(ctx.user).toBeNull();
    expect(ctx.impersonating).toBe(false);
  });

  it("logs out when no stashed session exists", async () => {
    seedAdminSession();
    await mount();

    let result;
    await act(async () => {
      result = await ctx.stopImpersonating();
    });

    expect(result).toEqual({ success: false });
    expect(ctx.user).toBeNull();
  });
});

describe("AuthContext unauthorized handling while impersonating", () => {
  it("restores the admin session once on 401 and ends normally after", async () => {
    seedAdminSession();
    await mount();
    await startImpersonation();

    act(() => {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    });

    await waitFor(() => expect(ctx.user).toEqual(ADMIN));
    expect(ctx.impersonating).toBe(false);

    act(() => {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    });

    await waitFor(() => expect(ctx.user).toBeNull());
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("logout while impersonating ends both sessions", async () => {
    seedAdminSession();
    await mount();
    await startImpersonation();

    act(() => ctx.logout());

    expect(localStorage.getItem("token")).toBeNull();
    expect(sessionStorage.getItem(IMPERSONATION_STORAGE_KEY)).toBeNull();
    expect(ctx.impersonating).toBe(false);
    expect(ctx.user).toBeNull();
  });
});
