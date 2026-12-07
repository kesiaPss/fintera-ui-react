import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import AuthContext from "@/contexts/AuthContext";
import PaymentsPage from "./index";
import { paymentsApi } from "../api";

expect.extend(matchers);

vi.mock("../api", () => {
  const getStats = vi.fn();
  return {
    paymentsApi: {
      list: vi.fn(),
      getStats,
      getStatsCached: (...args) => getStats(...args),
      approve: vi.fn(),
      reject: vi.fn(),
      downloadReceipt: vi.fn(),
      uploadReceipt: vi.fn(),
    },
  };
});

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key) => key, locale: "en" }),
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

vi.mock("@/hooks/useDebounce", () => ({
  default: (value) => value,
}));

vi.mock("framer-motion", () => {
  const Motion = ({ children }) => <div>{children}</div>;
  return {
    motion: new Proxy({}, { get: () => Motion }),
    AnimatePresence: ({ children }) => <>{children}</>,
  };
});

const pendingPayment = {
  id: 11,
  amount: 5000,
  status: "pending",
  payment_type: "installment",
  due_date: "2026-11-01T00:00:00Z",
  description: "Installment 1",
  applicant_name: "Ana Test",
  contract_status: "approved",
};

function renderPage(user = { role: "admin" }) {
  return render(
    <MemoryRouter initialEntries={["/payments"]}>
      <AuthContext.Provider value={{ user }}>
        <PaymentsPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe("Payments page payment ID", () => {
  beforeEach(() => {
    paymentsApi.list.mockReset();
    paymentsApi.getStats.mockReset();
    paymentsApi.approve.mockReset();

    paymentsApi.getStats.mockResolvedValue({
      pending_this_month: 0,
      collected_this_month: 0,
      total_overdue: 0,
      total_count: 1,
      pending_count: 0,
      overdue_count: 1,
      paid_count: 0,
    });
    paymentsApi.list.mockResolvedValue({
      payments: [pendingPayment],
      pagination: { page: 1, per_page: 20, total: 1, total_pages: 1 },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the payment ID column", async () => {
    renderPage();

    await waitFor(() =>
      expect(screen.getAllByText("#11").length).toBeGreaterThan(0)
    );
    expect(
      screen.getByRole("columnheader", { name: /payments.paymentIdShort/ })
    ).toBeInTheDocument();
  });

  it("searches payment numbers shorter than three characters", async () => {
    renderPage();

    fireEvent.change(screen.getByLabelText("common.search"), {
      target: { value: "#11" },
    });

    await waitFor(() =>
      expect(paymentsApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ search_term: "#11" })
      )
    );
  });
});

describe("Payments page declared collection approval", () => {
  const declaredPayment = {
    ...pendingPayment,
    status: "submitted",
    amount: 195000,
    interest_amount: 5000,
    declared_amount: 95000,
  };

  beforeEach(() => {
    paymentsApi.list.mockReset();
    paymentsApi.getStats.mockReset();
    paymentsApi.approve.mockReset();

    paymentsApi.getStats.mockResolvedValue({
      pending_this_month: 0,
      collected_this_month: 0,
      total_overdue: 0,
      total_count: 1,
      pending_count: 0,
      overdue_count: 0,
      paid_count: 0,
    });
    paymentsApi.list.mockResolvedValue({
      payments: [declaredPayment],
      pagination: { page: 1, per_page: 20, total: 1, total_pages: 1 },
    });
    paymentsApi.approve.mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
  });

  it("preloads and approves the amount declared by the seller", async () => {
    renderPage();

    await waitFor(() => expect(screen.getAllByText("#11").length).toBeGreaterThan(0));

    fireEvent.click(screen.getAllByRole("button", { name: "payments.approve" })[0]);

    const [amountInput, interestInput] = screen.getAllByRole("spinbutton");
    expect(amountInput).toHaveValue(95000);
    expect(interestInput).toHaveValue(0);

    fireEvent.click(screen.getByRole("button", { name: "payments.approvePayment" }));

    await waitFor(() =>
      expect(paymentsApi.approve).toHaveBeenCalledWith(11, { paid_amount: 95000 })
    );
  });
});

describe("Payments page apply shortcut", () => {
  beforeEach(() => {
    paymentsApi.list.mockReset();
    paymentsApi.getStats.mockReset();
    paymentsApi.approve.mockReset();

    paymentsApi.getStats.mockResolvedValue({
      pending_this_month: 0,
      collected_this_month: 0,
      total_overdue: 0,
      total_count: 1,
      pending_count: 0,
      overdue_count: 1,
      paid_count: 0,
    });
    paymentsApi.list.mockResolvedValue({
      payments: [pendingPayment],
      pagination: { page: 1, per_page: 20, total: 1, total_pages: 1 },
    });
    paymentsApi.approve.mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
  });

  it("warns and applies a pending payment from the review modal", async () => {
    renderPage();

    await waitFor(() => expect(screen.getAllByText("#11").length).toBeGreaterThan(0));

    fireEvent.click(screen.getAllByRole("button", { name: "payments.viewPayment" })[0]);

    expect(screen.getByText("payments.willMarkAsPaid")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "payments.applyPayment" }));

    expect(screen.getByText("payments.applyWillMarkPaid")).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: "payments.applyPayment" }).at(-1)
    );

    await waitFor(() =>
      expect(paymentsApi.approve).toHaveBeenCalledWith(11, { paid_amount: 5000 })
    );
  });
});
