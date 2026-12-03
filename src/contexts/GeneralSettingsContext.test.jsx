import { render, screen, waitFor, cleanup, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

import { GeneralSettingsProvider } from "./GeneralSettingsContext";
import {
  DEFAULT_GENERAL_SETTINGS,
  STORAGE_KEY,
  normalizeGeneralSettings,
  resolveSettingsNumber,
  useGeneralSettings,
} from "./generalSettings";
import { settingsApi } from "../features/settings/api";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../features/settings/api", () => ({
  settingsApi: {
    get: vi.fn(),
    update: vi.fn(),
  },
}));

function Probe() {
  const { settings, update } = useGeneralSettings();
  return (
    <div>
      <div data-testid="currency">{settings.default_currency}</div>
      <div data-testid="hold">{settings.reservation_hold_hours}</div>
      <div data-testid="email">{settings.support_email}</div>
      <button type="button" onClick={() => update({ default_currency: "USD" })}>
        update
      </button>
    </div>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.removeItem(STORAGE_KEY);
});

describe("GeneralSettingsProvider", () => {
  it("fetches settings on mount and applies them", async () => {
    settingsApi.get.mockResolvedValueOnce({
      settings: {
        support_email: "help@acme.test",
        reservation_hold_hours: 72,
        default_currency: "USD",
      },
    });

    render(
      <GeneralSettingsProvider>
        <Probe />
      </GeneralSettingsProvider>
    );

    await waitFor(() => {
      expect(settingsApi.get).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId("currency")).toHaveTextContent("USD");
      expect(screen.getByTestId("hold")).toHaveTextContent("72");
    });

    const cached = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(cached.support_email).toBe("help@acme.test");
    expect(cached.default_currency).toBe("USD");
  });

  it("keeps cached/default settings when the API fails", async () => {
    settingsApi.get.mockRejectedValueOnce(new Error("network down"));

    render(
      <GeneralSettingsProvider>
        <Probe />
      </GeneralSettingsProvider>
    );

    await waitFor(() => {
      expect(settingsApi.get).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByTestId("currency")).toHaveTextContent(
      DEFAULT_GENERAL_SETTINGS.default_currency
    );
    expect(screen.getByTestId("hold")).toHaveTextContent(
      String(DEFAULT_GENERAL_SETTINGS.reservation_hold_hours)
    );
  });

  it("seeds state from the cache before the fetch resolves", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ default_currency: "EUR" })
    );
    settingsApi.get.mockReturnValueOnce(new Promise(() => {}));

    render(
      <GeneralSettingsProvider>
        <Probe />
      </GeneralSettingsProvider>
    );

    expect(screen.getByTestId("currency")).toHaveTextContent("EUR");
  });

  it("updates only the provided fields and caches the result", async () => {
    settingsApi.get.mockResolvedValueOnce({
      settings: { default_currency: "HNL", reservation_hold_hours: 48 },
    });
    settingsApi.update.mockResolvedValueOnce({
      settings: { default_currency: "USD", reservation_hold_hours: 48 },
    });

    render(
      <GeneralSettingsProvider>
        <Probe />
      </GeneralSettingsProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("currency")).toHaveTextContent("HNL");
    });

    fireEvent.click(screen.getByRole("button", { name: "update" }));

    await waitFor(() => {
      expect(settingsApi.update).toHaveBeenCalledWith({
        default_currency: "USD",
      });
      expect(screen.getByTestId("currency")).toHaveTextContent("USD");
    });
    expect(screen.getByTestId("hold")).toHaveTextContent("48");
  });

  it("sends only the saved section's fields", async () => {
    settingsApi.get.mockResolvedValueOnce({
      settings: {
        support_email: "help@acme.test",
        reservation_hold_hours: 72,
        default_currency: "HNL",
      },
    });
    settingsApi.update.mockResolvedValueOnce({
      settings: {
        support_email: "help@acme.test",
        reservation_hold_hours: 72,
        default_currency: "USD",
      },
    });

    render(
      <GeneralSettingsProvider>
        <Probe />
      </GeneralSettingsProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("email")).toHaveTextContent("help@acme.test");
    });

    fireEvent.click(screen.getByRole("button", { name: "update" }));

    await waitFor(() => {
      expect(settingsApi.update).toHaveBeenCalledTimes(1);
    });

    expect(settingsApi.update).toHaveBeenCalledWith({ default_currency: "USD" });
  });

  it("never stores or sends back the capability flag", async () => {
    settingsApi.get.mockResolvedValueOnce({
      settings: {
        support_email: "help@acme.test",
        supports_partial_updates: true,
      },
    });
    settingsApi.update.mockResolvedValueOnce({
      settings: {
        support_email: "help@acme.test",
        supports_partial_updates: true,
      },
    });

    render(
      <GeneralSettingsProvider>
        <Probe />
      </GeneralSettingsProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("email")).toHaveTextContent("help@acme.test");
    });

    fireEvent.click(screen.getByRole("button", { name: "update" }));

    await waitFor(() => {
      expect(settingsApi.update).toHaveBeenCalledTimes(1);
    });

    expect(settingsApi.update.mock.calls[0][0]).not.toHaveProperty(
      "supports_partial_updates"
    );
    const cached = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    expect(cached).not.toHaveProperty("supports_partial_updates");
  });
});

describe("resolveSettingsNumber", () => {
  it("keeps an explicit zero and falls back for missing values", () => {
    expect(resolveSettingsNumber(25000, 5000)).toBe(25000);
    expect(resolveSettingsNumber("7500", 5000)).toBe(7500);
    expect(resolveSettingsNumber(0, 5000)).toBe(0);
    expect(resolveSettingsNumber(undefined, 5000)).toBe(5000);
    expect(resolveSettingsNumber(null, 5000)).toBe(5000);
    expect(resolveSettingsNumber("", 5000)).toBe(5000);
    expect(resolveSettingsNumber("not-a-number", 5000)).toBe(5000);
  });
});

describe("normalizeGeneralSettings", () => {
  it("coerces numeric and boolean fields and trims strings", () => {
    const normalized = normalizeGeneralSettings({
      support_email: "  help@acme.test ",
      reservation_min_amount: "7500",
      reservation_min_percent: "60",
      down_payment_min_percent: "25",
      down_payment_max_percent: "75",
      payment_term_min: "6",
      payment_term_max: "48",
      email_notifications_enabled: "false",
      overdue_reminders_enabled: 0,
      default_currency: "usd",
    });

    expect(normalized.support_email).toBe("help@acme.test");
    expect(normalized.reservation_min_amount).toBe(7500);
    expect(normalized.reservation_min_percent).toBe(60);
    expect(normalized.down_payment_min_percent).toBe(25);
    expect(normalized.down_payment_max_percent).toBe(75);
    expect(normalized.payment_term_min).toBe(6);
    expect(normalized.payment_term_max).toBe(48);
    expect(normalized.email_notifications_enabled).toBe(false);
    expect(normalized.overdue_reminders_enabled).toBe(false);
    expect(normalized.default_currency).toBe("USD");
  });

  it("keeps the new finance defaults when the API omits them", () => {
    const normalized = normalizeGeneralSettings({});

    expect(normalized.reservation_min_percent).toBe(50);
    expect(normalized.down_payment_min_percent).toBe(20);
    expect(normalized.down_payment_max_percent).toBe(80);
    expect(normalized.payment_term_min).toBe(3);
    expect(normalized.payment_term_max).toBe(24);
    expect(normalized.require_identity_document).toBe(true);
    expect(normalized.require_tax_document).toBe(true);
    expect(normalized.require_income_proof).toBe(false);
  });

  it("normalizes the document requirement booleans", () => {
    const normalized = normalizeGeneralSettings({
      require_identity_document: "false",
      require_tax_document: 0,
      require_income_proof: "true",
    });

    expect(normalized.require_identity_document).toBe(false);
    expect(normalized.require_tax_document).toBe(false);
    expect(normalized.require_income_proof).toBe(true);
  });

  it("strips the capability flag from the settings", () => {
    const normalized = normalizeGeneralSettings({
      support_email: "help@acme.test",
      supports_partial_updates: true,
    });

    expect(normalized).not.toHaveProperty("supports_partial_updates");
    expect(normalized.support_email).toBe("help@acme.test");
  });

  it("autofills empty contact and legal values with the current data", () => {
    const normalized = normalizeGeneralSettings({
      support_email: "",
      support_whatsapp: "",
      legal_name: "",
      website: "",
    });

    expect(normalized.support_email).toBe("support@omegatech.dev");
    expect(normalized.support_whatsapp).toBe("+50431848112");
    expect(normalized.legal_name).toBe("Omegatech S. de R.L.");
    expect(normalized.website).toBe("https://omegatech.dev/");
  });

  it("keeps editable terms content and defaults it to empty", () => {
    const normalized = normalizeGeneralSettings({
      terms_content_es: "  Primer párrafo.\n\nSegundo párrafo.  ",
    });

    expect(normalized.terms_content_es).toBe(
      "Primer párrafo.\n\nSegundo párrafo."
    );
    expect(normalized.terms_content_en).toBe("");

    expect(normalizeGeneralSettings({}).terms_content_es).toBe("");
    expect(normalizeGeneralSettings({}).terms_content_en).toBe("");
  });
});
