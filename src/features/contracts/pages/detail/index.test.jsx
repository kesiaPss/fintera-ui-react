// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import AuthContext from "@/contexts/AuthContext";
import ContractDetail from "./index";
import { contractsApi } from "../../api";
import { projectsApi } from "@/features/projects/api";
import { confirmDialog } from "@/shared/ui/ConfirmProvider";
import en from "@/locales/en.json";
import es from "@/locales/es.json";

expect.extend(matchers);

const baseContract = {
  id: 16,
  guid: "contract-guid",
  project_id: 1,
  lot_id: 2,
  status: "approved",
  amount: 400000,
  total_paid: 15000,
  balance: -385000,
  payment_term: 84,
  interest_rate: 0,
  financing_type: "direct",
  applicant_name: "Milton Perez",
  applicant_identity: "0506********999",
  applicant_phone: "3184-9999",
  lot_name: "Lote 011",
  project_name: "Residencial Costamar",
  lot_area: 300,
  lot_width: 10,
  lot_length: 30,
  lot_measurement_unit: "m2",
  lot_price: 380000,
  lot_status: "financed",
  lot_address: "Calle Principal, Sector Norte",
  payment_schedule: [
    {
      id: 1,
      status: "pending",
      description: "Cuota 1 de 84",
      due_date: "2026-12-10",
      amount: 3710,
      installment_number: 1,
    },
  ],
  ledger_entries: [],
};

const lotDetails = {
  id: 2,
  project_name: "Residencial Costamar",
  name: "Lote 011",
  status: "financed",
  width: 10,
  length: 30,
  measurement_unit: "m2",
  area: 300,
  price: 380000,
};

const contract = { ...baseContract };

vi.mock("@/contexts/generalSettings", () => ({
  useGeneralSettings: () => ({
    settings: {
      bank_payment_due_months: 8,
      cash_payment_due_months: 6,
    },
  }),
}));

vi.mock("@/contexts/LocaleContext", async () => {
  const { default: en } = await import("@/locales/en.json");
  return {
    useLocale: () => ({
      t: (key) =>
        key === "contracts.cancelDescription"
          ? en.contracts.cancelDescription
          : key,
    }),
  };
});

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("@/shared/ui/ConfirmProvider", () => ({
  confirmDialog: vi.fn(() => Promise.resolve(false)),
}));

vi.mock("../../api", () => ({
  contractsApi: {
    getByGuid: vi.fn(),
    getDetails: vi.fn(),
    downloadPdf: vi.fn(),
    sendReminder: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    cancel: vi.fn(),
    update: vi.fn(),
    repairSchedule: vi.fn(),
  },
}));

vi.mock("@/features/projects/api", () => ({
  projectsApi: {
    getLot: vi.fn(),
    listLotPhotos: vi.fn(async () => ({ photos: [] })),
  },
}));

vi.mock("../../components/ContractDetails/tabs/DocumentsTab", () => ({
  default: () => <div>documents-tab</div>,
}));

function renderDetail({ role = "admin", value = contract } = {}) {
  contractsApi.getByGuid.mockResolvedValue({ contract: value });
  contractsApi.getDetails.mockResolvedValue({ contract: value });
  return render(
    <AuthContext.Provider value={{ user: { role } }}>
      <MemoryRouter initialEntries={["/contracts/contract-guid"]}>
        <Routes>
          <Route path="/contracts/:guid" element={<ContractDetail />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  contractsApi.getByGuid.mockResolvedValue({ contract });
  contractsApi.getDetails.mockResolvedValue({ contract });
  contractsApi.downloadPdf.mockResolvedValue(new Blob(["pdf"]));
  contractsApi.sendReminder.mockResolvedValue({});
  contractsApi.approve.mockResolvedValue({});
  contractsApi.reject.mockResolvedValue({});
  contractsApi.cancel.mockResolvedValue({});
  contractsApi.update.mockResolvedValue({});
  contractsApi.repairSchedule.mockResolvedValue({});
  confirmDialog.mockResolvedValue(false);
  projectsApi.getLot.mockResolvedValue({ lot: lotDetails });
  window.URL.createObjectURL = vi.fn(() => "blob:contract");
  window.URL.revokeObjectURL = vi.fn();
  HTMLAnchorElement.prototype.click = vi.fn();
});

afterEach(() => {
  cleanup();
});

describe("ContractDetail actions", () => {
  it("downloads the contract PDF from the actions menu", async () => {
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("button", { name: "common.actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "contracts.downloadPdf" }));

    await waitFor(() => {
      expect(contractsApi.downloadPdf).toHaveBeenCalledWith(16);
    });
  });

  it("sends a reminder from the actions menu", async () => {
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("button", { name: "common.actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "contracts.sendReminder" }));

    await waitFor(() => {
      expect(contractsApi.sendReminder).toHaveBeenCalledWith("contract-guid");
    });
  });

  it("keeps a single primary CTA that opens the next pending installment", async () => {
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    const primaryActions = screen.getAllByRole("button", {
      name: "contracts.registerPayment",
    });
    expect(primaryActions).toHaveLength(1);

    fireEvent.click(primaryActions[0]);

    expect(
      await screen.findByRole("heading", { name: "contracts.applyPayment" })
    ).toBeInTheDocument();
  });

  it("keeps the global CTA on the schedule and exposes row and panel actions", async () => {
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("tab", { name: "contracts.scheduleTab" }));

    expect(
      await screen.findByRole("button", { name: "paymentSchedule.applyPayment" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "contracts.capitalPayment" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "contracts.registerPayment" })
    ).toBeInTheDocument();
  });

  it("shows receipt reference, origin account and the view action in the schedule tab", async () => {
    const paidContract = {
      ...contract,
      payment_schedule: [
        {
          ...contract.payment_schedule[0],
          status: "paid",
          has_receipt: true,
          receipt_url: "/receipts/payment-1.jpg",
          is_pdf: false,
          authorization_number: "AUTH-778899",
          payer_account_name: "BAC Credomatic ****1234",
          paid_at: "2026-11-05",
        },
      ],
    };
    renderDetail({ value: paidContract });
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("tab", { name: "contracts.scheduleTab" }));

    const viewButtons = await screen.findAllByRole("button", {
      name: "paymentSchedule.viewReceipt",
    });
    expect(viewButtons.length).toBeGreaterThan(0);

    fireEvent.click(viewButtons[0]);

    expect(await screen.findByText("AUTH-778899")).toBeInTheDocument();
    expect(screen.getByText("BAC Credomatic ****1234")).toBeInTheDocument();
  });

  it("keeps the schedule read-only for sellers while allowing receipt review", async () => {
    const pendingWithReceipt = {
      ...contract,
      payment_schedule: [
        {
          ...contract.payment_schedule[0],
          has_receipt: true,
          receipt_url: "/receipts/payment-1.jpg",
        },
      ],
    };
    renderDetail({ role: "seller", value: pendingWithReceipt });
    await screen.findByText("contracts.contractNumber");

    expect(
      screen.queryByRole("button", { name: "contracts.registerPayment" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "contracts.scheduleTab" }));

    expect(
      await screen.findByRole("button", { name: "paymentSchedule.viewReceipt" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "paymentSchedule.applyPayment" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "contracts.capitalPayment" })
    ).not.toBeInTheDocument();
  });

  it("renders the lot card with project, area, dimensions, price and status", async () => {
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    expect(screen.getByText("contracts.lotCard")).toBeInTheDocument();
    expect(screen.getByText("Lote 011")).toBeInTheDocument();
    expect(screen.getByText("Residencial Costamar")).toBeInTheDocument();
    expect(screen.getByText("300 m²")).toBeInTheDocument();
    expect(screen.getByText("10 × 30 m")).toBeInTheDocument();
    expect(screen.getByText("L 380,000")).toBeInTheDocument();
    expect(screen.getByText("financed")).toBeInTheDocument();
    expect(screen.getByText("Calle Principal, Sector Norte")).toBeInTheDocument();
  });

  it("approves a pending contract from the detail header and refreshes it", async () => {
    const pendingContract = {
      ...contract,
      status: "pending",
      payment_schedule: [],
    };
    renderDetail({ value: pendingContract });
    await screen.findByText("contracts.contractNumber");

    const approve = screen.getByRole("button", { name: "contracts.approve" });
    fireEvent.click(approve);

    await waitFor(() => {
      expect(contractsApi.approve).toHaveBeenCalledWith(1, 2, 16);
    });
    expect(contractsApi.getByGuid).toHaveBeenCalledTimes(2);
  });

  it("opens the rejection dialog for a pending contract", async () => {
    const pendingContract = { ...contract, status: "pending" };
    renderDetail({ value: pendingContract });
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("button", { name: "common.actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "contracts.reject" }));

    expect(
      await screen.findByRole("dialog", { name: "contracts.rejectContract" })
    ).toBeInTheDocument();
  });

  it("opens the lot detail sheet from the contract without leaving the page", async () => {
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("button", { name: "contracts.viewLotShort" }));

    await waitFor(() => {
      expect(projectsApi.getLot).toHaveBeenCalledWith(1, 2);
    });
    expect(
      await screen.findByRole("heading", { name: "projects.lotDetails" })
    ).toBeInTheDocument();
  });

  it.each(["approved", "signed"])(
    "offers the cancel action for a %s contract",
    async (status) => {
      renderDetail({ value: { ...contract, status } });
      await screen.findByText("contracts.contractNumber");

      fireEvent.click(screen.getByRole("button", { name: "common.actions" }));

      expect(
        screen.getByRole("menuitem", { name: "contracts.cancelContract" })
      ).toBeInTheDocument();
    }
  );

  it("explains the cancel consequences in the confirmation", async () => {
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("button", { name: "common.actions" }));
    fireEvent.click(
      screen.getByRole("menuitem", { name: "contracts.cancelContract" })
    );

    await waitFor(() => {
      expect(confirmDialog).toHaveBeenCalledTimes(1);
    });
    const options = confirmDialog.mock.calls[0][0];
    expect(options.title).toBe("contracts.cancelTitle");
    expect(options.description).toBe(en.contracts.cancelDescription);
    expect(options.description).toMatch(/future installments/i);
    expect(options.description).toMatch(/refunded in the ledger/i);
    expect(options.description).toMatch(/lot will be released/i);
    expect(options.description).toMatch(/commission credit/i);
  });

  it("keeps the same cancel consequences in the Spanish copy", () => {
    expect(es.contracts.cancelDescription).toMatch(/cuotas futuras/i);
    expect(es.contracts.cancelDescription).toMatch(/libro mayor/i);
    expect(es.contracts.cancelDescription).toMatch(/lote quedará liberado/i);
    expect(es.contracts.cancelDescription).toMatch(/crédito de comisión/i);
  });

  it("cancels an approved contract after confirmation and refreshes it", async () => {
    confirmDialog.mockResolvedValue(true);
    renderDetail();
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("button", { name: "common.actions" }));
    fireEvent.click(
      screen.getByRole("menuitem", { name: "contracts.cancelContract" })
    );

    await waitFor(() => {
      expect(contractsApi.cancel).toHaveBeenCalledWith(
        1,
        2,
        16,
        "contracts.cancelNote"
      );
    });
    expect(contractsApi.getByGuid).toHaveBeenCalledTimes(2);
  });

  it.each(["cancelled", "closed"])(
    "does not offer reopen on a %s contract",
    async (status) => {
      renderDetail({ value: { ...contract, status } });
      await screen.findByText("contracts.contractNumber");

      fireEvent.click(screen.getByRole("button", { name: "common.actions" }));

      expect(
        screen.queryByRole("menuitem", { name: /reopen|reabrir/i })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("menuitem", {
          name: "paymentSchedule.reopenContract",
        })
      ).not.toBeInTheDocument();
    }
  );
});

describe("ContractDetail bank and cash specifics", () => {
  const bankContract = {
    ...baseContract,
    financing_type: "bank",
    down_payment: 90000,
    reserve_amount: 45000,
    max_payment_date: "2027-02-01",
  };

  it("treats bank as a prima-bearing modality in the terms card", async () => {
    renderDetail({ value: bankContract });
    await screen.findByText("contracts.contractNumber");

    expect(screen.getByText("contracts.downPayment")).toBeInTheDocument();
    const primaBalances = screen.getAllByText("L 45,000");
    expect(primaBalances.length).toBeGreaterThan(0);
    expect(screen.getByText("contracts.primaBalance")).toBeInTheDocument();
    expect(screen.getByText("L 310,000")).toBeInTheDocument();
    expect(screen.getByText("contracts.financed")).toBeInTheDocument();
    expect(screen.getByText("L 90,000")).toBeInTheDocument();
  });

  it("shows the customer's bank and credit status in the terms card", async () => {
    renderDetail({
      value: {
        ...bankContract,
        bank_name: "Banco Atlántida",
        bank_credit_status: "pre_qualified",
      },
    });
    await screen.findByText("contracts.contractNumber");

    expect(screen.getByText("contracts.bankName")).toBeInTheDocument();
    expect(screen.getByText("Banco Atlántida")).toBeInTheDocument();
    expect(screen.getByText("contracts.bankCreditStatus")).toBeInTheDocument();
    expect(
      screen.getByText("contracts.bankCreditStatuses.pre_qualified")
    ).toBeInTheDocument();
  });

  it("shows the derived balance months instead of the stored term", async () => {
    renderDetail({
      value: {
        ...bankContract,
        // The wizard stored the direct-financing term; the screens must show
        // the months the balance really waits (8, from the dates below).
        payment_term: 12,
        created_at: "2026-03-15T16:40:00Z",
        max_payment_date: "2026-11-15",
      },
    });
    await screen.findByText("contracts.contractNumber");

    expect(screen.getAllByText(/8 contracts\.months/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/12 contracts\.months/)).not.toBeInTheDocument();
    // The Terms card shows the same derived months.
    expect(screen.getAllByText("8").length).toBeGreaterThan(0);
  });

  it("falls back to the configured window for a bank contract without a date", async () => {
    renderDetail({
      value: { ...bankContract, max_payment_date: undefined, payment_term: 12 },
    });
    await screen.findByText("contracts.contractNumber");

    expect(screen.getAllByText(/8 contracts\.months/).length).toBeGreaterThan(0);
  });

  it("shows the bank rows with dashes when the customer left them unknown", async () => {
    renderDetail({ value: bankContract });
    await screen.findByText("contracts.contractNumber");

    expect(screen.getByText("contracts.bankName")).toBeInTheDocument();
    expect(screen.getByText("contracts.bankCreditStatus")).toBeInTheDocument();
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(2);
  });

  it("hides the bank rows outside bank financing", async () => {
    renderDetail({ value: baseContract });
    await screen.findByText("contracts.contractNumber");

    expect(screen.queryByText("contracts.bankName")).not.toBeInTheDocument();
    expect(
      screen.queryByText("contracts.bankCreditStatus")
    ).not.toBeInTheDocument();
  });

  it("keeps zero-prima legacy bank contracts without a prima row", async () => {
    renderDetail({ value: { ...bankContract, down_payment: 0 } });
    await screen.findByText("contracts.contractNumber");

    expect(screen.queryByText("contracts.primaBalance")).not.toBeInTheDocument();
    expect(screen.queryByText("contracts.financed")).not.toBeInTheDocument();
  });

  it("shows the recorded payment date for bank and cash contracts", async () => {
    renderDetail({ value: bankContract });
    await screen.findByText("contracts.contractNumber");

    expect(screen.getByText("contracts.maxPaymentDate")).toBeInTheDocument();
    const dateRow = screen
      .getByText("contracts.maxPaymentDate")
      .closest("div");
    expect(dateRow.textContent).toMatch(/2027/);
  });

  it("offers the repair action for an approved contract with only the reservation payment", async () => {
    renderDetail({
      value: {
        ...bankContract,
        payment_schedule: [
          {
            id: 1,
            status: "pending",
            description: "Pago de Reserva",
            payment_type: "reservation",
            due_date: "2026-12-10",
            amount: 45000,
          },
        ],
      },
    });
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("tab", { name: "contracts.scheduleTab" }));

    const repair = await screen.findByRole("button", {
      name: "contracts.repairSchedule",
    });
    fireEvent.click(repair);

    await waitFor(() => {
      expect(contractsApi.repairSchedule).toHaveBeenCalledWith(1, 2, 16);
    });
    expect(contractsApi.getByGuid).toHaveBeenCalledTimes(2);
  });

  it("hides the repair action when the schedule has payments beyond the reservation", async () => {
    renderDetail({ value: bankContract });
    await screen.findByText("contracts.contractNumber");

    fireEvent.click(screen.getByRole("tab", { name: "contracts.scheduleTab" }));
    await screen.findByRole("button", { name: "paymentSchedule.applyPayment" });

    expect(
      screen.queryByRole("button", { name: "contracts.repairSchedule" })
    ).not.toBeInTheDocument();
  });
});
