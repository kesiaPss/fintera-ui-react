import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";

import FinanceSettingsForm from "./FinanceSettingsForm";
import { useGeneralSettings } from "../../../contexts/generalSettings";
import { useToast } from "../../../contexts/ToastContext";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../../../contexts/generalSettings", () => ({
  useGeneralSettings: vi.fn(),
}));

vi.mock("../../../contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key) => key, locale: "en" }),
}));

vi.mock("../../../contexts/ToastContext", () => ({
  useToast: vi.fn(),
}));

const showToast = vi.fn();
const update = vi.fn();

const baseSettings = {
  default_currency: "HNL",
  down_payment_min_percent: 20,
  down_payment_max_percent: 80,
  reservation_min_percent: 50,
  payment_term_min: 3,
  payment_term_max: 24,
  reservation_hold_hours: 48,
  reservation_due_days: 7,
  down_payment_due_days: 14,
  down_payment_due_days_with_reservation: 21,
  bank_payment_due_months: 4,
  cash_payment_due_months: 6,
  require_identity_document: true,
  require_tax_document: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  useToast.mockReturnValue({ showToast, hideToast: vi.fn() });
  update.mockImplementation(async (partial) => ({ ...baseSettings, ...partial }));
  useGeneralSettings.mockReturnValue({
    settings: baseSettings,
    loading: false,
    update,
    refresh: vi.fn(),
  });
});

describe("FinanceSettingsForm", () => {
  it("loads the finance and reservation rule values", () => {
    render(<FinanceSettingsForm />);

    expect(screen.getByLabelText("branding.finance.currency")).toHaveValue("HNL");
    expect(screen.getByLabelText("branding.finance.primaMin")).toHaveValue(20);
    expect(screen.getByLabelText("branding.finance.primaMax")).toHaveValue(80);
    expect(
      screen.getByLabelText("branding.finance.reservationMinPercent")
    ).toHaveValue(50);
    expect(screen.getByLabelText("branding.finance.termMin")).toHaveValue(3);
    expect(screen.getByLabelText("branding.finance.termMax")).toHaveValue(24);
    expect(screen.getByLabelText("branding.finance.holdHours")).toHaveValue(48);
    expect(
      screen.getByLabelText("branding.finance.bankPaymentDueMonths")
    ).toHaveValue(4);
    expect(
      screen.getByLabelText("branding.finance.cashPaymentDueMonths")
    ).toHaveValue(6);
  });

  it("saves the full finance section payload", async () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.change(screen.getByLabelText("branding.finance.currency"), {
      target: { value: "USD" },
    });
    fireEvent.change(screen.getByLabelText("branding.finance.primaMin"), {
      target: { value: "25" },
    });
    fireEvent.change(
      screen.getByLabelText("branding.finance.reservationMinPercent"),
      { target: { value: "60" } }
    );
    fireEvent.change(screen.getByLabelText("branding.finance.termMax"), {
      target: { value: "36" },
    });
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => {
      expect(update).toHaveBeenCalledWith({
        default_currency: "USD",
        down_payment_min_percent: 25,
        down_payment_max_percent: 80,
        reservation_min_percent: 60,
        payment_term_min: 3,
        payment_term_max: 36,
        reservation_hold_hours: 48,
        reservation_due_days: 7,
        down_payment_due_days: 14,
        down_payment_due_days_with_reservation: 21,
        bank_payment_due_months: 4,
        cash_payment_due_months: 6,
      });
    });
    expect(showToast).toHaveBeenCalledWith("branding.finance.saved", "success");
  });

  it("loads the bank payment window in months and saves a changed value", async () => {
    const { container } = render(<FinanceSettingsForm />);

    const input = screen.getByLabelText("branding.finance.bankPaymentDueMonths");
    expect(input).toHaveValue(4);

    fireEvent.change(input, { target: { value: "6" } });
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0]).toMatchObject({
      bank_payment_due_months: 6,
    });
    expect(showToast).toHaveBeenCalledWith("branding.finance.saved", "success");
  });

  it("loads the cash payment window and saves a changed value", async () => {
    const { container } = render(<FinanceSettingsForm />);

    const months = screen.getByLabelText(
      "branding.finance.cashPaymentDueMonths"
    );
    expect(months).toHaveValue(6);

    fireEvent.change(months, { target: { value: "9" } });
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0]).toMatchObject({
      cash_payment_due_months: 9,
    });
    expect(update.mock.calls[0][0]).not.toHaveProperty(
      "cash_payment_due_months_min"
    );
    expect(update.mock.calls[0][0]).not.toHaveProperty(
      "cash_payment_due_months_max"
    );
    expect(showToast).toHaveBeenCalledWith("branding.finance.saved", "success");
  });

  it("blocks a cash payment window outside 1-100 months", () => {
    useGeneralSettings.mockReturnValue({
      settings: { ...baseSettings, cash_payment_due_months: 0 },
      loading: false,
      update,
      refresh: vi.fn(),
    });
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.submit(container.querySelector("form"));

    expect(update).not.toHaveBeenCalled();
    expect(
      screen.getByText("branding.finance.errorCashPaymentDueMonths")
    ).toBeInTheDocument();
  });

  it("blocks a cash payment window above 100 months", () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.change(
      screen.getByLabelText("branding.finance.cashPaymentDueMonths"),
      { target: { value: "101" } }
    );
    fireEvent.submit(container.querySelector("form"));

    expect(update).not.toHaveBeenCalled();
    expect(
      screen.getByText("branding.finance.errorCashPaymentDueMonths")
    ).toBeInTheDocument();
  });

  it("blocks a bank payment window outside 1-100 months", () => {
    useGeneralSettings.mockReturnValue({
      settings: { ...baseSettings, bank_payment_due_months: 101 },
      loading: false,
      update,
      refresh: vi.fn(),
    });
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.submit(container.querySelector("form"));

    expect(update).not.toHaveBeenCalled();
    expect(
      screen.getByText("branding.finance.errorCashPaymentDueMonths")
    ).toBeInTheDocument();
  });

  it("blocks a prima maximum below its minimum", () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.change(screen.getByLabelText("branding.finance.primaMax"), {
      target: { value: "10" },
    });
    fireEvent.submit(container.querySelector("form"));

    expect(update).not.toHaveBeenCalled();
    expect(
      screen.getAllByText("branding.finance.errorOrder").length
    ).toBeGreaterThan(0);
  });

  it("blocks percentages outside 0-100 and terms outside 1-360", () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.change(
      screen.getByLabelText("branding.finance.reservationMinPercent"),
      { target: { value: "120" } }
    );
    fireEvent.change(screen.getByLabelText("branding.finance.termMin"), {
      target: { value: "0" },
    });
    fireEvent.submit(container.querySelector("form"));

    expect(update).not.toHaveBeenCalled();
    expect(
      screen.getAllByText("branding.finance.errorPercent").length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("branding.finance.errorTerm").length).toBeGreaterThan(
      0
    );
  });

  it("blocks a down payment window shorter than the reservation window", () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.change(screen.getByLabelText("branding.finance.downPaymentDueDays"), {
      target: { value: "3" },
    });
    fireEvent.submit(container.querySelector("form"));

    expect(update).not.toHaveBeenCalled();
    expect(
      screen.getAllByText("branding.finance.errorDueOrder").length
    ).toBeGreaterThan(0);
  });

  it("blocks a prima window with reservation shorter than the plain prima window", () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.change(
      screen.getByLabelText("branding.finance.downPaymentWithReservation"),
      { target: { value: "10" } }
    );
    fireEvent.submit(container.querySelector("form"));

    expect(update).not.toHaveBeenCalled();
    expect(
      screen.getAllByText("branding.finance.errorDueOrder").length
    ).toBeGreaterThan(0);
  });

  it("renders the document requirement toggles with their saved values", () => {
    render(<FinanceSettingsForm />);

    expect(
      screen.getByRole("switch", { name: "branding.finance.requireIdentity" })
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("switch", { name: "branding.finance.requireTax" })
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.getAllByRole("switch")).toHaveLength(2);
  });

  it("saves document toggles only when they changed", async () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.click(
      screen.getByRole("switch", { name: "branding.finance.requireIdentity" })
    );
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    const payload = update.mock.calls[0][0];
    expect(payload.require_identity_document).toBe(false);
    expect(payload).not.toHaveProperty("require_tax_document");
    expect(showToast).toHaveBeenCalledWith("branding.finance.saved", "success");
  });

  it("can turn a required document off", async () => {
    const { container } = render(<FinanceSettingsForm />);

    fireEvent.click(
      screen.getByRole("switch", { name: "branding.finance.requireTax" })
    );
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    expect(update.mock.calls[0][0]).toMatchObject({
      require_tax_document: false,
    });
    expect(update.mock.calls[0][0]).not.toHaveProperty(
      "require_identity_document"
    );
  });
});
