import { describe, it, expect, beforeEach } from "vitest";
import {
  formatCurrency,
  formatDate,
  formatLargeNumber,
} from "./formatters";
import { setFormatSettings } from "./formatSettings";

beforeEach(() => {
  setFormatSettings({
    default_currency: "USD",
    default_locale: "en",
    timezone: "UTC",
  });
});

describe("formatters", () => {
  it("uses the configured default currency", () => {
    expect(formatCurrency(1234.5)).toBe("1,234.50 USD");
    expect(formatCurrency(1234)).toBe("1,234 USD");
  });

  it("prefixes lempiras and omits decimals for whole amounts", () => {
    expect(formatCurrency(10, "HNL")).toBe("L 10");
    expect(formatCurrency(188750, "HNL")).toBe("L 188,750");
    expect(formatCurrency(188750.5, "HNL")).toBe("L 188,750.50");
  });

  it("renders compact amounts with abbreviations", () => {
    expect(formatCurrency(1985948, { currency: "HNL", compact: true })).toBe(
      "L 1.99M"
    );
    expect(formatCurrency(200000000, { currency: "HNL", compact: true })).toBe(
      "L 200M"
    );
    expect(formatCurrency(188750, { currency: "HNL", compact: true })).toBe(
      "L 188.75K"
    );
    expect(formatCurrency(0, { currency: "HNL", compact: true })).toBe("L 0");
    expect(formatCurrency(null, { compact: true })).toBe("—");
  });

  it("uses the configured currency without string replacement", () => {
    setFormatSettings({ default_currency: "GTQ", default_locale: "en" });
    expect(formatCurrency(1234)).toBe("Q 1,234");
    expect(formatCurrency(1985948, { compact: true })).toBe("Q 1.99M");
  });

  it("uses the configured locale for large numbers", () => {
    expect(formatLargeNumber(999.5)).toBe("999.5");
    expect(formatLargeNumber(1234.5)).toBe("1.2K");
  });

  it("uses the configured locale and timezone for dates", () => {
    expect(formatDate("2026-01-15T12:00:00Z")).toBe("Jan 15, 2026");
    expect(formatDate("2026-01-15")).toBe("Jan 15, 2026");
  });
});
