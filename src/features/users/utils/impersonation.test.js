import { describe, expect, it } from "vitest";
import { canImpersonate } from "./impersonation";

const ADMIN = { id: 1, role: "admin" };
const seller = (overrides = {}) => ({
  id: 7,
  role: "seller",
  status: "active",
  email: "ana@example.com",
  ...overrides,
});

describe("canImpersonate", () => {
  it("allows an admin to impersonate an active seller", () => {
    expect(canImpersonate(ADMIN, seller())).toBe(true);
  });

  it("rejects non-admin viewers", () => {
    for (const viewer of [
      { id: 2, role: "seller" },
      { id: 3, role: "user" },
      null,
    ]) {
      expect(canImpersonate(viewer, seller())).toBe(false);
    }
  });

  it("rejects ineligible targets", () => {
    expect(canImpersonate(ADMIN, { id: 8, role: "admin" })).toBe(false);
    expect(canImpersonate(ADMIN, { id: 9, role: "user" })).toBe(false);
    expect(canImpersonate(ADMIN, seller({ status: "inactive" }))).toBe(false);
    expect(
      canImpersonate(ADMIN, seller({ status: undefined, is_active: false }))
    ).toBe(false);
    expect(
      canImpersonate(
        ADMIN,
        seller({
          historical_client: true,
          email: "historico+1@fintera.local",
        })
      )
    ).toBe(false);
    expect(canImpersonate(ADMIN, null)).toBe(false);
  });

  it("never offers self-impersonation", () => {
    expect(canImpersonate(ADMIN, seller({ id: 1 }))).toBe(false);
  });

  it("blocks re-impersonation while already impersonating", () => {
    expect(
      canImpersonate(ADMIN, seller(), { impersonating: true })
    ).toBe(false);
  });
});
