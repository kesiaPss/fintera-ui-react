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

const renderWizard = (props = {}, { sellerUser } = {}) => {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  const onDraftSaved = props.onDraftSaved ?? vi.fn();
  const wizard = (
    <ReserveWizard
      lot={lot}
      projectId="14"
      lotId="239"
      currency="HNL"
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

  it("still validates the financing step before advancing", async () => {
    renderWizard();
    await reachFinancing();

    fireEvent.click(screen.getByRole("radio", { name: "Bank" }));
    expect(
      screen.getByLabelText(/Reservation Amount \(HNL\)/)
    ).toBeInTheDocument();
    continueToDocuments();

    expect(
      screen.getByText(t("reservations.maxPaymentDateRequired"))
    ).toBeInTheDocument();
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

  it("shows the document checklist and tracks completed files", async () => {
    renderWizard();
    await reachDocuments();

    expect(screen.getByText("0 of 3 completed")).toBeInTheDocument();
    expect(screen.getByText("Client identity")).toBeInTheDocument();
    expect(screen.getByText("Proof of income")).toBeInTheDocument();
    expect(screen.getByText("Reservation receipt")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Requested when the reservation is created and uploaded from the reservation payment."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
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

    const identityInput = screen.getByLabelText("Client identity");
    fireEvent.change(identityInput, {
      target: {
        files: [new File(["dni"], "dni.png", { type: "image/png" })],
      },
    });

    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("1 of 3 completed")).toBeInTheDocument();

    const incomeInput = screen.getByLabelText("Proof of income");
    fireEvent.change(incomeInput, {
      target: {
        files: [
          new File(["income"], "income.pdf", { type: "application/pdf" }),
        ],
      },
    });

    expect(screen.getByText("2 of 3 completed")).toBeInTheDocument();
    expect(screen.getAllByText("income.pdf").length).toBeGreaterThan(0);
  });

  it("keeps the identity and generic documents in the submit payload", async () => {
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
    fireEvent.change(screen.getByLabelText("Proof of income"), {
      target: {
        files: [
          new File(["income"], "income.pdf", { type: "application/pdf" }),
        ],
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.dniDocument.name).toBe("dni.png");
    expect(payload.documents).toHaveLength(1);
    expect(payload.documents[0].name).toBe("income.pdf");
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
});
