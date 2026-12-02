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

import SellerClients from "./index";
import { usersApi } from "../../api";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../../api", () => ({
  usersApi: {
    listClients: vi.fn(),
  },
}));

vi.mock("../../components/ReassignClientsSheet", () => ({
  default: ({ open, clients }) =>
    open ? (
      <div data-testid="reassign-sheet" data-count={clients.length} />
    ) : null,
}));

vi.mock("@/contexts/LocaleContext", () => {
  const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key);
  return { useLocale: () => ({ t, locale: "es" }) };
});

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const CLIENTS = [
  {
    id: 10,
    full_name: "Milton Perez",
    email: "milton.perez@gmail.com",
    creator_name: "Cristofer Hernandez",
    created_at: "2026-02-12T10:00:00Z",
    state: "active",
    contracts: [
      {
        id: 16,
        guid: "g-16",
        lot_name: "Lote 011",
        project_name: "Mar de Plata",
        status: "approved",
      },
      {
        id: 12,
        guid: "g-12",
        lot_name: "Lote 012",
        project_name: "Mar de Plata",
        status: "signed",
      },
    ],
  },
  {
    id: 11,
    full_name: "Sergio Peralta",
    email: "serpel.js2@gmail.com",
    creator_name: "Cristofer Hernandez",
    created_at: "2026-01-28T10:00:00Z",
    state: "reservation",
    contracts: [],
    reserved_lot: { contract_id: 30, lot_name: "Lote 021", project_name: "Costamar" },
  },
  {
    id: 12,
    full_name: "Ana Torres",
    email: "ana.torres@gmail.com",
    creator_name: "Cristofer Hernandez",
    created_at: "2025-12-18T10:00:00Z",
    state: "prospect",
    contracts: [],
  },
];

const PORTFOLIO = {
  clients: CLIENTS,
  summary: { clients: 12, contracts: 9, in_reservation: 3, prospects: 1 },
  seller: { id: 1, full_name: "Cristofer Hernandez" },
  pagination: { total: 12 },
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/users/1/clients"]}>
      <Routes>
        <Route path="/users/:id/clients" element={<SellerClients />} />
        <Route path="/users/clients" element={<div>all-clients-route</div>} />
      </Routes>
    </MemoryRouter>
  );

const rowFor = async (name) =>
  within((await screen.findAllByText(name))[0].closest("tr"));

beforeEach(() => {
  vi.clearAllMocks();
  usersApi.listClients.mockResolvedValue(PORTFOLIO);
});

describe("Seller clients page", () => {
  it("loads the portfolio of the routed seller", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    expect(usersApi.listClients).toHaveBeenCalledWith({
      sellerId: 1,
      page: 1,
      per_page: 20,
    });
  });

  it("stacks one contract line per contract", async () => {
    renderPage();
    const row = await rowFor("Milton Perez");

    expect(row.getByText("#16 · Lote 011 · Mar de Plata")).toBeInTheDocument();
    expect(row.getByText("#12 · Lote 012 · Mar de Plata")).toBeInTheDocument();
  });

  it("shows the reserved lot for a client without a contract", async () => {
    renderPage();
    const row = await rowFor("Sergio Peralta");

    expect(row.getByText("users.clients.noContract")).toBeInTheDocument();
    expect(row.getByText("Lote 021 · Costamar")).toBeInTheDocument();
  });

  it("shows no lot for a prospect", async () => {
    renderPage();
    const row = await rowFor("Ana Torres");

    expect(row.getByText("users.clients.noContract")).toBeInTheDocument();
    expect(row.getByText("users.clients.noLot")).toBeInTheDocument();
  });

  it("renders the header subtotal from the summary", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    expect(
      screen.getByText(
        "12 users.clientPlural · 9 users.contractPlural · 3 users.clients.stateReservationCount · 1 users.clients.stateProspectCount"
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText('users.clients.title:{"name":"Cristofer Hernandez"}')
    ).toBeInTheDocument();
  });

  it("filters by search term and offers to clear the filter", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    const search = screen.getByRole("textbox");
    fireEvent.change(search, { target: { value: "lote 011" } });
    fireEvent.submit(search.closest("form"));

    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenLastCalledWith({
        sellerId: 1,
        page: 1,
        per_page: 20,
        search_term: "lote 011",
      })
    );
    expect(screen.getByText("users.clients.clearFilter")).toBeInTheDocument();
  });

  it("opens the reassignment sheet from the positive note", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    const note = screen
      .getByText('users.clients.assignmentNote:{"name":"Cristofer Hernandez","count":12}')
      .closest("[class*='bg-brand-faint']");

    // Frame 06e: the guidance is a positive notice, not a gray card.
    expect(note.className).toContain("bg-brand-faint");
    expect(note.className).toContain("border-brand-faint-border");

    fireEvent.click(screen.getByText("users.clients.reassignLink"));
    expect(await screen.findByTestId("reassign-sheet")).toBeInTheDocument();
  });

  it("links to the seller's contracts with a single arrow", async () => {
    renderPage();
    await screen.findAllByText("Milton Perez");

    const link = screen.getByText("users.clients.viewSellerContracts");
    expect(link.closest("a")).toHaveAttribute("href", "/contracts?seller_id=1");
    // The copy already ends in "→": no extra arrow glyph may be rendered.
    expect(link.querySelector("svg")).toBeNull();
    expect(link.textContent).toBe("users.clients.viewSellerContracts");
  });

  it("shows the no-results state when a search matches nothing", async () => {
    usersApi.listClients.mockResolvedValue({
      clients: [],
      summary: { clients: 0, contracts: 0, in_reservation: 0, prospects: 0 },
      seller: PORTFOLIO.seller,
      pagination: { total: 0 },
    });
    renderPage();
    await screen.findByText('users.clients.sellerFilter:{"name":"Cristofer Hernandez"}');

    const search = screen.getByRole("textbox");
    fireEvent.change(search, { target: { value: "inexistente" } });
    fireEvent.submit(search.closest("form"));

    expect(await screen.findByText("users.clients.noResults")).toBeInTheDocument();
  });

  it("renders the seller chip with a control that leaves the book", async () => {
    renderPage();
    await screen.findByText('users.clients.sellerFilter:{"name":"Cristofer Hernandez"}');

    fireEvent.click(screen.getByRole("button", { name: "users.clients.removeSellerFilter" }));

    await waitFor(() =>
      expect(screen.getByText("all-clients-route")).toBeInTheDocument()
    );
  });

  it("keeps the search when leaving the seller through the chip", async () => {
    renderPage();
    await screen.findByText('users.clients.sellerFilter:{"name":"Cristofer Hernandez"}');

    const search = screen.getByRole("textbox");
    fireEvent.change(search, { target: { value: "milton" } });
    fireEvent.submit(search.closest("form"));
    await waitFor(() => expect(screen.getByText("users.clients.clearFilter")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "users.clients.removeSellerFilter" }));

    expect(screen.getByText("all-clients-route")).toBeInTheDocument();
  });

  it("requests the next page and renders its rows", async () => {
    const pageTwoClient = {
      id: 21,
      full_name: "Page Two Client",
      email: "page2@example.com",
      creator_name: "Cristofer Hernandez",
      created_at: "2025-12-01T10:00:00Z",
      state: "prospect",
      contracts: [],
    };
    usersApi.listClients.mockImplementation(({ page }) =>
      Promise.resolve({
        clients: page === 2 ? [pageTwoClient] : [CLIENTS[0]],
        summary: PORTFOLIO.summary,
        seller: PORTFOLIO.seller,
        pagination: { page, per_page: 20, total: 21, total_pages: 2 },
      })
    );

    renderPage();
    await screen.findAllByText("Milton Perez");

    fireEvent.click(screen.getByRole("button", { name: "pagination.next" }));

    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenLastCalledWith({
        sellerId: 1,
        page: 2,
        per_page: 20,
      })
    );
    expect((await screen.findAllByText("Page Two Client")).length).toBeGreaterThan(0);
  });

  it("returns to page 1 when the search changes", async () => {
    usersApi.listClients.mockResolvedValue({
      ...PORTFOLIO,
      pagination: { page: 1, per_page: 20, total: 21, total_pages: 2 },
    });

    renderPage();
    await screen.findAllByText("Milton Perez");
    fireEvent.click(screen.getByRole("button", { name: "pagination.next" }));
    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenLastCalledWith({
        sellerId: 1,
        page: 2,
        per_page: 20,
      })
    );

    const search = screen.getByRole("textbox");
    fireEvent.change(search, { target: { value: "ana" } });
    fireEvent.submit(search.closest("form"));

    await waitFor(() =>
      expect(usersApi.listClients).toHaveBeenLastCalledWith({
        sellerId: 1,
        page: 1,
        per_page: 20,
        search_term: "ana",
      })
    );
  });

  it("loads the whole portfolio before opening reassignment", async () => {
    const manyClients = Array.from({ length: 21 }, (_, index) => ({
      id: 100 + index,
      full_name: `Client ${index}`,
      email: `client${index}@example.com`,
      creator_name: "Cristofer Hernandez",
      created_at: "2025-12-01T10:00:00Z",
      state: "prospect",
      contracts: [],
    }));
    const listResponse = (clients, page, perPage) => ({
      clients,
      summary: { clients: 21, contracts: 0, in_reservation: 0, prospects: 21 },
      seller: PORTFOLIO.seller,
      pagination: { page, per_page: perPage, total: 21, total_pages: 2 },
    });
    usersApi.listClients.mockImplementation(({ page, per_page }) => {
      if (per_page === 200) {
        return Promise.resolve(
          page === 1
            ? listResponse(manyClients.slice(0, 20), 1, 200)
            : listResponse(manyClients.slice(20), 2, 200)
        );
      }
      return Promise.resolve(listResponse(manyClients.slice(0, 20), 1, 20));
    });

    renderPage();
    await screen.findAllByText("Client 0");

    fireEvent.click(screen.getByText("users.clients.reassignLink"));

    const sheet = await screen.findByTestId("reassign-sheet");
    expect(sheet).toHaveAttribute("data-count", "21");
    const calls = usersApi.listClients.mock.calls.map(([args]) => args);
    expect(calls).toContainEqual({ sellerId: 1, page: 1, per_page: 200 });
    expect(calls).toContainEqual({ sellerId: 1, page: 2, per_page: 200 });
  });
});
