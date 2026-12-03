import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import en from "../../../../locales/en.json";
import AuthContext from "@/contexts/AuthContext";
import ReserveWizard from "./ReserveWizard";
import { sellerApi } from "../../../seller/api";
import { usersApi } from "../../../users/api";

expect.extend(matchers);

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
  default: () => <div data-testid="message-editor" />,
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
  status: "available",
  dimensions: "15 × 20 m",
  area: "300 m²",
  measurementUnit: "m²",
  price: 750000,
  commissionRates: { direct: 5, bank: 4, cash: 3 },
};

// Intl renders `style: "currency"` with a non-breaking space between the code
// and the amount, while testing-library normalizes element text to regular
// spaces. Build the expected string the way the DOM exposes it.
const fmt = (value) =>
  `HNL ${Number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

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

const fillFinancing = (prima = "150000", reserve = "75000") => {
  fireEvent.change(screen.getByLabelText(/Down Payment Amount/), {
    target: { value: prima },
  });
  fireEvent.change(screen.getByLabelText(/Reservation Amount/), {
    target: { value: reserve },
  });
};

const completeAndSubmit = async () => {
  fillFinancing();
  fireEvent.click(
    screen.getByRole("button", { name: "Continue to documents" })
  );
  fireEvent.click(screen.getByRole("button", { name: "Create Request" }));
};

beforeEach(() => {
  sellerApi.listSellers.mockResolvedValue({ sellers });
  usersApi.list.mockResolvedValue({ users: [], pagination: {} });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReserveWizard seller question", () => {
  it("blocks advancing when the seller list is empty", async () => {
    sellerApi.listSellers.mockResolvedValue({ sellers: [] });
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReserveWizard lot={lot} currency="HNL" onSubmit={onSubmit} />);

    await screen.findByText(
      "No active sellers are available, so the reservation cannot be created yet."
    );
    fillClient();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    // The automatic option is disabled and the step stays on the client form.
    expect(
      screen.getByRole("radio", { name: /No one assisted me/ })
    ).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText("Financing plan")).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("advances without a seller and submits an automatic assignment", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReserveWizard lot={lot} currency="HNL" onSubmit={onSubmit} />);

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    expect(screen.getAllByText(/300 m²/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/300 m² m²/)).not.toBeInTheDocument();
    fillClient();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("Financing plan")).toBeInTheDocument();

    await completeAndSubmit();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      assignmentOrigin: "automatic",
      sellerId: "",
    });
  });

  it("submits the chosen seller as a manual assignment", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReserveWizard lot={lot} currency="HNL" onSubmit={onSubmit} />);

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    fillClient();
    fireEvent.click(screen.getByRole("radio", { name: /Cristofer Mejía/ }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await completeAndSubmit();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      assignmentOrigin: "manual",
      sellerId: 1,
    });
  });

  it("updates the summary rail when the seller selection changes", async () => {
    render(<ReserveWizard lot={lot} currency="HNL" onSubmit={vi.fn()} />);

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    const rail = screen.getByText("ASSIGNED SELLER").closest("section");
    expect(within(rail).getByText("Automatic assignment")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /Cristofer Mejía/ }));
    expect(within(rail).getByText("Cristofer Mejía")).toBeInTheDocument();
    expect(
      within(rail).getByText("They will contact you to follow up")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /No one assisted me/ }));
    expect(within(rail).getByText("Automatic assignment")).toBeInTheDocument();
  });

  it("assigns the reservation to the seller without asking for one", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const sellerUser = {
      id: 7,
      role: "seller",
      full_name: "Ana Vendedora",
      email: "ana@example.com",
    };

    render(
      <AuthContext.Provider value={{ user: sellerUser, token: "token" }}>
        <ReserveWizard lot={lot} currency="HNL" onSubmit={onSubmit} />
      </AuthContext.Provider>
    );

    expect(
      screen.queryByText("Did a seller assist you?")
    ).not.toBeInTheDocument();
    expect(sellerApi.listSellers).not.toHaveBeenCalled();

    const rail = screen.getByText("ASSIGNED SELLER").closest("section");
    expect(within(rail).getByText("Ana Vendedora")).toBeInTheDocument();
    expect(
      within(rail).getByText("This reservation will be assigned to you")
    ).toBeInTheDocument();

    fillClient();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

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

    render(<ReserveWizard lot={lot} currency="HNL" onSubmit={vi.fn()} />);

    const search = screen.getByPlaceholderText("Search by name, phone or email");
    fireEvent.change(search, { target: { value: "Ana" } });

    expect(
      await screen.findByText("Ana Histórica", {}, { timeout: 2500 })
    ).toBeInTheDocument();
    expect(screen.getByText("HISTORICAL")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Ana Histórica"));

    expect(screen.getAllByText("HISTORICAL").length).toBeGreaterThan(0);
    expect(screen.getByText("No email")).toBeInTheDocument();
  });

  it("shows the deployment currency in the amount labels", async () => {
    render(<ReserveWizard lot={lot} currency="USD" onSubmit={vi.fn()} />);

    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    fillClient();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(
      await screen.findByLabelText(/Reservation Amount \(USD\)/)
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Down Payment Amount \(USD\)/)
    ).toBeInTheDocument();
  });
});

describe("ReserveWizard financing rules", () => {
  const reachFinancing = async () => {
    render(<ReserveWizard lot={lot} currency="HNL" onSubmit={vi.fn()} />);
    expect(await screen.findByText("Omoa · 12 sales")).toBeInTheDocument();
    fillClient();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Financing plan")).toBeInTheDocument();
  };

  it("finances the price minus the prima and shows the prima balance", async () => {
    await reachFinancing();
    fillFinancing("300000", "150000");

    // financed = 750000 − 300000; prima balance = 300000 − 150000;
    // monthly = 450000 / 12. The reserve is not subtracted again.
    expect(screen.getAllByText(fmt(450000)).length).toBeGreaterThan(0);
    expect(screen.getByText(t("reservations.primaBalance"))).toBeInTheDocument();
    expect(screen.getAllByText(fmt(150000)).length).toBeGreaterThan(0);
    expect(screen.getByText(fmt(37500))).toBeInTheDocument();
  });

  it("blocks a reservation below the configured percentage of the prima", async () => {
    await reachFinancing();
    fillFinancing("300000", "100000");
    fireEvent.click(screen.getByRole("button", { name: "Continue to documents" }));

    expect(
      screen.getByText(
        t("reservations.minReserveAmount", {
          amount: 150000,
          currency: "HNL",
          percent: 50,
        })
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Financing plan")).toBeInTheDocument();
  });

  it("blocks a reservation greater than the prima", async () => {
    await reachFinancing();
    fillFinancing("200000", "300000");
    fireEvent.click(screen.getByRole("button", { name: "Continue to documents" }));

    expect(screen.getByText(t("reservations.reserveExceedsPrima"))).toBeInTheDocument();
  });

  it("clamps the payment term and the prima to the configured ranges", async () => {
    await reachFinancing();

    const term = screen.getByLabelText(/Payment Term/);
    fireEvent.change(term, { target: { value: "30" } });
    fireEvent.blur(term);
    expect(term).toHaveValue(24);

    const prima = screen.getByLabelText(/Down Payment Amount/);
    fireEvent.change(prima, { target: { value: "700000" } });
    fireEvent.blur(prima);
    expect(prima).toHaveValue(600000);

    fireEvent.change(prima, { target: { value: "1000" } });
    fireEvent.blur(prima);
    expect(prima).toHaveValue(150000);
  });
});
