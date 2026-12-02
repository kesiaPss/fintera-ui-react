import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import AllClients from "./all";
import { usersApi } from "../../api";
import { sellerApi } from "@/features/seller/api";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../../api", () => ({
  usersApi: {
    listClients: vi.fn(),
  },
}));

vi.mock("@/features/seller/api", () => ({
  sellerApi: {
    listSellers: vi.fn(),
  },
}));

vi.mock("../../components/ReassignClientsSheet", () => ({
  default: ({ open }) => (open ? <div data-testid="reassign-sheet" /> : null),
}));

vi.mock("@/contexts/LocaleContext", () => {
  const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key);
  return { useLocale: () => ({ t, locale: "es" }) };
});

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const UNFILTERED = {
  clients: [
    {
      id: 10,
      full_name: "Milton Perez",
      email: "milton@example.com",
      creator_name: "Cristofer Hernandez",
      created_at: "2026-02-12T10:00:00Z",
      state: "active",
      contracts: [
        { id: 16, guid: "g-16", lot_name: "Lote 011", project_name: "Mar de Plata" },
      ],
    },
    {
      id: 11,
      full_name: "Ana Torres",
      email: "ana@example.com",
      creator_name: "Daniela Núñez",
      created_at: "2026-01-05T10:00:00Z",
      state: "prospect",
      contracts: [],
    },
  ],
  summary: { clients: 2, contracts: 1, in_reservation: 0, prospects: 1 },
  seller: null,
  pagination: { total: 2 },
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/users/clients"]}>
      <Routes>
        <Route path="/users/clients" element={<AllClients />} />
        <Route path="/users/:id/clients" element={<div>seller-route</div>} />
      </Routes>
    </MemoryRouter>
  );

const sellerSelect = () =>
  screen.getByRole("combobox", { name: "users.clients.sellerLabel" });

// The shared Table renders a desktop row and a mobile card for every client, so
// row assertions scope to the <tr>.
const rowOf = async (name) => {
  const matches = await screen.findAllByText(name);
  const row = matches
    .map((node) => node.closest("tr"))
    .find((candidate) => candidate != null);
  return within(row);
};

beforeEach(() => {
  vi.clearAllMocks();
  usersApi.listClients.mockResolvedValue(UNFILTERED);
  sellerApi.listSellers.mockResolvedValue({
    sellers: [
      { id: 1, full_name: "Cristofer Hernandez" },
      { id: 2, full_name: "Daniela Núñez" },
    ],
  });
});

describe("All clients page", () => {
  it("asks for every seller's clients", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    expect(usersApi.listClients).toHaveBeenCalledWith({
      sellerId: null,
      page: 1,
      per_page: 20,
    });
    expect(screen.getByText("users.clients.allTitle")).toBeInTheDocument();
  });

  it("offers a seller filter and reports the creator per row", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    expect(sellerSelect()).toBeInTheDocument();
    expect((await rowOf("Milton Perez")).getByText("Cristofer Hernandez")).toBeInTheDocument();
    expect((await rowOf("Ana Torres")).getByText("Daniela Núñez")).toBeInTheDocument();
  });

  it("filters to one seller and turns the select into a removable chip", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    fireEvent.change(sellerSelect(), { target: { value: "2" } });

    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenLastCalledWith({
        sellerId: 2,
        page: 1,
        per_page: 20,
      })
    );
    expect(
      screen.getByText('users.clients.title:{"name":"Daniela Núñez"}')
    ).toBeInTheDocument();
    expect(
      screen.getByText('users.clients.sellerFilter:{"name":"Daniela Núñez"}')
    ).toBeInTheDocument();
    // Per-seller affordances appear once a seller is in context.
    expect(await screen.findByText("users.clients.reassignLink")).toBeInTheDocument();
  });

  it("returns to the unfiltered book when the chip is removed", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    fireEvent.change(sellerSelect(), { target: { value: "1" } });
    const removeButton = await screen.findByRole("button", {
      name: "users.clients.removeSellerFilter",
    });

    fireEvent.click(removeButton);

    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenLastCalledWith({
        sellerId: null,
        page: 1,
        per_page: 20,
      })
    );
    expect(screen.getByText("users.clients.allTitle")).toBeInTheDocument();
    expect(screen.queryByText("users.clients.reassignLink")).not.toBeInTheDocument();
    expect(sellerSelect()).toBeInTheDocument();
  });

  it("hides the contracts deep link while browsing every seller", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    expect(
      screen.queryByText("users.clients.viewSellerContracts")
    ).not.toBeInTheDocument();
  });

  it("honors a ?seller_id deep link and filters from the start", async () => {
    render(
      <MemoryRouter initialEntries={["/users/clients?seller_id=2"]}>
        <Routes>
          <Route path="/users/clients" element={<AllClients />} />
        </Routes>
      </MemoryRouter>
    );
    await screen.findAllByText("Milton Perez");

    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenCalledWith({
        sellerId: 2,
        page: 1,
        per_page: 20,
      })
    );
    expect(screen.getByText("users.clients.reassignLink")).toBeInTheDocument();
  });

  it("pages every seller's clients and keeps the unfiltered scope", async () => {
    usersApi.listClients.mockImplementation(({ page }) =>
      Promise.resolve({
        ...UNFILTERED,
        clients: page === 2
          ? [
              {
                id: 30,
                full_name: "Second Page Client",
                email: "second@example.com",
                creator_name: "Daniela Núñez",
                created_at: "2025-11-01T10:00:00Z",
                state: "prospect",
                contracts: [],
              },
            ]
          : UNFILTERED.clients,
        pagination: { page, per_page: 20, total: 21, total_pages: 2 },
      })
    );

    renderPage();
    await screen.findAllByText("Milton Perez");

    fireEvent.click(screen.getByRole("button", { name: "pagination.next" }));

    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenLastCalledWith({
        sellerId: null,
        page: 2,
        per_page: 20,
      })
    );
    expect((await screen.findAllByText("Second Page Client")).length).toBeGreaterThan(0);
  });
});
