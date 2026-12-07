import { describe, expect, it } from "vitest";
import { approvalDefaults, reservationApprovalBlocked } from "./approval";

describe("reservationApprovalBlocked", () => {
  it("blocks a reservation payment while the contract is pending", () => {
    expect(
      reservationApprovalBlocked({
        payment_type: "reservation",
        contract_status: "pending",
      })
    ).toBe(true);
  });

  it("blocks a reservation payment while the contract is submitted", () => {
    expect(
      reservationApprovalBlocked({
        payment_type: "reservation",
        contract_status: "submitted",
      })
    ).toBe(true);
  });

  it("allows a reservation payment when the flat contract_status is approved", () => {
    // Shape returned by the payments list endpoint.
    expect(
      reservationApprovalBlocked({
        payment_type: "reservation",
        contract_status: "approved",
      })
    ).toBe(false);
  });

  it("allows a reservation payment when a nested contract is approved", () => {
    // Shape used by contract-scoped payloads.
    expect(
      reservationApprovalBlocked({
        payment_type: "reservation",
        contract: { status: "approved" },
      })
    ).toBe(false);
  });

  it("prefers the flat contract_status over a nested contract", () => {
    expect(
      reservationApprovalBlocked({
        payment_type: "reservation",
        contract_status: "approved",
        contract: { status: "pending" },
      })
    ).toBe(false);
  });

  it("does not block non-reservation payments", () => {
    expect(
      reservationApprovalBlocked({
        payment_type: "installment",
        contract_status: "pending",
      })
    ).toBe(false);
  });

  it("blocks reservation payments without contract data", () => {
    expect(reservationApprovalBlocked({ payment_type: "reservation" })).toBe(
      true
    );
  });
});

describe("approvalDefaults", () => {
  it("uses the declared amount and no extra interest for a submitted collection", () => {
    expect(
      approvalDefaults({
        status: "submitted",
        amount: 195000,
        interest_amount: 5000,
        declared_amount: 95000,
      })
    ).toEqual({ amount: 95000, interest: 0 });
  });

  it("accepts a declared amount serialized as a string", () => {
    expect(
      approvalDefaults({
        status: "submitted",
        amount: 195000,
        declared_amount: "95000",
      })
    ).toEqual({ amount: 95000, interest: 0 });
  });

  it("falls back to the installment plus interest when a submitted payment has no declaration", () => {
    expect(
      approvalDefaults({
        status: "submitted",
        amount: 195000,
        interest_amount: 5000,
      })
    ).toEqual({ amount: 195000, interest: 5000 });
  });

  it("keeps the installment plus interest for pending payments", () => {
    expect(
      approvalDefaults({
        status: "pending",
        amount: 195000,
        interest_amount: 5000,
        declared_amount: 95000,
      })
    ).toEqual({ amount: 195000, interest: 5000 });
  });

  it("ignores a zero declared amount", () => {
    expect(
      approvalDefaults({
        status: "submitted",
        amount: 195000,
        declared_amount: 0,
      })
    ).toEqual({ amount: 195000, interest: 0 });
  });
});
