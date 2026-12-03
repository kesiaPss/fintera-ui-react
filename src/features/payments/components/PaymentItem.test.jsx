import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, afterEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import PaymentItem, { PaymentDetailModal } from "./PaymentItem";

expect.extend(matchers);

const translations = {
  "payments.approve": "Aprobar",
  "payments.reject": "Rechazar",
  "payments.viewPayment": "Revisar",
  "payments.contract": "Contrato",
  "payments.referenceNumber": "Número de referencia",
  "payments.payerAccount": "Cuenta de origen",
  "payments.reservationRequiresContract":
    "No se puede aprobar la reserva sin antes aprobar el contrato.",
};

vi.mock("../api", () => ({
  paymentsApi: {
    approve: vi.fn(),
    reject: vi.fn(),
    uploadReceipt: vi.fn(),
    downloadReceipt: vi.fn(() => Promise.resolve(new Blob())),
  },
}));

vi.mock("../../../contexts/LocaleContext", () => ({
  useLocale: () => ({ t: (key) => translations[key] ?? key }),
}));

vi.mock("../../../contexts/ToastContext", () => ({
  useToast: () => ({ showToast: vi.fn() }),
}));

const basePayment = {
  id: 11,
  amount: 5000,
  status: "submitted",
  payment_type: "reservation",
  applicant_name: "Cliente Demo",
  due_date: "2026-11-13T00:00:00Z",
};

function renderItem(payment) {
  return render(
    <PaymentItem
      paymentInfo={payment}
      userRole="admin"
      refreshPayments={vi.fn()}
      isMobileCard
    />
  );
}

describe("PaymentItem reservation approval gate", () => {
  afterEach(() => {
    cleanup();
  });

  it("disables approval and explains why when the contract is pending", () => {
    renderItem({ ...basePayment, contract_status: "pending" });

    expect(screen.getByRole("button", { name: /aprobar/i })).toBeDisabled();
    expect(
      screen.getByText(translations["payments.reservationRequiresContract"])
    ).toBeInTheDocument();
  });

  it("allows approval when the list reports an approved contract", () => {
    // The payments list returns the contract state as `contract_status`.
    renderItem({ ...basePayment, contract_status: "approved" });

    expect(screen.getByRole("button", { name: /aprobar/i })).toBeEnabled();
    expect(
      screen.queryByText(translations["payments.reservationRequiresContract"])
    ).not.toBeInTheDocument();
  });

  it("allows approval when a nested contract is approved", () => {
    renderItem({ ...basePayment, contract: { status: "approved" } });

    expect(screen.getByRole("button", { name: /aprobar/i })).toBeEnabled();
  });

  it("does not gate non-reservation payments", () => {
    renderItem({
      ...basePayment,
      payment_type: "installment",
      contract_status: "pending",
    });

    expect(screen.getByRole("button", { name: /aprobar/i })).toBeEnabled();
  });
});

describe("PaymentItem receipt metadata", () => {
  afterEach(() => {
    cleanup();
  });

  const receiptPayment = {
    ...basePayment,
    contract: { status: "approved", currency: "HNL" },
    authorization_number: "REF-998877",
    payer_account_name: "BAC Credomatic ****1234",
  };

  it("shows the reference number and origin account in the approval modal", () => {
    renderItem(receiptPayment);

    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));

    expect(
      screen.getByText(translations["payments.referenceNumber"])
    ).toBeInTheDocument();
    expect(screen.getByText("REF-998877")).toBeInTheDocument();
    expect(
      screen.getByText(translations["payments.payerAccount"])
    ).toBeInTheDocument();
    expect(screen.getByText("BAC Credomatic ****1234")).toBeInTheDocument();
  });

  it("omits the reference number and origin account when they were not provided", () => {
    renderItem({ ...basePayment, contract: { status: "approved" } });

    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));

    expect(
      screen.queryByText(translations["payments.referenceNumber"])
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(translations["payments.payerAccount"])
    ).not.toBeInTheDocument();
  });

  it("shows the reference number and origin account in the detail modal", () => {
    render(<PaymentDetailModal payment={receiptPayment} onClose={vi.fn()} />);

    expect(
      screen.getByText(translations["payments.referenceNumber"])
    ).toBeInTheDocument();
    expect(screen.getByText("REF-998877")).toBeInTheDocument();
    expect(
      screen.getByText(translations["payments.payerAccount"])
    ).toBeInTheDocument();
    expect(screen.getByText("BAC Credomatic ****1234")).toBeInTheDocument();
  });

  it("omits the receipt metadata in the detail modal when not provided", () => {
    render(<PaymentDetailModal payment={basePayment} onClose={vi.fn()} />);

    expect(
      screen.queryByText(translations["payments.referenceNumber"])
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(translations["payments.payerAccount"])
    ).not.toBeInTheDocument();
  });
});

describe("PaymentItem contract reference", () => {
  afterEach(() => {
    cleanup();
  });

  const linkedPayment = {
    ...basePayment,
    contract: { status: "approved", guid: "contract-guid-1234" },
  };

  it("links the contract reference to the contract schedule tab", () => {
    render(
      <MemoryRouter>
        <PaymentDetailModal payment={linkedPayment} onClose={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText(translations["payments.contract"])).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "contract-gui" })).toHaveAttribute(
      "href",
      "/contracts/contract-guid-1234?tab=cronograma"
    );
  });

  it("opens the contract from the mobile card without triggering the card action", () => {
    const onClick = vi.fn();
    const onOpenContract = vi.fn();

    render(
      <PaymentItem
        paymentInfo={linkedPayment}
        userRole="admin"
        refreshPayments={vi.fn()}
        isMobileCard
        onClick={onClick}
        onOpenContract={onOpenContract}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "contract" }));

    expect(onOpenContract).toHaveBeenCalledWith("contract-guid-1234");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("exposes a review button that opens the payment detail", () => {
    const onClick = vi.fn();
    const onViewPayment = vi.fn();

    render(
      <PaymentItem
        paymentInfo={basePayment}
        userRole="admin"
        refreshPayments={vi.fn()}
        isMobileCard
        onClick={onClick}
        onViewPayment={onViewPayment}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /revisar/i }));

    expect(onViewPayment).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("PaymentItem receipt blob lifecycle", () => {
  let createSpy;
  let revokeSpy;

  afterEach(() => {
    cleanup();
    createSpy?.mockRestore();
    revokeSpy?.mockRestore();
  });

  function mockObjectUrls() {
    createSpy = vi.fn(() => "blob:receipt-url");
    revokeSpy = vi.fn();
    window.URL.createObjectURL = createSpy;
    window.URL.revokeObjectURL = revokeSpy;
  }

  it("revokes the receipt preview URL when the detail modal unmounts", async () => {
    mockObjectUrls();
    const withReceipt = { ...basePayment, status: "paid", has_receipt: true };

    const { unmount } = render(
      <PaymentDetailModal payment={withReceipt} onClose={vi.fn()} />
    );

    await waitFor(() => expect(createSpy).toHaveBeenCalled());
    expect(revokeSpy).not.toHaveBeenCalled();

    unmount();
    expect(revokeSpy).toHaveBeenCalledWith("blob:receipt-url");
  });

  it("revokes the selected-file preview URL when the approval modal unmounts", async () => {
    mockObjectUrls();

    render(
      <PaymentItem
        paymentInfo={{ ...basePayment, contract: { status: "approved" } }}
        userRole="admin"
        refreshPayments={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));

    const fileInput = document.querySelector('input[type="file"]');
    const file = new File(["x"], "receipt.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => expect(createSpy).toHaveBeenCalled());
    cleanup();
    expect(revokeSpy).toHaveBeenCalledWith("blob:receipt-url");
  });
});
