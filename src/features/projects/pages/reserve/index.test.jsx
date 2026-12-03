import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import { MemoryRouter } from "react-router-dom";
import en from "../../../../locales/en.json";
import Reserve from "./index";
import { projectsApi } from "../../api";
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

vi.mock("react-router-dom", async () => {
  const { MemoryRouter } = await import("react-router-dom");
  return {
    useParams: () => ({ id: "14", lot_id: "239" }),
    useNavigate: () => vi.fn(),
    Link: ({ to, children }) => <a href={to}>{children}</a>,
    MemoryRouter,
  };
});

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t, locale: "en" }),
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("@/shared/editor/MessageEditor", () => ({
  default: () => <div data-testid="message-editor" />,
}));

vi.mock("framer-motion", () => {
  const Motion = ({ children }) => <div>{children}</div>;
  return {
    motion: new Proxy({}, { get: () => Motion }),
    AnimatePresence: ({ children }) => <>{children}</>,
  };
});

vi.mock("../../api", () => ({
  projectsApi: {
    getLot: vi.fn(),
    get: vi.fn(),
    createContract: vi.fn(),
  },
}));

vi.mock("../../../seller/api", () => ({
  sellerApi: { listSellers: vi.fn() },
}));

vi.mock("../../../users/api", () => ({
  usersApi: { list: vi.fn() },
}));

const lot = {
  name: "Lote 3",
  status: "available",
  price: 750000,
};

beforeEach(() => {
  localStorage.clear();
  projectsApi.getLot.mockResolvedValue({ lot });
  projectsApi.get.mockResolvedValue({ project: { name: "Portal Mar de Plata" } });
  sellerApi.listSellers.mockResolvedValue({
    sellers: [{ id: 1, full_name: "Cristofer Mejía", address: "Omoa", sales_count: 12 }],
  });
  usersApi.list.mockResolvedValue({ users: [], pagination: {} });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

const renderReserve = () =>
  render(
    <MemoryRouter initialEntries={["/projects/14/lots/239/contracts/create"]}>
      <Reserve />
    </MemoryRouter>
  );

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

const completeAndSubmit = async () => {
  fireEvent.click(
    screen.getByRole("button", { name: "Continue to financing" })
  );
  await screen.findByRole("heading", { name: "Financing plan" });
  await waitFor(() =>
    expect(screen.getByLabelText("Initial down payment").value).toBe("150000")
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Continue to documents" })
  );
  await screen.findByRole("heading", { name: "Documents" });
  fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));
};

describe("Reserve page submit errors", () => {
  it("shows the dedicated message when the API has no active sellers", async () => {
    projectsApi.createContract.mockRejectedValue({
      message: "No hay vendedores activos",
      status: 503,
      code: "NO_ACTIVE_SELLERS",
    });
    renderReserve();

    await screen.findByText("Omoa · 12 sales");
    fillClient();
    await completeAndSubmit();

    await waitFor(() =>
      expect(
        screen.getByText(t("reservations.errorNoSellers"))
      ).toBeInTheDocument()
    );
    expect(screen.queryByText(t("reservations.errorCreatingContract"))).toBeNull();
  });

  it("falls back to the generic message for other rejections", async () => {
    projectsApi.createContract.mockRejectedValue({
      message: "El lote ya no está disponible",
      status: 422,
    });
    renderReserve();

    await screen.findByText("Omoa · 12 sales");
    fillClient();
    await completeAndSubmit();

    await waitFor(() =>
      expect(screen.getByText("El lote ya no está disponible")).toBeInTheDocument()
    );
  });

  it("clears the saved draft after a successful create", async () => {
    projectsApi.createContract.mockResolvedValue({ contract: { id: 1 } });
    renderReserve();

    await screen.findByText("Omoa · 12 sales");
    fillClient();
    fireEvent.click(screen.getAllByRole("button", { name: "Save draft" })[0]);
    expect(localStorage.getItem(DRAFT_KEY)).not.toBeNull();

    await completeAndSubmit();

    await waitFor(() =>
      expect(projectsApi.createContract).toHaveBeenCalledTimes(1)
    );
    expect(localStorage.getItem(DRAFT_KEY)).toBeNull();
  });
});
