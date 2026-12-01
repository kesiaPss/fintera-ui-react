import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as matchers from "@testing-library/jest-dom/matchers";
import { MemoryRouter } from "react-router-dom";

import AuthContext from "@/contexts/AuthContext";
import CreateUser from "./index";
import { usersApi } from "../../api";
import { sellerApi } from "@/features/seller/api";

expect.extend(matchers);
afterEach(cleanup);

vi.mock("../../api", () => ({
  usersApi: {
    create: vi.fn(),
  },
}));

vi.mock("@/features/seller/api", () => ({
  sellerApi: {
    listSellers: vi.fn(),
  },
}));

// The form itself is covered by its own component; here we only need to submit
// the payload the page composes.
vi.mock("../../components/UserForm", () => ({
  default: ({ onSubmit, error }) => (
    <div>
      <button
        type="button"
        onClick={() =>
          onSubmit({
            full_name: "Ana",
            email: "ana@example.com",
            phone: "",
            identity: "",
            rtn: "",
            address: "",
            role: "user",
            password: "",
          })
        }
      >
        fake-submit
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  ),
}));

vi.mock("@/contexts/LocaleContext", () => {
  const t = (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key);
  return { useLocale: () => ({ t, locale: "es" }) };
});

const renderWithState = (state) =>
  render(
    <AuthContext.Provider value={{ user: { id: 99, role: "admin" } }}>
      <MemoryRouter initialEntries={[{ pathname: "/users/create", state }]}>
        <CreateUser />
      </MemoryRouter>
    </AuthContext.Provider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  usersApi.create.mockResolvedValue({ user: { id: 42 } });
  sellerApi.listSellers.mockResolvedValue({
    sellers: [{ id: 7, full_name: "Cristofer Hernandez" }],
  });
});

describe("Create user seller ownership", () => {
  it("asks which seller owns the client when opened from the client book", async () => {
    renderWithState({ from: "clients" });

    expect(
      await screen.findByRole("combobox", { name: /users\.clients\.newSeller/ })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("fake-submit"));
    expect(await screen.findByText("users.clients.sellerRequired")).toBeInTheDocument();
    expect(usersApi.create).not.toHaveBeenCalled();
  });

  it("sends the chosen seller and returns to that portfolio", async () => {
    renderWithState({ from: "clients" });
    const select = await screen.findByRole("combobox", {
      name: /users\.clients\.newSeller/,
    });
    fireEvent.change(select, { target: { value: "7" } });

    fireEvent.click(screen.getByText("fake-submit"));

    await waitFor(() =>
      expect(usersApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ seller_id: 7, Role: "user" })
      )
    );
  });

  it("keeps the seller in context when arriving from one seller's page", async () => {
    renderWithState({ sellerId: 3 });

    expect(
      screen.queryByRole("combobox", { name: /users\.clients\.newSeller/ })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("fake-submit"));

    await waitFor(() =>
      expect(usersApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ seller_id: 3 })
      )
    );
  });

  it("does not ask for a seller on the regular users entry point", async () => {
    renderWithState(undefined);

    await screen.findByText("fake-submit");
    expect(
      screen.queryByRole("combobox", { name: /users\.clients\.newSeller/ })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("fake-submit"));
    await waitFor(() => expect(usersApi.create).toHaveBeenCalled());
    expect(usersApi.create.mock.calls[0][0]).not.toHaveProperty("seller_id");
  });
});
