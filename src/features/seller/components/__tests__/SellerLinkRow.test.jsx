import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import SellerLinkRow from "../SellerLinkRow";

expect.extend(matchers);
afterEach(cleanup);

const brandingState = vi.hoisted(() => ({ appName: "Fintera" }));

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({
    locale: "es",
    t: (key, params = {}) => {
      const labels = {
        "sellerHome.linkMaterials": "Materiales →",
        "sellerHome.linkWhatsApp": "WhatsApp",
        "sellerHome.materialsOpen": "Abrir WhatsApp",
        "sellerHome.whatsappShare":
          "Hola 👋 Soy {seller}, tu asesor de {appName}. Te comparto los lotes: Reserva aquí: {url}",
      };
      return String(labels[key] ?? key).replace(/\{(\w+)\}/g, (_, name) =>
        params[name] === undefined ? `{${name}}` : String(params[name])
      );
    },
  }),
}));

vi.mock("@/contexts/branding", () => ({
  useBranding: () => ({
    branding: { app_name: brandingState.appName },
  }),
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const referral = {
  referral_guid: "9f2c1e6a",
  visits: 6,
  attributed_reservations: 2,
  generated_commission: 33000,
};

const renderRow = () => render(<SellerLinkRow referral={referral} sellerName="Cristofer Hernandez" />);

beforeEach(() => {
  brandingState.appName = "Fintera";
});

describe("SellerLinkRow share message", () => {
  it("composes the WhatsApp share text with the configured app name", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    brandingState.appName = "Portal Omega";

    renderRow();

    const shareButton = screen.getAllByRole("button", { name: "WhatsApp" })[0];
    fireEvent.click(shareButton);

    await waitFor(() => expect(openSpy).toHaveBeenCalled());
    const url = openSpy.mock.calls[0][0];
    expect(url).toContain("wa.me");
    const text = decodeURIComponent(url);
    expect(text).toContain("tu asesor de Portal Omega");
    expect(text).not.toContain("Fintera");
    expect(text).toContain("/r/9f2c1e6a");

    openSpy.mockRestore();
  });

  it("shows the materials template with the configured app name", async () => {
    brandingState.appName = "Portal Omega";

    renderRow();

    fireEvent.click(screen.getByRole("button", { name: "Materiales →" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("tu asesor de Portal Omega");
    expect(dialog).not.toHaveTextContent("Fintera");
  });

  it("falls back to the default brand when no custom app name is set", async () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    renderRow();

    fireEvent.click(screen.getAllByRole("button", { name: "WhatsApp" })[0]);

    await waitFor(() => expect(openSpy).toHaveBeenCalled());
    expect(decodeURIComponent(openSpy.mock.calls[0][0])).toContain(
      "tu asesor de Fintera"
    );

    openSpy.mockRestore();
  });
});
