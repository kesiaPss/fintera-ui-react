import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

import PaletteSection from "./PaletteSection";
import { createEmptyOverrides, overridePalette } from "../themePalette";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../../../contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key) => key, locale: "en" }),
}));

const showToast = vi.fn();
vi.mock("../../../contexts/ToastContext", () => ({
  useToast: () => ({ showToast }),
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
  { hex: "#F59E0B", count: 3, name: "yellow" },
  { hex: "#EF4444", count: 2, name: "red" },
];

const renderSection = (props = {}) => {
  const onChange = vi.fn();
  const onOverride = vi.fn();
  const onResetOverrides = vi.fn();
  render(
    <PaletteSection
      onChange={onChange}
      logoSrc="logo.png"
      overrides={createEmptyOverrides()}
      onOverride={onOverride}
      onResetOverrides={onResetOverrides}
      {...props}
    />
  );
  return { onChange, onOverride, onResetOverrides };
};

describe("PaletteSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    extractLogoColors.mockResolvedValue(detected);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
  });

  it("shows every detected color, the suggestion badge and the preview", async () => {
    renderSection();

    await waitFor(() => {
      expect(extractLogoColors).toHaveBeenCalledWith("logo.png");
    });

    expect(screen.getByText("branding.palette.title")).toBeInTheDocument();
    detected.forEach((color) => {
      expect(screen.getByText(color.hex)).toBeInTheDocument();
    });
    expect(screen.getByText("branding.palette.matchesLogo")).toBeInTheDocument();
    expect(screen.getByText("branding.palette.previewButton")).toBeInTheDocument();
  });

  it("shows the suggested colors in the suggestion column", async () => {
    extractLogoColors.mockResolvedValue([
      { hex: "#123456", count: 10, name: "blue" },
    ]);
    renderSection();

    await waitFor(() => {
      expect(
        screen.getByLabelText("branding.palette.primary branding.palette.light")
      ).toHaveValue("#123456");
    });
  });

  it("turns a hex edit into a proposal override, not a staged change", () => {
    const { onChange, onOverride } = renderSection();

    fireEvent.change(
      screen.getByLabelText("branding.palette.primary branding.palette.light"),
      { target: { value: "#123456" } }
    );

    expect(onOverride).toHaveBeenCalledWith("light", "primary", "#123456");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("reverts an invalid hex value and shows an inline error", () => {
    const { onOverride } = renderSection();
    const input = screen.getByLabelText(
      "branding.palette.primary branding.palette.light"
    );

    fireEvent.change(input, { target: { value: "nope" } });
    fireEvent.blur(input);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "branding.palette.invalidColor"
    );
    expect(onOverride).not.toHaveBeenCalled();
  });

  it("applies the proposal including manual overrides", async () => {
    const overrides = overridePalette(
      createEmptyOverrides(),
      "light",
      "primary",
      "#ABCDEF"
    );
    const { onChange } = renderSection({ overrides });
    await waitFor(() =>
      expect(extractLogoColors).toHaveBeenCalledWith("logo.png")
    );

    fireEvent.click(screen.getByText("branding.palette.applySuggestion"));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        light: expect.objectContaining({ primary: "#ABCDEF" }),
      })
    );
  });

  it("copies a detected hex and confirms it", async () => {
    renderSection();
    await waitFor(() =>
      expect(extractLogoColors).toHaveBeenCalledWith("logo.png")
    );

    fireEvent.click(
      screen.getByRole("button", { name: "branding.palette.copy #22C55E" })
    );

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith("#22C55E");
    });
    expect(showToast).toHaveBeenCalledWith("branding.palette.copied", "success");
  });

  it("resets overrides when the logo source changes", () => {
    const onResetOverrides = vi.fn();
    const props = {
      onChange: vi.fn(),
      overrides: createEmptyOverrides(),
      onOverride: vi.fn(),
      onResetOverrides,
    };
    const { rerender } = render(
      <PaletteSection logoSrc="logo.png" {...props} />
    );

    onResetOverrides.mockClear();
    rerender(<PaletteSection logoSrc="other-logo.png" {...props} />);

    expect(onResetOverrides).toHaveBeenCalled();
  });
});
