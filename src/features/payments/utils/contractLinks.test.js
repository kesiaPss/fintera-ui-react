import { describe, expect, it } from "vitest";
import {
  contractDetailPath,
  contractSchedulePath,
  paymentContractGuid,
} from "./contractLinks";

describe("payment contract links", () => {
  it("reads the guid from the nested contract", () => {
    expect(paymentContractGuid({ contract: { guid: "nested-guid" } })).toBe(
      "nested-guid"
    );
  });

  it("falls back to the flat contract_guid", () => {
    expect(paymentContractGuid({ contract_guid: "flat-guid" })).toBe("flat-guid");
  });

  it("prefers the nested contract guid", () => {
    expect(
      paymentContractGuid({
        contract: { guid: "nested-guid" },
        contract_guid: "flat-guid",
      })
    ).toBe("nested-guid");
  });

  it("returns an empty string when the payment has no contract", () => {
    expect(paymentContractGuid({})).toBe("");
    expect(paymentContractGuid(null)).toBe("");
  });

  it("builds the contract detail and schedule paths", () => {
    expect(contractDetailPath("abc")).toBe("/contracts/abc");
    expect(contractSchedulePath("abc")).toBe("/contracts/abc?tab=cronograma");
  });
});
