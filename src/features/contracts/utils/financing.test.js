import { describe, expect, it } from "vitest";
import { contractFinancingSummary, hasPrima } from "./financing";

describe("hasPrima", () => {
  it("is true for direct and bank, false for cash", () => {
    expect(hasPrima("direct")).toBe(true);
    expect(hasPrima("bank")).toBe(true);
    expect(hasPrima("cash")).toBe(false);
    expect(hasPrima(undefined)).toBe(false);
  });
});

describe("contractFinancingSummary", () => {
  it("subtracts the prima for prima-bearing contracts", () => {
    const summary = contractFinancingSummary({
      amount: 300000,
      down_payment: 90000,
      reserve_amount: 45000,
      financing_type: "bank",
    });
    expect(summary.prima).toBe(90000);
    expect(summary.primaBalance).toBe(45000);
    expect(summary.financed).toBe(210000);
  });

  it("keeps the reserve-only breakdown for cash", () => {
    const summary = contractFinancingSummary({
      amount: 300000,
      down_payment: 0,
      reserve_amount: 45000,
      financing_type: "cash",
    });
    expect(summary.prima).toBe(0);
    expect(summary.primaBalance).toBe(0);
    expect(summary.financed).toBe(255000);
  });

  it("renders legacy zero-prima bank contracts without a prima row", () => {
    const summary = contractFinancingSummary({
      amount: 300000,
      down_payment: 0,
      reserve_amount: 45000,
      financing_type: "bank",
    });
    expect(summary.hasPrima).toBe(false);
    expect(summary.financed).toBe(255000);
  });
});
