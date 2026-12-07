import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import { MemoryRouter } from "react-router-dom";
import { addMonths, format } from "date-fns";
import en from "../../../../locales/en.json";
import AuthContext from "@/contexts/AuthContext";
import ReserveWizard from "./ReserveWizard";
import { sellerApi } from "../../../seller/api";
import { usersApi } from "../../../users/api";

expect.extend(matchers);

const DRAFT_KEY = "fintera:reserve-draft:14:239";

const getValue = (object, path) =>
  path.split(".").reduce((current, key) => current?.[key], object);

const t = (key, params = {}) => {
  const value = getValue(en, key) ?? key;
  return Object.entries(params).reduce(
    (text, [name, replacement]) =>
      text.replaceAll(`{${name}}`, String(replacement)),
    value
  );
};

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t, locale: "en" }),
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("@/contexts/AuthContext", async () => {
  const { createContext } = await import("react");
  return {
    default: createContext({ user: { role: "admin" }, token: "token" }),
  };
});

vi.mock("@/shared/editor/MessageEditor", () => ({
  default: ({ onTextChange, placeholder, value }) => (
    <textarea
      aria-label="Note editor"
      placeholder={placeholder}
      value={value || ""}
      onChange={(event) => onTextChange(`<p>${event.target.value}</p>`)}
    />
  ),
}));

vi.mock("../../../seller/api", () => ({
  sellerApi: { listSellers: vi.fn() },
}));

vi.mock("../../../users/api", () => ({
  usersApi: { list: vi.fn() },
}));

vi.mock("../../api", () => ({
  projectsApi: {},
  financingPreviewAPI: { preview: vi.fn() },
}));

import { financingPreviewAPI } from "../../api";

const previewPayment = (index) => ({
  payment_type: "installment",
  amount: 53125,
  due_date: `2027-${String(index).padStart(2, "0")}-10`,
  description: `Cuota ${index} de 12`,
});

const previewFixture = {
  payments: [
    {
      payment_type: "reservation",
      amount: 75000,
      due_date: "2026-12-10",
      description: "Pago de Reserva",
    },
    {
      payment_type: "down_payment",
      amount: 75000,
      due_date: "2026-12-31",
      description: "Pago Inicial",
    },
    ...Array.from({ length: 12 }, (_, i) => previewPayment(i + 1)),
  ],
  summary: {
    payment_count: 14,
    financed: 600000,
    monthly: 53125,
    due_day: 10,
    prima_balance: 75000,
    reserve: 75000,
    down_payment: 150000,
    term: 12,
    price: 750000,
  },
};

const sellers = [
  { id: 1, full_name: "Cristofer Mejía", address: "Omoa", sales_count: 12 },
  { id: 2, full_name: "Juan Pérez", address: "Tegucigalpa", sales_count: 8 },
];

const lot = {
  name: "Lote 3",
  projectName: "Portal Mar de Plata",
  location: "Omoa",
  status: "available",
  dimensions: "15 × 20 m",
  area: "300 m²",
  measurementUnit: "m²",
  price: 750000,
  commissionRates: { direct: 5, bank: 4, cash: 3 },
};

const fmt = (value, currency = "HNL") =>
  Number(value).toLocaleString(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

// The wizard derives the cash due date from the configured months the same way.
const cashDate = (months) => format(addMonths(new Date(), months), "yyyy-MM-dd");
// The step hints the due date formatted like reserveMath.formatDate does.
const cashDueLabel = (months) =>
  new Date(`${cashDate(months)}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const cashHint = (months) =>
  screen.getByText(new RegExp(`The balance is due on ${cashDueLabel(months)}`));

const renderWizard = (props = {}, { sellerUser } = {}) => {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  const onDraftSaved = props.onDraftSaved ?? vi.fn();
  const wizard = (
    <ReserveWizard
      lot={lot}
      projectId="14"
      lotId="239"
      currency="HNL"
      requireIdentityDocument={false}
      requireTaxDocument={false}
      {...props}
      onSubmit={onSubmit}
      onDraftSaved={onDraftSaved}
    />
  );
  const ui = sellerUser ? (
    <AuthContext.Provider value={{ user: sellerUser, token: "token" }}>
      <MemoryRouter>{wizard}</MemoryRouter>
    </AuthContext.Provider>
  ) : (
    <MemoryRouter>{wizard}</MemoryRouter>
  );
  const result = render(ui);
  return { ...result, onSubmit, onDraftSaved };
};

const fillClient = () => {
  fireEvent.click(screen.getByRole("radio", { name: "New" }));
  fireEvent.change(screen.getByLabelText(/Full Name/), {
    target: { value: "Karla Mejía" },
  });
  fireEvent.change(screen.getByLabelText(/Phone/), {
    target: { value: "9999-0000" },
  });
  fireEvent.change(screen.getByLabelText(/Identity/), {
    target: { value: "0801-1990-00001" },
  });
  fireEvent.change(screen.getByLabelText(/RTN/), {
    target: { value: "0801-1990-00999-0" },
  });
};

const continueToFinancing = () => {
  fireEvent.click(
    screen.getByRole("button", { name: "Continue to financing" })
  );
};

const continueToDocuments = () => {
  fireEvent.click(
    screen.getByRole("button", { name: "Continue to documents" })
  );
};

const reachFinancing = async () => {
  expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
  fillClient();
  continueToFinancing();
  expect(
    await screen.findByRole("heading", { name: "Financing plan" })
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      "Step 2 of 3 · Define how your client will pay."
    )
  ).toBeInTheDocument();
};

const fillFinancing = (prima = "300000", reserve = "150000") => {
  fireEvent.change(screen.getByLabelText("Initial down payment"), {
    target: { value: prima },
  });
  fireEvent.change(screen.getByLabelText("Reservation amount"), {
    target: { value: reserve },
  });
};

const completeAndSubmit = async () => {
  fillFinancing();
  continueToDocuments();
  expect(
    await screen.findByRole("heading", { name: "Documents" })
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));
};

beforeEach(() => {
  localStorage.clear();
  sellerApi.listSellers.mockResolvedValue({ sellers });
  usersApi.list.mockResolvedValue({ users: [], pagination: {} });
  financingPreviewAPI.preview.mockRejectedValue({
    message: "Network error",
    status: 0,
  });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("ReserveWizard seller question", () => {
  it("blocks advancing when the seller list is empty", async () => {
    sellerApi.listSellers.mockResolvedValue({ sellers: [] });
    const { onSubmit } = renderWizard();

    await screen.findByText(
      "No active sellers are available, so the reservation cannot be created yet."
    );
    fillClient();
    continueToFinancing();

    expect(
      screen.getByRole("radio", { name: /No one assisted me/ })
    ).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByRole("heading", { name: "Lot and client" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Financing plan" })
    ).not.toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("advances without a seller and submits an automatic assignment", async () => {
    const { onSubmit } = renderWizard();

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    expect(screen.getAllByText(/300 m²/).length).toBeGreaterThan(0);
    fillClient();
    continueToFinancing();

    await completeAndSubmit();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      assignmentOrigin: "automatic",
      sellerId: "",
      downPayment: "300000",
      reserveAmount: "150000",
    });
  });

  it("submits the chosen seller as a manual assignment", async () => {
    const { onSubmit } = renderWizard();

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    fillClient();
    fireEvent.click(screen.getByRole("radio", { name: /Cristofer Mejía/ }));
    continueToFinancing();

    await completeAndSubmit();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      assignmentOrigin: "manual",
      sellerId: 1,
    });
  });

  it("updates the summary rail when the seller selection changes", async () => {
    renderWizard();

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    const rail = screen.getByRole("complementary");
    expect(within(rail).getByText("Automatic assignment")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /Cristofer Mejía/ }));
    expect(within(rail).getByText("Cristofer Mejía")).toBeInTheDocument();
    expect(
      within(rail).getByText("The reservation and follow-up remain under your name.")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /No one assisted me/ }));
    expect(within(rail).getByText("Automatic assignment")).toBeInTheDocument();
  });

  it("assigns the reservation to the seller without asking for one", async () => {
    const sellerUser = {
      id: 7,
      role: "seller",
      full_name: "Ana Vendedora",
      email: "ana@example.com",
    };
    const { onSubmit } = renderWizard({}, { sellerUser });

    expect(
      screen.queryByText("Did a seller assist you?")
    ).not.toBeInTheDocument();
    expect(sellerApi.listSellers).not.toHaveBeenCalled();

    const rail = screen.getByRole("complementary");
    expect(within(rail).getByText("Ana Vendedora")).toBeInTheDocument();
    expect(within(rail).getByText("You")).toBeInTheDocument();
    expect(
      within(rail).getByText(
        "The reservation is in your name and under your client portfolio."
      )
    ).toBeInTheDocument();
    expect(
      within(rail).getByText(
        "Only an administrator can reassign the seller of this reservation."
      )
    ).toBeInTheDocument();

    fillClient();
    continueToFinancing();

    await completeAndSubmit();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      assignmentOrigin: "manual",
      sellerId: 7,
    });
  });

  it("marks a historical client in the reservation search and selection", async () => {
    usersApi.list.mockResolvedValue({
      users: [
        {
          id: 9,
          full_name: "Ana Histórica",
          email: "historico+ana@fintera.local",
          phone: "9999-1111",
          identity: "0801-1990-00009",
          historical_client: true,
          credit_score: 700,
        },
      ],
      pagination: {},
    });

    renderWizard();

    const search = screen.getByPlaceholderText(
      "Search by name, phone or email"
    );
    fireEvent.change(search, { target: { value: "Ana" } });

    expect(
      await screen.findByText("Ana Histórica", {}, { timeout: 2500 })
    ).toBeInTheDocument();
    expect(screen.getByText("HISTORICAL")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Ana Histórica"));

    expect(screen.getAllByText("HISTORICAL").length).toBeGreaterThan(0);
    expect(screen.getByText("No email")).toBeInTheDocument();
    expect(screen.getByText("9999-1111 · 0801-1990-00009")).toBeInTheDocument();
    expect(screen.getByText("Change")).toBeInTheDocument();
  });

  it("shows the deployment currency in the amount labels", async () => {
    renderWizard({ currency: "USD" });

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    expect(screen.getAllByText(fmt(750000, "USD")).length).toBeGreaterThan(0);

    fillClient();
    continueToFinancing();

    expect(
      await screen.findByLabelText("Reservation amount")
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Minimum 20%: ${fmt(150000, "USD")}`)
    ).toBeInTheDocument();
  });
});

describe("ReserveWizard client identity rules", () => {
  it("formats the DNI and RTN with dashes while typing", async () => {
    renderWizard();
    await screen.findByText("Omoa · 12 sales");

    fireEvent.click(screen.getByRole("radio", { name: "New" }));
    const identity = screen.getByLabelText(/Identity/);
    const rtn = screen.getByLabelText(/RTN/);
    fireEvent.change(identity, { target: { value: "0801199000001" } });
    fireEvent.change(rtn, { target: { value: "08011999009990" } });

    expect(identity.value).toBe("0801-1990-00001");
    expect(rtn.value).toBe("0801-1999-00999-0");
  });

  it("blocks advancing when the DNI is incomplete or the RTN is missing", async () => {
    renderWizard();
    await screen.findByText("Omoa · 12 sales");

    fireEvent.click(screen.getByRole("radio", { name: "New" }));
    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "Karla Mejía" },
    });
    fireEvent.change(screen.getByLabelText(/Phone/), {
      target: { value: "9999-0000" },
    });
    fireEvent.change(screen.getByLabelText(/Identity/), {
      target: { value: "0801-1990" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Continue to financing" })
    );

    expect(screen.getByText(t("users.invalidIdentity"))).toBeInTheDocument();
    expect(screen.getByText(t("reservations.clientRequired"))).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Lot and client" })
    ).toBeInTheDocument();
  });

  it("blocks advancing when the RTN is incomplete", async () => {
    renderWizard();
    await screen.findByText("Omoa · 12 sales");

    fireEvent.click(screen.getByRole("radio", { name: "New" }));
    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "Karla Mejía" },
    });
    fireEvent.change(screen.getByLabelText(/Phone/), {
      target: { value: "9999-0000" },
    });
    fireEvent.change(screen.getByLabelText(/Identity/), {
      target: { value: "0801-1990-00001" },
    });
    fireEvent.change(screen.getByLabelText(/RTN/), {
      target: { value: "0801-1999-00999" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Continue to financing" })
    );

    expect(screen.getByText(t("users.invalidRTN"))).toBeInTheDocument();
  });
});

describe("ReserveWizard financing rules", () => {
  it("defaults the prima to the admin minimum and shows the payment plan", async () => {
    renderWizard();
    await reachFinancing();

    const prima = screen.getByLabelText("Initial down payment");
    const reserve = screen.getByLabelText("Reservation amount");
    const term = screen.getByLabelText("Financing term");

    expect(prima.value).toBe("150000");
    expect(prima).toHaveAttribute("min", "150000");
    expect(prima).toHaveAttribute("max", "600000");
    expect(reserve.value).toBe("75000");
    expect(reserve).toHaveAttribute("min", "75000");
    expect(reserve).toHaveAttribute("max", "150000");
    expect(term.value).toBe("12");
    expect(term).toHaveAttribute("min", "3");
    expect(term).toHaveAttribute("max", "24");

    expect(
      screen.getByText("14 payments · 0% interest")
    ).toBeInTheDocument();
    fillFinancing();

    expect(screen.getByText("Down payment (complement)")).toBeInTheDocument();
    expect(screen.getByText("Installment 1 of 12")).toBeInTheDocument();
    expect(screen.getByText("Installment 2 of 12")).toBeInTheDocument();
    expect(screen.getByText("Installments 3–12")).toBeInTheDocument();
    expect(screen.getByText("10 installments")).toBeInTheDocument();
    expect(screen.getAllByText(/37,500/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/450,000/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Dates are estimates\. The balance is split into 12/)
    ).toBeInTheDocument();
  });

  it("shows the policy hours from the settings, not a hardcoded value", async () => {
    renderWizard({ reservationHoldHours: 12 });

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    expect(
      screen.getByText(
        "When you create the reservation, the lot will be locked for 12 hours."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText("On continuing, the lot is held for 12 hours.")
    ).toBeInTheDocument();

    fillClient();
    continueToFinancing();

    expect(
      await screen.findByText(
        "The lot is locked for 12 h when the reservation is created."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText("Documents are requested in the next step.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("The plan can be adjusted until the contract is signed.")
    ).toBeInTheDocument();
  });

  it("clamps the reservation to the prima range", async () => {
    renderWizard();
    await reachFinancing();
    fillFinancing("300000", "100000");

    const reserve = screen.getByLabelText("Reservation amount");
    expect(reserve.value).toBe("150000");

    fireEvent.change(reserve, { target: { value: "999999" } });
    expect(screen.getByLabelText("Reservation amount").value).toBe("300000");

    continueToDocuments();
    expect(
      await screen.findByRole("heading", { name: "Documents" })
    ).toBeInTheDocument();
  });

  it("clamps the term and prima to the configured ranges", async () => {
    renderWizard();
    await reachFinancing();

    const term = screen.getByLabelText("Financing term");
    fireEvent.change(term, { target: { value: "30" } });
    expect(screen.getByLabelText("Financing term").value).toBe("24");

    const prima = screen.getByLabelText("Initial down payment");
    fireEvent.change(prima, { target: { value: "1000" } });
    expect(screen.getByLabelText("Initial down payment").value).toBe("150000");
  });

  it("seeds bank with the policy prima and reserve and requires no date", async () => {
    renderWizard();
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Bank" }));

    const prima = screen.getByLabelText("Initial down payment");
    const reserve = screen.getByLabelText("Reservation amount");
    expect(prima.value).toBe("150000");
    expect(prima).toHaveAttribute("min", "150000");
    expect(prima).toHaveAttribute("max", "600000");
    expect(reserve.value).toBe("75000");
    expect(reserve).toHaveAttribute("min", "75000");
    expect(reserve).toHaveAttribute("max", "150000");
    expect(
      screen.queryByLabelText(/Maximum payment date/)
    ).not.toBeInTheDocument();

    continueToDocuments();
    expect(
      await screen.findByRole("heading", { name: "Documents" })
    ).toBeInTheDocument();
  });

  it("seeds cash with the policy prima, the configured due date and submits the cash payload", async () => {
    const { onSubmit } = renderWizard();
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Cash" }));

    const prima = screen.getByLabelText("Initial down payment");
    const reserve = screen.getByLabelText("Reservation amount");
    expect(prima.value).toBe("150000");
    expect(prima).toHaveAttribute("min", "150000");
    expect(prima).toHaveAttribute("max", "600000");
    expect(reserve.value).toBe("75000");
    expect(reserve).toHaveAttribute("min", "75000");
    expect(reserve).toHaveAttribute("max", "150000");

    // No selector: the due date comes from the configured months (default 6).
    expect(
      screen.queryByLabelText(/Cash balance payment/)
    ).not.toBeInTheDocument();
    expect(cashHint(6)).toBeInTheDocument();

    continueToDocuments();
    expect(
      await screen.findByRole("heading", { name: "Documents" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      financingType: "cash",
      downPayment: "150000",
      reserveAmount: "75000",
      maxPaymentDate: cashDate(6),
    });
  });

  it("derives the cash due date from the configured months", async () => {
    const { onSubmit } = renderWizard({ cashPaymentDueMonths: 9 });
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Cash" }));

    expect(
      screen.queryByLabelText(/Cash balance payment/)
    ).not.toBeInTheDocument();
    expect(cashHint(9)).toBeInTheDocument();

    continueToDocuments();
    expect(
      await screen.findByRole("heading", { name: "Documents" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      financingType: "cash",
      maxPaymentDate: cashDate(9),
    });
  });

  it("submits the chosen prima for bank without a payment date", async () => {
    const { onSubmit } = renderWizard();
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Bank" }));
    continueToDocuments();
    expect(
      await screen.findByRole("heading", { name: "Documents" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      financingType: "bank",
      downPayment: "150000",
      reserveAmount: "75000",
      maxPaymentDate: "",
    });
  });

  it("shows the bank plan rows with the balance coordinated with the bank", async () => {
    renderWizard();
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Bank" }));

    expect(screen.getByText("Down payment (complement)")).toBeInTheDocument();
    expect(screen.getByText("Balance (single payment)")).toBeInTheDocument();
    expect(
      screen.getAllByText("Date coordinated with the bank").length
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText("Installment 1 of 12")
    ).not.toBeInTheDocument();
  });

  it("shows the bank balance estimate note with the configured window", async () => {
    renderWizard({ bankPaymentDueMonths: 6 });
    await reachFinancing();

    expect(
      screen.queryByText(/The balance is due on/)
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Bank" }));

    expect(screen.getByText(/The balance is due on/)).toBeInTheDocument();
  });

  it("shows the cash plan rows like bank with the computed balance date", async () => {
    renderWizard();
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Cash" }));

    expect(screen.getByText("Down payment (complement)")).toBeInTheDocument();
    expect(screen.getByText("Balance (single payment)")).toBeInTheDocument();
    expect(cashHint(6)).toBeInTheDocument();
    expect(
      screen.queryByText("Installment 1 of 12")
    ).not.toBeInTheDocument();
  });

  it("requests the cash preview with the chosen prima and derived date", async () => {
    financingPreviewAPI.preview.mockResolvedValue({
      payments: [
        {
          payment_type: "reservation",
          amount: 75000,
          due_date: "2026-12-10",
        },
        {
          payment_type: "down_payment",
          amount: 75000,
          due_date: "2026-12-31",
        },
        {
          payment_type: "full",
          amount: 600000,
          due_date: "2027-06-01",
        },
      ],
      summary: {
        payment_count: 3,
        financed: 600000,
        reserve: 75000,
        prima_balance: 75000,
        price: 750000,
      },
    });
    renderWizard();
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Cash" }));

    await waitFor(
      () =>
        expect(financingPreviewAPI.preview).toHaveBeenCalledWith(
          {
            price: 750000,
            reserve: 75000,
            down_payment: 150000,
            payment_term: 3,
            financing_type: "cash",
            max_payment_date: cashDate(6),
          },
          expect.anything()
        ),
      { timeout: 2500 }
    );

    expect(
      (await screen.findAllByText(/600,000/)).length
    ).toBeGreaterThan(0);
  });

  it("renders the financing preview rows once the API resolves", async () => {
    financingPreviewAPI.preview.mockResolvedValue(previewFixture);
    renderWizard();
    await reachFinancing();

    await waitFor(
      () =>
        expect(financingPreviewAPI.preview).toHaveBeenCalledWith(
          {
            price: 750000,
            reserve: 75000,
            down_payment: 150000,
            payment_term: 12,
            financing_type: "direct",
          },
          expect.anything()
        ),
      { timeout: 2500 }
    );

    const firstInstallmentRow = await screen.findByText(
      "Installment 1 of 12",
      {},
      { timeout: 2500 }
    );
    const rows = firstInstallmentRow.closest("section");
    expect(within(rows).getAllByText(/53,125/).length).toBeGreaterThan(1);
    expect(within(rows).getByText(/Dec 10, 2026/)).toBeInTheDocument();
    expect(
      screen.getByText("14 payments · 0% interest")
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Dates are estimates/).length).toBeGreaterThan(0);
  });

  it("falls back to the local payment plan when the preview fails", async () => {
    financingPreviewAPI.preview.mockRejectedValue({
      message: "offline",
      status: 0,
    });
    renderWizard();
    await reachFinancing();

    await waitFor(() => expect(financingPreviewAPI.preview).toHaveBeenCalled(), {
      timeout: 2500,
    });
    const rows = screen.getByText("Installment 1 of 12").closest("section");
    expect(within(rows).getAllByText(/50,000/).length).toBeGreaterThan(1);
  });

  it("surfaces a preview pricing code as the matching field error without hiding the plan", async () => {
    financingPreviewAPI.preview.mockRejectedValue({
      message: "prima baja",
      status: 400,
      code: "DOWN_PAYMENT_BELOW_MINIMUM",
      body: { min_amount: 200000, min_percent: 27 },
    });
    renderWizard();
    await reachFinancing();

    expect(
      await screen.findByText(
        t("reservations.downPaymentBelowMin", {
          amount: 200000,
          percent: 27,
          currency: "HNL",
        }),
        {},
        { timeout: 2500 }
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Installment 1 of 12")).toBeInTheDocument();

    continueToDocuments();
    expect(
      screen.getByRole("heading", { name: "Financing plan" })
    ).toBeInTheDocument();
  });
});

describe("ReserveWizard documents step", () => {
  const reachDocuments = async () => {
    await reachFinancing();
    fillFinancing();
    continueToDocuments();
    expect(
      await screen.findByRole("heading", { name: "Documents" })
    ).toBeInTheDocument();
  };

  it("marks documents required or optional from the settings and counts only the required ones", async () => {
    renderWizard({ requireIdentityDocument: true, requireTaxDocument: true });
    await reachDocuments();

    expect(screen.getByText("0 of 2 completed")).toBeInTheDocument();
    expect(screen.getByText("Client identity")).toBeInTheDocument();
    expect(screen.getByText("Client RTN")).toBeInTheDocument();
    expect(screen.getByText("Reservation receipt")).toBeInTheDocument();
    expect(screen.getAllByText("Required").length).toBe(2);
    expect(screen.getAllByText("Optional").length).toBe(1);
    expect(
      screen.getByText(
        "Upload the transfer receipt now, or from the reservation payment later."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "PDF, JPG or PNG · maximum 10 MB per file. You can complete what's missing later."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "When you create the reservation we send the contract to Karla Mejía for electronic signature. The lot is locked for 48 hours."
      )
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Client identity"), {
      target: {
        files: [new File(["dni"], "dni.png", { type: "image/png" })],
      },
    });
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("1 of 2 completed")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/RTN/), {
      target: {
        files: [new File(["rtn"], "rtn.pdf", { type: "application/pdf" })],
      },
    });
    expect(screen.getByText("2 of 2 completed")).toBeInTheDocument();
  });

  it("blocks creating the reservation until the required documents are attached", async () => {
    const { onSubmit } = renderWizard({
      requireIdentityDocument: true,
    });
    await reachDocuments();

    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText(t("reservations.sellerWizard.documentsRequired.identity"))
    ).toBeInTheDocument();
    expect(
      screen.queryByText(t("reservations.sellerWizard.documentsRequired.rtn"))
    ).toBeNull();

    fireEvent.change(screen.getByLabelText("Client identity"), {
      target: {
        files: [new File(["dni"], "dni.png", { type: "image/png" })],
      },
    });
    expect(
      screen.queryByText(t("reservations.sellerWizard.documentsRequired.identity"))
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it("keeps the reservation receipt out of the required progress and uploads it with the payload", async () => {
    const { onSubmit } = renderWizard();
    await reachDocuments();

    // No required documents: the counter is hidden and submit is not blocked.
    expect(screen.queryByText(/of \d+ completed/)).toBeNull();

    const receiptInput = screen.getByLabelText("Reservation receipt");
    expect(receiptInput).toHaveAttribute(
      "accept",
      "application/pdf,image/jpeg,image/png"
    );
    fireEvent.change(receiptInput, {
      target: {
        files: [
          new File(["transfer"], "receipt.png", { type: "image/png" }),
        ],
      },
    });
    expect(screen.getAllByText(/receipt\.png/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.reservationReceipt.name).toBe("receipt.png");
  });

  it("rejects a reservation receipt above the size limit with an inline error", async () => {
    const { onSubmit } = renderWizard();
    await reachDocuments();

    fireEvent.change(screen.getByLabelText("Reservation receipt"), {
      target: {
        files: [
          {
            name: "huge.pdf",
            size: 11 * 1024 * 1024,
            type: "application/pdf",
          },
        ],
      },
    });

    expect(
      await screen.findByText(
        t("reservations.sellerWizard.receiptTooLarge", { size: 10 })
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0].reservationReceipt).toBeNull();
  });

  it("keeps the identity document in the submit payload", async () => {
    const { onSubmit } = renderWizard();
    await screen.findByText("Omoa · 12 sales");
    fillClient();
    continueToFinancing();
    await screen.findByRole("heading", { name: "Financing plan" });
    fillFinancing();
    continueToDocuments();
    await screen.findByRole("heading", { name: "Documents" });

    fireEvent.change(screen.getByLabelText("Client identity"), {
      target: {
        files: [new File(["dni"], "dni.png", { type: "image/png" })],
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.dniDocument.name).toBe("dni.png");
    expect(payload.reservationReceipt).toBeNull();
  });
});

describe("ReserveWizard stepper", () => {
  it("only allows navigating to the current and completed steps", async () => {
    renderWizard();
    await screen.findByText("Omoa · 12 sales");

    expect(
      screen.getByRole("button", { name: /Financing plan/ })
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: /Documents/ })).toBeDisabled();

    fillClient();
    continueToFinancing();
    expect(
      await screen.findByRole("heading", { name: "Financing plan" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /Documents/ })
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Lot and client/ }));
    expect(
      screen.getByRole("heading", { name: "Lot and client" })
    ).toBeInTheDocument();
  });
});

describe("ReserveWizard draft persistence", () => {
  it("saves the draft immediately and restores it on mount", async () => {
    const { onDraftSaved, unmount } = renderWizard();

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    fillClient();
    fireEvent.change(screen.getByLabelText("Note editor"), {
      target: { value: "Special terms" },
    });
    continueToFinancing();
    await screen.findByRole("heading", { name: "Financing plan" });
    fillFinancing("300000", "150000");

    fireEvent.click(
      screen.getAllByRole("button", { name: "Save draft" })[0]
    );

    expect(onDraftSaved).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Saved")).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem(DRAFT_KEY));
    expect(stored).toMatchObject({
      step: 1,
      userMode: "create",
      fullName: "Karla Mejía",
      financingType: "direct",
      downPayment: "300000",
      reserveAmount: "150000",
      note: "<p>Special terms</p>",
    });

    unmount();

    renderWizard();
    expect(
      await screen.findByRole("heading", { name: "Financing plan" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Initial down payment").value).toBe("300000");
    expect(screen.getByLabelText("Reservation amount").value).toBe("150000");

    fireEvent.click(
      screen.getByRole("button", { name: /Lot and client/ })
    );
    expect(screen.getByLabelText(/Full Name/).value).toBe("Karla Mejía");
    expect(screen.getByLabelText("Note editor").value).toBe(
      "<p>Special terms</p>"
    );
  });

  it("re-clamps restored values to the current admin policy", async () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        version: 1,
        step: 1,
        financingType: "direct",
        downPayment: "999999",
        reserveAmount: "888888",
        paymentTerm: "99",
        fullName: "Karla Mejía",
        userMode: "create",
      })
    );

    renderWizard();

    expect(
      await screen.findByRole("heading", { name: "Financing plan" })
    ).toBeInTheDocument();

    const prima = screen.getByLabelText("Initial down payment");
    const reserve = screen.getByLabelText("Reservation amount");
    const term = screen.getByLabelText("Financing term");
    expect(prima.value).toBe("600000");
    expect(prima).toHaveAttribute("max", "600000");
    expect(reserve.value).toBe("600000");
    expect(term.value).toBe("24");
  });

  it("re-clamps restored bank drafts onto the derived bounds", async () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        version: 1,
        step: 1,
        financingType: "bank",
        downPayment: "0",
        reserveAmount: "1000",
        paymentTerm: "99",
        fullName: "Karla Mejía",
        userMode: "create",
      })
    );

    renderWizard();

    expect(
      await screen.findByRole("heading", { name: "Financing plan" })
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Initial down payment").value).toBe("150000");
    expect(screen.getByLabelText("Reservation amount").value).toBe("75000");
  });

  it("re-clamps restored cash drafts onto the prima bounds and uses the configured due window", async () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        version: 1,
        step: 1,
        financingType: "cash",
        downPayment: "0",
        reserveAmount: "999999",
        maxPaymentDate: "2027-02-01",
        fullName: "Karla Mejía",
        userMode: "create",
      })
    );

    renderWizard();

    expect(
      await screen.findByRole("heading", { name: "Financing plan" })
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Initial down payment").value).toBe("150000");
    expect(screen.getByLabelText("Reservation amount").value).toBe("150000");
    // The old draft date is ignored: the configured months define the date.
    expect(cashHint(6)).toBeInTheDocument();
  });

  it("ignores stale cash months stored in old drafts", async () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        version: 1,
        step: 1,
        financingType: "cash",
        downPayment: "150000",
        reserveAmount: "75000",
        cashPaymentMonths: "99",
        fullName: "Karla Mejía",
        userMode: "create",
      })
    );

    renderWizard({ cashPaymentDueMonths: 4 });

    expect(
      await screen.findByRole("heading", { name: "Financing plan" })
    ).toBeInTheDocument();

    expect(cashHint(4)).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Cash balance payment/)
    ).not.toBeInTheDocument();
  });
});
