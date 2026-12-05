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
import Reserve from "./index";
import { projectsApi } from "../../api";
import { paymentsApi } from "../../../payments/api";
import { sellerApi } from "../../../seller/api";
import { usersApi } from "../../../users/api";
import { DEFAULT_GENERAL_SETTINGS } from "@/contexts/generalSettings";

expect.extend(matchers);

const DRAFT_KEY = "fintera:reserve-draft:14:239";

// The wizard derives the cash due date from the chosen months the same way.
const cashDate = (months) => format(addMonths(new Date(), months), "yyyy-MM-dd");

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

const navigateMock = vi.hoisted(() => vi.fn());
const toastMock = vi.hoisted(() => ({ showToast: vi.fn() }));
const settingsHolder = vi.hoisted(() => ({ settings: null }));

vi.mock("react-router-dom", async () => {
  const { MemoryRouter } = await import("react-router-dom");
  return {
    useParams: () => ({ id: "14", lot_id: "239" }),
    useNavigate: () => navigateMock,
    Link: ({ to, children }) => <a href={to}>{children}</a>,
    MemoryRouter,
  };
});

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t, locale: "en" }),
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => toastMock,
}));

vi.mock("@/contexts/generalSettings", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useGeneralSettings: () => ({
      settings: settingsHolder.settings ?? actual.DEFAULT_GENERAL_SETTINGS,
      loading: false,
      update: vi.fn(),
      refresh: vi.fn(),
    }),
  };
});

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
    listPaymentInstructionsCached: vi.fn(),
  },
  financingPreviewAPI: {
    preview: vi.fn(),
  },
}));

vi.mock("../../../payments/api", () => ({
  paymentsApi: { uploadReceipt: vi.fn() },
}));

vi.mock("../../../seller/api", () => ({
  sellerApi: { listSellers: vi.fn() },
}));

vi.mock("../../../users/api", () => ({
  usersApi: { list: vi.fn() },
}));

import { financingPreviewAPI } from "../../api";

const lot = {
  name: "Lote 3",
  status: "available",
  price: 750000,
};

beforeEach(() => {
  localStorage.clear();
  settingsHolder.settings = {
    ...DEFAULT_GENERAL_SETTINGS,
    require_identity_document: false,
    require_tax_document: false,
  };
  projectsApi.getLot.mockResolvedValue({ lot });
  projectsApi.get.mockResolvedValue({ project: { name: "Portal Mar de Plata" } });
  projectsApi.listPaymentInstructionsCached.mockResolvedValue({
    payment_instructions: [
      {
        id: 3,
        bank_name: "Banco Atlántida",
        beneficiary_name: "Portal Mar de Plata",
        account_number: "741-209-4321",
        account_type: "savings",
        currency: "HNL",
        is_default: false,
      },
      {
        id: 7,
        bank_name: "BAC Credomatic",
        beneficiary_name: "Portal Mar de Plata",
        account_number: "000-102-9988",
        account_type: "checking",
        currency: "HNL",
        is_default: true,
      },
    ],
  });
  sellerApi.listSellers.mockResolvedValue({
    sellers: [{ id: 1, full_name: "Cristofer Mejía", address: "Omoa", sales_count: 12 }],
  });
  usersApi.list.mockResolvedValue({ users: [], pagination: {} });
  financingPreviewAPI.preview.mockRejectedValue({ message: "offline" });
  paymentsApi.uploadReceipt.mockResolvedValue({});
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
  fireEvent.change(screen.getByLabelText(/RTN/), {
    target: { value: "0801-1990-00999-0" },
  });
};

const reachDocuments = async () => {
  await screen.findByText("Omoa · 12 sales");
  fillClient();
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
};

const completeAndSubmit = async () => {
  await reachDocuments();
  fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));
};

const attachReceipt = () => {
  fireEvent.change(screen.getByLabelText("Reservation receipt"), {
    target: {
      files: [new File(["transfer"], "receipt.png", { type: "image/png" })],
    },
  });
};

describe("Reserve page submit errors", () => {
  it("shows the dedicated message when the API has no active sellers", async () => {
    projectsApi.createContract.mockRejectedValue({
      message: "No hay vendedores activos",
      status: 503,
      code: "NO_ACTIVE_SELLERS",
    });
    renderReserve();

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

  it("maps IDENTITY_DOCUMENTS_REQUIRED rejections to inline row errors", async () => {
    projectsApi.createContract.mockRejectedValue({
      message: "Faltan documentos",
      status: 422,
      code: "IDENTITY_DOCUMENTS_REQUIRED",
      body: { missing: ["dni", "rtn"] },
    });
    renderReserve();

    await completeAndSubmit();

    await waitFor(() =>
      expect(
        screen.getByText(t("reservations.sellerWizard.documentsRequired.identity"))
      ).toBeInTheDocument()
    );
    expect(
      screen.getByText(t("reservations.sellerWizard.documentsRequired.rtn"))
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Faltan documentos")
    ).not.toBeInTheDocument();
    expect(toastMock.showToast).not.toHaveBeenCalled();
  });

  it("keeps the generic banner when the missing kinds are unknown", async () => {
    projectsApi.createContract.mockRejectedValue({
      message: "Faltan documentos",
      status: 422,
      code: "IDENTITY_DOCUMENTS_REQUIRED",
      body: { missing: [] },
    });
    renderReserve();

    await completeAndSubmit();

    await waitFor(() =>
      expect(screen.getByText("Faltan documentos")).toBeInTheDocument()
    );
  });

  it("blocks the request before the API when the policy requires documents", async () => {
    settingsHolder.settings = {
      ...DEFAULT_GENERAL_SETTINGS,
      require_identity_document: true,
      require_tax_document: false,
    };
    renderReserve();

    await reachDocuments();

    expect(screen.getByText("Required")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    expect(projectsApi.createContract).not.toHaveBeenCalled();
    expect(
      screen.getByText(t("reservations.sellerWizard.documentsRequired.identity"))
    ).toBeInTheDocument();
  });
});

describe("Reserve page reservation receipt upload", () => {
  it("uploads the receipt after the contract is created", async () => {
    projectsApi.createContract.mockResolvedValue({
      contract: { id: 5, reservation_payment: { id: 42 } },
    });
    renderReserve();

    await reachDocuments();
    attachReceipt();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() => expect(paymentsApi.uploadReceipt).toHaveBeenCalledTimes(1));
    const [paymentId, formData] = paymentsApi.uploadReceipt.mock.calls[0];
    expect(paymentId).toBe(42);
    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get("receipt").name).toBe("receipt.png");
    expect(toastMock.showToast).toHaveBeenCalledWith(
      t("reservations.contractCreatedSuccess"),
      "success"
    );
    expect(navigateMock).toHaveBeenCalledWith("/projects/14/lots");
  });

  it("reads the reservation payment id from the top-level payload", async () => {
    projectsApi.createContract.mockResolvedValue({
      reservation_payment: { id: 77 },
    });
    renderReserve();

    await reachDocuments();
    attachReceipt();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() => expect(paymentsApi.uploadReceipt).toHaveBeenCalledTimes(1));
    expect(paymentsApi.uploadReceipt.mock.calls[0][0]).toBe(77);
  });

  it("keeps the reservation and warns when the receipt upload fails", async () => {
    projectsApi.createContract.mockResolvedValue({
      contract: { id: 5, reservation_payment: { id: 42 } },
    });
    paymentsApi.uploadReceipt.mockRejectedValue({ message: "boom" });
    renderReserve();

    await reachDocuments();
    attachReceipt();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() =>
      expect(toastMock.showToast).toHaveBeenCalledWith(
        t("reservations.receiptUploadWarning"),
        "warning"
      )
    );
    expect(toastMock.showToast).not.toHaveBeenCalledWith(
      t("reservations.contractCreatedSuccess"),
      "success"
    );
    expect(navigateMock).toHaveBeenCalledWith("/projects/14/lots");
    expect(projectsApi.createContract).toHaveBeenCalledTimes(1);
  });

  it("skips the upload silently when no payment id is exposed", async () => {
    projectsApi.createContract.mockResolvedValue({ contract: { id: 5 } });
    renderReserve();

    await reachDocuments();
    attachReceipt();
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));

    await waitFor(() =>
      expect(toastMock.showToast).toHaveBeenCalledWith(
        t("reservations.contractCreatedSuccess"),
        "success"
      )
    );
    expect(paymentsApi.uploadReceipt).not.toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith("/projects/14/lots");
  });

  it("skips the upload when no receipt was attached", async () => {
    projectsApi.createContract.mockResolvedValue({
      contract: { id: 5, reservation_payment: { id: 42 } },
    });
    renderReserve();

    await completeAndSubmit();

    await waitFor(() =>
      expect(toastMock.showToast).toHaveBeenCalledWith(
        t("reservations.contractCreatedSuccess"),
        "success"
      )
    );
    expect(paymentsApi.uploadReceipt).not.toHaveBeenCalled();
  });
});

describe("Reserve page financing payload", () => {
  const reachFinancingStep = async () => {
    await screen.findByText("Omoa · 12 sales");
    fillClient();
    fireEvent.click(
      screen.getByRole("button", { name: "Continue to financing" })
    );
    await screen.findByRole("heading", { name: "Financing plan" });
  };

  const reachDocumentsStep = async () => {
    fireEvent.click(
      screen.getByRole("button", { name: "Continue to documents" })
    );
    await screen.findByRole("heading", { name: "Documents" });
    fireEvent.click(screen.getByRole("button", { name: "Create reservation" }));
  };

  it("sends the bank down payment without a payment date", async () => {
    projectsApi.createContract.mockResolvedValue({ contract: { id: 1 } });
    renderReserve();

    await reachFinancingStep();
    fireEvent.click(screen.getByRole("radio", { name: "Bank" }));
    await reachDocumentsStep();

    await waitFor(() =>
      expect(projectsApi.createContract).toHaveBeenCalledTimes(1)
    );
    const [, , formData] = projectsApi.createContract.mock.calls[0];
    expect(formData.get("contract[financing_type]")).toBe("bank");
    expect(formData.get("contract[down_payment]")).toBe("150000");
    expect(formData.get("contract[reserve_amount]")).toBe("75000");
    expect(formData.has("contract[max_payment_date]")).toBe(false);
  });

  it("sends the declared prima and the derived date from the configured cash window", async () => {
    settingsHolder.settings = {
      ...DEFAULT_GENERAL_SETTINGS,
      require_identity_document: false,
      require_tax_document: false,
      cash_payment_due_months: 9,
    };
    projectsApi.createContract.mockResolvedValue({ contract: { id: 1 } });
    renderReserve();

    await reachFinancingStep();
    fireEvent.click(screen.getByRole("radio", { name: "Cash" }));
    await reachDocumentsStep();

    await waitFor(() =>
      expect(projectsApi.createContract).toHaveBeenCalledTimes(1)
    );
    const [, , formData] = projectsApi.createContract.mock.calls[0];
    expect(formData.get("contract[financing_type]")).toBe("cash");
    expect(formData.get("contract[down_payment]")).toBe("150000");
    expect(formData.get("contract[reserve_amount]")).toBe("75000");
    // The date is derived from the setting, never typed or chosen by the seller.
    expect(formData.get("contract[max_payment_date]")).toBe(cashDate(9));
  });
});

describe("Reserve page client identity and payment accounts", () => {
  it("sends the identity and RTN as digits only", async () => {
    projectsApi.createContract.mockResolvedValue({ contract: { id: 1 } });
    renderReserve();

    await completeAndSubmit();

    await waitFor(() =>
      expect(projectsApi.createContract).toHaveBeenCalledTimes(1)
    );
    const [, , formData] = projectsApi.createContract.mock.calls[0];
    expect(formData.get("user[identity]")).toBe("0801199000001");
    expect(formData.get("user[rtn]")).toBe("08011990009990");
  });

  it("lists the project payment accounts with the default first and copies their details", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    renderReserve();

    await reachDocuments();

    expect(
      screen.getByText(t("reservations.sellerWizard.paymentAccountsTitle"))
    ).toBeInTheDocument();
    const list = screen
      .getByText(t("reservations.sellerWizard.paymentAccountsTitle"))
      .closest("section");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText("BAC Credomatic")).toBeInTheDocument();
    expect(within(items[1]).getByText("Banco Atlántida")).toBeInTheDocument();

    fireEvent.click(
      within(items[0]).getByRole("button", { name: "Copy details" })
    );
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copied = writeText.mock.calls[0][0];
    expect(copied).toContain("000-102-9988");
    expect(toastMock.showToast).toHaveBeenCalledWith(
      "Copied to clipboard",
      "success"
    );
  });
});
