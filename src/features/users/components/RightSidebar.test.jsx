import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import { MemoryRouter } from "react-router-dom";

import RightSidebar from "./RightSidebar";
import AuthContext from "@/contexts/AuthContext";
import { usersApi } from "@/features/users/api";
import { reportsApi } from "@/shared/api/reports";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("@/features/users/api", () => ({
  usersApi: {
    getSummary: vi.fn(),
    getContracts: vi.fn(),
  },
}));

vi.mock("@/shared/api/reports", () => ({
  reportsApi: {
    downloadUserBalancePDF: vi.fn(),
  },
}));

vi.mock("./SellerScoreSummary", () => ({
  default: () => <div data-testid="seller-score" />,
}));

vi.mock("@/contexts/LocaleContext", () => {
  const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key);
  return { useLocale: () => ({ t, locale: "es" }) };
});

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const CLIENT = {
  id: 10,
  full_name: "Milton Perez",
  email: "milton.perez@gmail.com",
  role: "user",
  status: "active",
  created_at: "2026-02-12T10:00:00Z",
  credit_score: 720,
  creator_id: 1,
  creator_name: "Cristofer Hernandez",
  creator_role: "seller",
};

const CONTRACTS = {
  contracts: [
    { id: 16, guid: "g-16", lot_name: "Lote 011", status: "approved" },
    { id: 12, guid: "g-12", lot_name: "Lote 012", status: "cancelled" },
  ],
};

const renderDrawer = (user) =>
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: { id: 99, role: "admin" } }}>
        <RightSidebar user={user} onClose={vi.fn()} />
      </AuthContext.Provider>
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
  usersApi.getSummary.mockResolvedValue({ balance: 0, currency: "HNL" });
  usersApi.getContracts.mockResolvedValue(CONTRACTS);
  reportsApi.downloadUserBalancePDF.mockResolvedValue(new Blob());
});

describe("User detail drawer", () => {
  it("counts the contracts it lists in the profile summary", async () => {
    renderDrawer(CLIENT);
    await screen.findByText("#16 · Lote 011");

    expect(
      screen.getByText(
        'users.clientProfileSummary:{"role":"userFilter.client","date":"12 feb 2026","count":2,"contracts":"users.contractPlural"}'
      )
    ).toBeInTheDocument();
  });

  it("lists every contract with its lot and status", async () => {
    renderDrawer(CLIENT);
    await screen.findByText("#16 · Lote 011");

    expect(screen.getByText("#12 · Lote 012")).toBeInTheDocument();
    expect(screen.getByText("contracts.status.approved")).toBeInTheDocument();
    expect(screen.getByText("contracts.status.cancelled")).toBeInTheDocument();
    expect(screen.getByText("#16 · Lote 011").closest("a")).toHaveAttribute(
      "href",
      "/contracts/g-16"
    );
  });

  it("shows the creating seller and links to their portfolio", async () => {
    renderDrawer(CLIENT);
    await screen.findByText("users.viewTheirClients");

    expect(screen.getByText("Cristofer Hernandez")).toBeInTheDocument();
    expect(screen.getByText("users.viewTheirClients")).toHaveAttribute(
      "href",
      "/users/1/clients"
    );
  });

  it("omits the creator block when a client was not registered by a seller", async () => {
    renderDrawer({ ...CLIENT, creator_role: "admin" });
    await screen.findByText("#16 · Lote 011");

    expect(screen.queryByText("users.viewTheirClients")).not.toBeInTheDocument();
  });

  it("no longer renders a client count for clients", async () => {
    renderDrawer({ ...CLIENT, clients_count: 4 });
    await screen.findByText("#16 · Lote 011");

    expect(screen.queryByText("users.clientCount")).not.toBeInTheDocument();
  });

  it("uses client wording for the drawer actions", async () => {
    renderDrawer(CLIENT);
    await screen.findByText("users.editClient");

    expect(screen.getByText("users.deactivateClient")).toBeInTheDocument();
    expect(usersApi.getContracts).toHaveBeenCalledWith(10);
  });

  it("keeps the score panel for sellers and skips the contract fetch", async () => {
    renderDrawer({ id: 1, full_name: "Cristofer", role: "seller", status: "active" });

    expect(await screen.findByTestId("seller-score")).toBeInTheDocument();
    await waitFor(() => expect(usersApi.getContracts).not.toHaveBeenCalled());
    expect(screen.getByText("users.editUser")).toBeInTheDocument();
  });

  it("renders the impersonation action only when the caller wires it", async () => {
    const seller = {
      id: 7,
      full_name: "Ana Seller",
      role: "seller",
      status: "active",
    };
    const onImpersonate = vi.fn();
    const drawer = (props) => (
      <MemoryRouter>
        <AuthContext.Provider value={{ user: { id: 99, role: "admin" } }}>
          <RightSidebar user={seller} onClose={vi.fn()} {...props} />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    const first = render(drawer({ onImpersonate }));
    fireEvent.click(await screen.findByText("users.loginAs"));
    expect(onImpersonate).toHaveBeenCalledWith(seller);
    first.unmount();

    render(drawer({}));
    await screen.findByText("users.editUser");
    expect(screen.queryByText("users.loginAs")).not.toBeInTheDocument();
  });
});
