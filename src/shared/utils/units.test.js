// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  areaUnitLabel,
  convertArea,
  convertAreaFromM2,
  linearUnitLabel,
  normalizeMeasurementUnit,
} from "./units";

describe("measurement unit labels", () => {
  it("normalizes supported aliases", () => {
    expect(normalizeMeasurementUnit("")).toBe("m2");
    expect(normalizeMeasurementUnit("m²")).toBe("m2");
    expect(normalizeMeasurementUnit("ft²")).toBe("ft2");
    expect(normalizeMeasurementUnit("varas2")).toBe("vara2");
    expect(normalizeMeasurementUnit("varas²")).toBe("vara2");
  });

  it("returns area labels", () => {
    expect(areaUnitLabel("m2")).toBe("m²");
    expect(areaUnitLabel("ft2")).toBe("ft²");
    expect(areaUnitLabel("vara2")).toBe("varas²");
    expect(areaUnitLabel(undefined)).toBe("m²");
  });

  it("returns linear labels", () => {
    expect(linearUnitLabel("m2")).toBe("m");
    expect(linearUnitLabel("ft2")).toBe("ft");
    expect(linearUnitLabel("vara2")).toBe("varas");
    expect(linearUnitLabel(undefined)).toBe("m");
  });
});

describe("convertArea", () => {
  it("converts 200 m² to the project unit", () => {
    expect(convertArea(200, "m2", "m2")).toBe(200);
    expect(convertArea(200, "m2", "ft2")).toBe(2152.78);
    expect(convertArea(200, "m2", "vara2")).toBe(286.2);
  });

  it("converts back to square meters", () => {
    expect(convertArea(286.2, "vara2", "m2")).toBe(200);
    expect(convertArea(2152.78, "ft2", "m2")).toBe(200);
  });

  it("normalizes aliases and falls back to m² for unknown units", () => {
    expect(convertArea(200, "varas2", "varas²")).toBe(200);
    expect(convertArea(200, "m2", "acre")).toBe(200);
  });

  it("treats missing values as zero", () => {
    expect(convertArea(undefined, "m2", "ft2")).toBe(0);
    expect(convertArea(NaN, "m2", "ft2")).toBe(0);
  });
});

describe("convertAreaFromM2", () => {
  it("converts square meters into the given unit", () => {
    expect(convertAreaFromM2(200, "m2")).toBe(200);
    expect(convertAreaFromM2(200, "ft2")).toBe(2152.78);
    expect(convertAreaFromM2(200, "varas²")).toBe(286.2);
    expect(convertAreaFromM2(200, undefined)).toBe(200);
  });
});
