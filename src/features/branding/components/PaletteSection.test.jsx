import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

import PaletteSection from "./PaletteSection";
import { DEFAULT_THEME } from "../themePalette";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../../../contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key) => key, locale: "en" }),
}));

vi.mock("../themePalette", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, extractLogoColors: vi.fn() };
});

import { extractLogoColors } from "../themePalette";

const detected = [
  { hex: "#22C55E", count: 12, name: "green" },
  { hex: "#0F172A", count: 8, name: "ink" },
  { hex: "#2563EB", count: 4, name: "blue" },
];

const renderSection = (props = {}) => {
  const onChange = vi.fn();
  render(
    <PaletteSection
      palette={DEFAULT_THEME}
      onChange={onChange}
      logoSrc="logo.png"
      {...props}
    />
  );
  return { onChange };
};

describe("PaletteSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    extractLogoColors.mockResolvedValue(detected);
  });

  it("shows detected swatches, the suggestion badge and the preview", async () => {
    renderSection();

    await waitFor(() => {
      expect(extractLogoColors).toHaveBeenCalledWith("logo.png");
    });

    expect(screen.getByText("branding.palette.title")).toBeInTheDocument();
    expect(screen.getByText("#22C55E")).toBeInTheDocument();
    expect(screen.getByText("branding.palette.matchesLogo")).toBeInTheDocument();
    expect(screen.getByText("branding.palette.previewButton")).toBeInTheDocument();
  });

  it("commits a valid hex edit for the active mode", async () => {
    const { onChange } = renderSection();

    fireEvent.change(
      screen.getByLabelText("branding.palette.primary branding.palette.light"),
      { target: { value: "#123456" } }
    );

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        light: expect.objectContaining({ primary: "#123456" }),
      })
    );
  });

  it("reverts an invalid hex value and shows an inline error", async () => {
    const { onChange } = renderSection();
    const input = screen.getByLabelText(
      "branding.palette.primary branding.palette.light"
    );

    fireEvent.change(input, { target: { value: "nope" } });
    fireEvent.blur(input);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "branding.palette.invalidColor"
    );
    expect(input).toHaveValue(DEFAULT_THEME.light.primary);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("applies the detected palette suggestion", async () => {
    const { onChange } = renderSection();
    await waitFor(() =>
      expect(extractLogoColors).toHaveBeenCalledWith("logo.png")
    );

    fireEvent.click(screen.getByText("branding.palette.applySuggestion"));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        light: expect.objectContaining({ primary: "#22C55E" }),
      })
    );
  });
});
