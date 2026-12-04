import { describe, expect, it } from "vitest";
import {
  formatIdentity,
  formatRTN,
  isValidIdentity,
  isValidRTN,
  onlyDigits,
} from "./identity";

describe("onlyDigits", () => {
  it("strips everything but digits", () => {
    expect(onlyDigits("0999-1999-00999-0")).toBe("09991999009990");
    expect(onlyDigits("")).toBe("");
    expect(onlyDigits(null)).toBe("");
  });
});

describe("formatIdentity", () => {
  it("groups the DNI as 4-4-5 while typing", () => {
    expect(formatIdentity("")).toBe("");
    expect(formatIdentity("0999")).toBe("0999");
    expect(formatIdentity("09991")).toBe("0999-1");
    expect(formatIdentity("09991999")).toBe("0999-1999");
    expect(formatIdentity("099919991")).toBe("0999-1999-1");
    expect(formatIdentity("0999199900999")).toBe("0999-1999-00999");
  });

  it("keeps preformatted input stable and ignores extra digits", () => {
    expect(formatIdentity("0999-1999-00999")).toBe("0999-1999-00999");
    expect(formatIdentity("0999-1999-00999123")).toBe("0999-1999-00999");
  });
});

describe("formatRTN", () => {
  it("groups the RTN as 4-4-5-1 while typing", () => {
    expect(formatRTN("")).toBe("");
    expect(formatRTN("0999")).toBe("0999");
    expect(formatRTN("09991999")).toBe("0999-1999");
    expect(formatRTN("0999199900999")).toBe("0999-1999-00999");
    expect(formatRTN("09991999009990")).toBe("0999-1999-00999-0");
  });

  it("keeps preformatted input stable and ignores extra digits", () => {
    expect(formatRTN("0999-1999-00999-0")).toBe("0999-1999-00999-0");
    expect(formatRTN("09991999009990000")).toBe("0999-1999-00999-0");
  });
});

describe("validators", () => {
  it("accepts only 13 digits for the identity", () => {
    expect(isValidIdentity("0999-1999-00999")).toBe(true);
    expect(isValidIdentity("0999199900999")).toBe(true);
    expect(isValidIdentity("0999-1999-0099")).toBe(false);
    expect(isValidIdentity("")).toBe(false);
  });

  it("accepts only 14 digits for the RTN", () => {
    expect(isValidRTN("0999-1999-00999-0")).toBe(true);
    expect(isValidRTN("09991999009990")).toBe(true);
    expect(isValidRTN("0999-1999-00999")).toBe(false);
    expect(isValidRTN("")).toBe(false);
  });
});
