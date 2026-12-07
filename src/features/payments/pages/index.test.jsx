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

describe("Payments overdue age filter", () => {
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

  it("requests the selected bucket and selects the overdue tab", async () => {
    renderPage();
    await waitFor(() => expect(paymentsApi.list).toHaveBeenCalled());

    fireEvent.click(
      screen.getByRole("radio", { name: "payments.overdueAge30" })
    );

    await waitFor(() =>
      expect(paymentsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          overdue_bucket: "30",
          status: "overdue",
          page: 1,
        })
      )
    );
    expect(
      screen.getByRole("radio", { name: "payments.overdueAge30" })
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("tab", { name: /payments\.tabs\.overdue/ })
    ).toHaveAttribute("aria-selected", "true");
  });

  it("restores the bucket from the URL", async () => {
    render(
      <MemoryRouter initialEntries={["/payments?status=overdue&mora=90"]}>
        <AuthContext.Provider value={{ user: { role: "admin" } }}>
          <PaymentsPage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    expect(
      screen.getByRole("radio", { name: "payments.overdueAge90Plus" })
    ).toHaveAttribute("aria-checked", "true");
    await waitFor(() =>
      expect(paymentsApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ overdue_bucket: "90", status: "overdue" })
      )
    );
  });

  it("clears the bucket when switching status tabs", async () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("radio", { name: "payments.overdueAge60" })
    );
    await waitFor(() =>
      expect(paymentsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ overdue_bucket: "60" })
      )
    );

    fireEvent.click(
      screen.getByRole("tab", { name: /payments\.tabs\.approved/ })
    );

    await waitFor(() => {
      const lastParams = paymentsApi.list.mock.calls.at(-1)[0];
      expect(lastParams).toEqual(expect.objectContaining({ status: "paid" }));
      expect(lastParams).not.toHaveProperty("overdue_bucket");
    });
    expect(
      screen.getByRole("radio", { name: "payments.overdueAgeAll" })
    ).toHaveAttribute("aria-checked", "true");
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
