import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";

import ReassignClientsSheet from "./ReassignClientsSheet";
import { usersApi } from "../api";
import { sellerApi } from "@/features/seller/api";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../api", () => ({
  usersApi: {
    reassignClients: vi.fn(),
  },
}));

vi.mock("@/features/seller/api", () => ({
  sellerApi: {
    listSellers: vi.fn(),
  },
}));

vi.mock("@/contexts/LocaleContext", () => {
  const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key);
  return { useLocale: () => ({ t, locale: "es" }) };
});

const showToast = vi.fn();

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: (...args) => showToast(...args) }),
}));

const CLIENTS = [
  {
    id: 10,
    full_name: "Milton Perez",
    state: "active",
    contracts: [
      { id: 16, lot_name: "Lote 011", project_name: "Mar de Plata" },
      { id: 12, lot_name: "Lote 012", project_name: "Mar de Plata" },
    ],
  },
  {
    id: 11,
    full_name: "Sergio Peralta",
    state: "reservation",
    contracts: [],
    reserved_lot: { lot_name: "Lote 021", project_name: "Costamar" },
  },
  {
    id: 12,
    full_name: "Ana Torres",
    state: "prospect",
    contracts: [],
  },
];

const SELLERS = [
  { id: 1, full_name: "Cristofer Hernandez" },
  { id: 2, full_name: "Daniela Núñez", clients_count: 5 },
];

const renderSheet = (props = {}) =>
  render(
    <ReassignClientsSheet
      open
      sellerId={1}
      sellerName="Cristofer Hernandez"
      clients={CLIENTS}
      onClose={vi.fn()}
      onReassigned={vi.fn()}
      {...props}
    />
  );

beforeEach(() => {
  vi.clearAllMocks();
  sellerApi.listSellers.mockResolvedValue({ sellers: SELLERS });
  usersApi.reassignClients.mockResolvedValue({ reassigned: 3, remaining: 0 });
});

describe("Reassign clients sheet", () => {
  it("lists the portfolio with a contract summary per client", async () => {
    renderSheet();
    await screen.findByText("Daniela Núñez");

    expect(screen.getByText("Milton Perez")).toBeInTheDocument();
    expect(
      screen.getByText('#16, #12 · users.clients.contractCount:{"count":2}')
    ).toBeInTheDocument();
    expect(screen.getByText("users.clients.noContract · Lote 021")).toBeInTheDocument();
    expect(
      screen.getByText("users.clients.noContract · users.clients.noLotShort")
    ).toBeInTheDocument();
  });

  it("selects every client by default", async () => {
    renderSheet();
    await screen.findByText("Daniela Núñez");

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(3);
    checkboxes.forEach((box) => expect(box).toBeChecked());
    expect(
      screen.getByText('users.clients.selectedOf:{"selected":3,"total":3}')
    ).toBeInTheDocument();
  });

  it("requires a target seller before submitting", async () => {
    renderSheet();
    await screen.findByText("Daniela Núñez");

    expect(screen.getByRole("button", { name: /reassignSubmit/ })).toBeDisabled();

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });

    expect(
      screen.getByText('users.clients.targetHint:{"name":"Daniela Núñez","count":5}')
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reassignSubmit/ })).toBeEnabled();
  });

  it("excludes the origin seller from the target list", async () => {
    renderSheet();
    await screen.findByText("Daniela Núñez");

    const options = screen.getAllByRole("option").map((option) => option.textContent);
    expect(options).not.toContain("Cristofer Hernandez");
  });

  it("submits only the selected clients and names the count", async () => {
    const onReassigned = vi.fn();
    renderSheet({ onReassigned });
    await screen.findByText("Daniela Núñez");

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    fireEvent.change(screen.getByPlaceholderText("users.clients.reasonPlaceholder"), {
      target: { value: "cambio de zona" },
    });

    const submit = screen.getByRole("button", { name: /reassignSubmit/ });
    expect(submit).toHaveTextContent('users.clients.reassignSubmit:{"count":2}');
    fireEvent.click(submit);

    await waitFor(() =>
      expect(usersApi.reassignClients).toHaveBeenCalledWith(1, {
        target_seller_id: 2,
        client_ids: [11, 12],
        reason: "cambio de zona",
      })
    );
    await waitFor(() => expect(onReassigned).toHaveBeenCalledWith(3));
  });

  it("warns when fewer clients moved than selected", async () => {
    usersApi.reassignClients.mockResolvedValue({ reassigned: 1, remaining: 2 });
    renderSheet();
    await screen.findByText("Daniela Núñez");

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: /reassignSubmit/ }));

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        'users.clients.partialReassign:{"count":1}',
        "warning"
      )
    );
  });

  it("surfaces an API error inside the sheet", async () => {
    usersApi.reassignClients.mockRejectedValue(new Error("sin permiso"));
    renderSheet();
    await screen.findByText("Daniela Núñez");

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: /reassignSubmit/ }));

    expect(await screen.findByText("sin permiso")).toBeInTheDocument();
  });
});
