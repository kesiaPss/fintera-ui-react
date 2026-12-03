import { describe, expect, it } from "vitest";
import { shortSellerName } from "./sellerDisplayName";

describe("shortSellerName", () => {
  it("keeps names with one or two words unchanged", () => {
    expect(shortSellerName("Cristofer")).toBe("Cristofer");
    expect(shortSellerName("Cristofer Hernandez")).toBe("Cristofer Hernandez");
  });

  it("keeps the first name and the first surname", () => {
    expect(shortSellerName("Cristofer Hernandez Lopez")).toBe(
      "Cristofer Hernandez"
    );
    expect(shortSellerName("Ana Maria Perez Garcia")).toBe("Ana Maria");
  });

  it("includes surname particles instead of cutting after them", () => {
    expect(shortSellerName("Juan de la Cruz Perez")).toBe("Juan de la Cruz");
    expect(shortSellerName("Juan de la Cruz")).toBe("Juan de la Cruz");
  });

  it("normalizes extra whitespace and handles empty values", () => {
    expect(shortSellerName("  Cristofer   Hernandez   Lopez ")).toBe(
      "Cristofer Hernandez"
    );
    expect(shortSellerName("")).toBe("");
    expect(shortSellerName(null)).toBe("");
    expect(shortSellerName(undefined)).toBe("");
  });
});
