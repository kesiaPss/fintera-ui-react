import { describe, it, expect } from "vitest";
import {
  minimumReserveAmount,
  pricingErrorToFieldError,
  validateClient,
  validateRequiredDocuments,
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

  it("validates the cash reserve against the derived policy prima", () => {
    // The wizard passes the policy prima (price × down_payment_min_percent)
    // for cash, so the same rules apply without a prima field.
    expect(validateReserveAmount(44999, 90000, 50, t, "HNL")).toBe(
      "reservations.minReserveAmount:45000:HNL:50"
    );
    expect(validateReserveAmount(90001, 90000, 50, t, "HNL")).toBe(
      "reservations.reserveExceedsPrima"
    );
    expect(validateReserveAmount(45000, 90000, 50, t, "HNL")).toBe("");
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

const previewT = (key, params = {}) => {
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}=${value}`)
    .join(":");
  return entries ? `${key}:${entries}` : key;
};

const previewCtx = {
  t: previewT,
  currency: "HNL",
  minPrimaAmount: 150000,
  maxPrimaAmount: 600000,
  minReserve: 75000,
  minReservePercent: 50,
  downPaymentMinPercent: 20,
  downPaymentMaxPercent: 80,
  paymentTermMin: 3,
  paymentTermMax: 24,
};

describe("pricingErrorToFieldError", () => {
  it("returns null without a known pricing code", () => {
    expect(pricingErrorToFieldError(null, previewCtx)).toBeNull();
    expect(
      pricingErrorToFieldError({ code: "SOMETHING_ELSE" }, previewCtx)
    ).toBeNull();
  });

  it("prefers server-provided details for the prima bounds", () => {
    expect(
      pricingErrorToFieldError(
        {
          code: "DOWN_PAYMENT_BELOW_MINIMUM",
          body: { min_amount: 200000, min_percent: 27 },
        },
        previewCtx
      )
    ).toEqual({
      field: "downPayment",
      message:
        "reservations.downPaymentBelowMin:amount=200000:percent=27:currency=HNL",
    });

    expect(
      pricingErrorToFieldError(
        { code: "DOWN_PAYMENT_ABOVE_MAXIMUM", max_amount: 500000 },
        previewCtx
      )
    ).toEqual({
      field: "downPayment",
      message:
        "reservations.downPaymentAboveMax:amount=500000:percent=80:currency=HNL",
    });
  });

  it("falls back to the locally computed bounds when details are missing", () => {
    expect(
      pricingErrorToFieldError({ code: "DOWN_PAYMENT_BELOW_MINIMUM" }, previewCtx)
    ).toEqual({
      field: "downPayment",
      message:
        "reservations.downPaymentBelowMin:amount=150000:percent=20:currency=HNL",
    });
  });

  it("maps reserve and term codes to the matching fields", () => {
    expect(
      pricingErrorToFieldError(
        { code: "RESERVE_BELOW_MINIMUM_PERCENT", body: { min_amount: 70000, min_percent: 45 } },
        previewCtx
      )
    ).toEqual({
      field: "reserveAmount",
      message:
        "reservations.minReserveAmount:amount=70000:percent=45:currency=HNL",
    });

    expect(
      pricingErrorToFieldError(
        { code: "RESERVE_ABOVE_DOWN_PAYMENT" },
        previewCtx
      ).message
    ).toBe("reservations.reserveExceedsPrima");

    expect(
      pricingErrorToFieldError(
        { code: "PAYMENT_TERM_OUT_OF_RANGE", body: { min_amount: 6, max_amount: 36 } },
        previewCtx
      )
    ).toEqual({
      field: "paymentTerm",
      message: "reservations.paymentTermRange:min=6:max=36",
    });
  });
});

describe("validateRequiredDocuments", () => {
  it("never blocks optional documents", () => {
    expect(
      validateRequiredDocuments(
        {
          requireIdentity: false,
          requireTax: false,
          dniDocument: null,
          rtnDocument: null,
        },
        previewT
      )
    ).toEqual({});
  });

  it("blocks each required document kind independently", () => {
    expect(
      validateRequiredDocuments(
        {
          requireIdentity: true,
          requireTax: true,
          dniDocument: null,
          rtnDocument: null,
        },
        previewT
      )
    ).toEqual({
      dniDocument: "reservations.sellerWizard.documentsRequired.identity",
      rtnDocument: "reservations.sellerWizard.documentsRequired.rtn",
    });
  });

  it("accepts the attached file for each satisfied requirement", () => {
    expect(
      validateRequiredDocuments(
        {
          requireIdentity: true,
          requireTax: true,
          dniDocument: { name: "dni.png" },
          rtnDocument: { name: "rtn.pdf" },
        },
        previewT
      )
    ).toEqual({});
  });
});
