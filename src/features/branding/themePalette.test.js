import { describe, it, expect, vi, afterEach } from "vitest";
import {
  DEFAULT_THEME,
  colorName,
  contrastRatio,
  createEmptyOverrides,
  effectivePalette,
  extractLogoColors,
  normalizeHex,
  overridePalette,
  paletteFromBranding,
  paletteToBranding,
  quantizePixels,
  readableForeground,
  suggestPalette,
  themeEquals,
} from "./themePalette";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("themePalette", () => {
  it("normalizes valid hex values and rejects invalid ones", () => {
    expect(normalizeHex("22c55e")).toBe("#22C55E");
    expect(normalizeHex("  #22C55E  ")).toBe("#22C55E");
    expect(normalizeHex("#12345")).toBeNull();
    expect(normalizeHex("red")).toBeNull();
    expect(normalizeHex(null)).toBeNull();
  });

  it("quantizes opaque pixels and ranks saturated colors first", () => {
    const data = new Uint8ClampedArray([
      255, 255, 255, 255,
      255, 255, 255, 255,
      34, 197, 94, 255,
      34, 197, 94, 255,
      15, 23, 42, 255,
    ]);

    const colors = quantizePixels(data, { max: 3 });

    expect(colors[0].name).toBe("green");
    expect(colors.some((color) => color.hex === "#FFFFFF")).toBe(true);
    expect(colors.every((color) => color.hex.startsWith("#"))).toBe(true);
  });

  it("ignores transparent pixels", () => {
    const data = new Uint8ClampedArray([34, 197, 94, 0, 34, 197, 94, 0]);
    expect(quantizePixels(data)).toEqual([]);
  });

  it("suggests roles from detected colors and derives dark values", () => {
    const suggestion = suggestPalette([
      { hex: "#22C55E", count: 10, name: "green" },
      { hex: "#16A34A", count: 6, name: "green" },
      { hex: "#2563EB", count: 3, name: "blue" },
    ]);

    expect(suggestion.light.primary).toBe("#22C55E");
    expect(suggestion.light.accent).toBe("#2563EB");
    expect(suggestion.light.secondary).not.toBe(suggestion.light.primary);
    expect(suggestion.dark.primary).not.toBe(suggestion.light.primary);
    expect(suggestion.matchesLogo).toBe(true);
  });

  it("falls back to bundled defaults when nothing is detected", () => {
    const suggestion = suggestPalette([]);
    expect(suggestion.light.primary).toBe(DEFAULT_THEME.light.primary);
    expect(suggestion.light.accent).toBe(DEFAULT_THEME.light.accent);
    expect(suggestion.light.secondary).toMatch(/^#[0-9A-F]{6}$/);
    expect(suggestion.dark.primary).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("reads the palette from branding and normalizes missing values", () => {
    const palette = paletteFromBranding({
      theme_primary: "#22c55e",
      theme_secondary: null,
      theme_accent: "nope",
    });

    expect(palette.light.primary).toBe("#22C55E");
    expect(palette.light.secondary).toBe(DEFAULT_THEME.light.secondary);
    expect(palette.light.accent).toBe(DEFAULT_THEME.light.accent);
    expect(palette.dark).toEqual(DEFAULT_THEME.dark);
  });

  it("serializes the palette back to the flat branding fields", () => {
    const payload = paletteToBranding(DEFAULT_THEME);
    expect(payload).toEqual({
      theme_primary: DEFAULT_THEME.light.primary,
      theme_secondary: DEFAULT_THEME.light.secondary,
      theme_accent: DEFAULT_THEME.light.accent,
      theme_primary_dark: DEFAULT_THEME.dark.primary,
      theme_secondary_dark: DEFAULT_THEME.dark.secondary,
      theme_accent_dark: DEFAULT_THEME.dark.accent,
    });
  });

  it("compares a palette against the saved branding", () => {
    expect(themeEquals(DEFAULT_THEME, {})).toBe(true);
    expect(
      themeEquals(
        { ...DEFAULT_THEME, light: { ...DEFAULT_THEME.light, primary: "#123456" } },
        {}
      )
    ).toBe(false);
  });

  it("merges manual overrides over the suggested palette", () => {
    const suggestion = { light: DEFAULT_THEME.light, dark: DEFAULT_THEME.dark };
    const overrides = overridePalette(
      createEmptyOverrides(),
      "light",
      "primary",
      "#123456"
    );

    expect(effectivePalette(suggestion, overrides).light).toEqual({
      ...DEFAULT_THEME.light,
      primary: "#123456",
    });
    expect(effectivePalette(suggestion).dark).toEqual(DEFAULT_THEME.dark);
    expect(effectivePalette(suggestion, overrides).light.secondary).toBe(
      DEFAULT_THEME.light.secondary
    );
  });

  it("names colors and picks a readable foreground", () => {
    expect(colorName("#22C55E")).toBe("green");
    expect(colorName("#0F172A")).toBe("ink");
    expect(colorName("#FFFFFF")).toBe("white");
    expect(colorName("#2563EB")).toBe("blue");
    expect(readableForeground("#22C55E")).toBe("#0F172A");
    expect(readableForeground("#0F172A")).toBe("#FFFFFF");
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
  });

  it("returns no colors when extraction is unavailable", async () => {
    await expect(extractLogoColors("")).resolves.toEqual([]);
  });
});
