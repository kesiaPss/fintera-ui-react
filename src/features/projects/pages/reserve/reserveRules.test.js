import { describe, it, expect } from "vitest";
import {
  minimumReserveAmount,
  validateClient,
  validateReserveAmount,
} from "./reserveRules";

const t = (key, params) =>
  params
    ? `${key}:${params.amount ?? ""}:${params.currency ?? ""}:${
        params.percent ?? ""
      }`
    : key;

describe("minimumReserveAmount", () => {
  it("computes the percentage of the prima", () => {
    expect(minimumReserveAmount(100000, 50)).toBe(50000);
    expect(minimumReserveAmount(0, 50)).toBe(0);
    expect(minimumReserveAmount("not-a-number", 50)).toBe(0);
  });
});

describe("validateReserveAmount", () => {
  it("requires a positive amount", () => {
    expect(validateReserveAmount("", 100000, 50, t, "HNL")).toBe(
      "reservations.reserveAmountRequired"
    );
    expect(validateReserveAmount(0, 100000, 50, t, "HNL")).toBe(
      "reservations.reserveAmountRequired"
    );
  });

  it("skips the percentage rules when there is no prima (bank/cash)", () => {
    expect(validateReserveAmount(1, 0, 50, t, "HNL")).toBe("");
  });

  it("blocks reserves below the configured percentage of the prima", () => {
    expect(validateReserveAmount(49999, 100000, 50, t, "HNL")).toBe(
      "reservations.minReserveAmount:50000:HNL:50"
    );
  });

  it("blocks reserves above the prima", () => {
    expect(validateReserveAmount(100001, 100000, 50, t, "HNL")).toBe(
      "reservations.reserveExceedsPrima"
    );
  });

  it("accepts reserves between the percentage minimum and the prima", () => {
    expect(validateReserveAmount(50000, 100000, 50, t, "HNL")).toBe("");
    expect(validateReserveAmount(100000, 100000, 50, t, "HNL")).toBe("");
    expect(validateReserveAmount(75000, 100000, 50, t, "HNL")).toBe("");
  });
});

describe("validateClient", () => {
  it("accepts a selected existing client", () => {
    expect(
      validateClient({ selectedUser: { id: 7 }, fullName: "", phone: "", identity: "" }, t)
    ).toBe("");
  });

  it("requires the new client's name, phone and identity", () => {
    expect(
      validateClient({ selectedUser: null, fullName: "", phone: "", identity: "" }, t)
    ).toBe("reservations.clientRequired");
    expect(
      validateClient({ selectedUser: null, fullName: "Ana", phone: "", identity: "" }, t)
    ).toBe("reservations.clientRequired");
  });

  it("accepts a complete new client", () => {
    expect(
      validateClient(
        { selectedUser: null, fullName: "Ana", phone: "9999", identity: "0801" },
        t
      )
    ).toBe("");
  });
});
