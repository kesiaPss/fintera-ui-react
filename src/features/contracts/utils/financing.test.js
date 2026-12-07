import { describe, expect, it } from "vitest";
import {
  calendarMonthsBetween,
  contractFinancingSummary,
  displayPaymentTerm,
  hasPrima,
} from "./financing";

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

describe("calendarMonthsBetween", () => {
  it("counts whole calendar months and ignores time zones", () => {
    expect(
      calendarMonthsBetween("2026-03-15T16:40:00Z", "2026-11-15")
    ).toBe(8);
    expect(calendarMonthsBetween("2026-12-07", "2027-08-07")).toBe(8);
  });

  it("floors a partial month", () => {
    expect(calendarMonthsBetween("2026-03-15", "2026-11-14")).toBe(7);
  });

  it("never returns less than one for valid dates", () => {
    expect(calendarMonthsBetween("2026-03-15", "2026-03-20")).toBe(1);
  });

  it("returns zero for unusable inputs", () => {
    expect(calendarMonthsBetween("", "2026-11-15")).toBe(0);
    expect(calendarMonthsBetween("2026-03-15", undefined)).toBe(0);
  });
});

describe("displayPaymentTerm", () => {
  it("keeps the stored installment term for direct contracts", () => {
    expect(
      displayPaymentTerm({ financing_type: "direct", payment_term: 24 })
    ).toBe(24);
  });

  it("derives the months from the real dates for bank and cash", () => {
    const contract = {
      financing_type: "bank",
      payment_term: 12,
      created_at: "2026-03-15T16:40:00Z",
      max_payment_date: "2026-11-15",
    };
    expect(displayPaymentTerm(contract, {})).toBe(8);
  });

  it("falls back to the configured window without a date", () => {
    expect(
      displayPaymentTerm(
        { financing_type: "bank", payment_term: 12 },
        { bank_payment_due_months: 8 }
      )
    ).toBe(8);
    expect(
      displayPaymentTerm(
        { financing_type: "cash", payment_term: 12 },
        { cash_payment_due_months: 6 }
      )
    ).toBe(6);
  });

  it("uses the default windows when the policy is missing", () => {
    expect(displayPaymentTerm({ financing_type: "bank" }, {})).toBe(4);
    expect(displayPaymentTerm({ financing_type: "cash" }, {})).toBe(6);
  });
});
