import { describe, expect, it, vi } from "vitest";
import { authApi } from "./api";
import { apiClient } from "@/lib/apiClient";

vi.mock("@/lib/apiClient", () => ({
  apiClient: {
    post: vi.fn().mockResolvedValue({}),
  },
}));

describe("authApi.impersonate", () => {
  it("posts to the user impersonate endpoint", async () => {
    apiClient.post.mockResolvedValueOnce({ token: "t", user: { id: 7 } });

    const result = await authApi.impersonate(7);

    expect(apiClient.post).toHaveBeenCalledWith("/api/v1/users/7/impersonate");
    expect(result).toEqual({ token: "t", user: { id: 7 } });
  });
});
