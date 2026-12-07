import { render, screen, cleanup, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, afterEach } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import PaymentItem, {
  ApproveModal,
  PaymentDetailModal,
} from "./PaymentItem";
import { paymentsApi } from "../api";

expect.extend(matchers);

const translations = {
  "payments.approve": "Aprobar",
  "payments.approvePayment": "Aprobar Pago",
  "payments.reject": "Rechazar",
  "payments.viewPayment": "Revisar",
  "payments.contract": "Contrato",
  "payments.paymentNumber": "Pago #{id}",
  "payments.applyPayment": "Aplicar Pago",
  "payments.applyWillMarkPaid": "Esto marcará el pago como pagado.",
  "payments.willMarkAsPaid": "Se marcará como pagado",
  "payments.referenceNumber": "Número de referencia",
  "payments.payerAccount": "Cuenta de origen",
  "payments.amount": "Monto",
  "payments.lateInterest": "Interés Moratorio",
  "payments.amountToApprove": "Monto a aprobar",
  "payments.declaredAmount": "Monto declarado",
  "payments.declaredAmountBySeller": "Monto declarado por el vendedor",
  "payments.declaredAmountHint": "Es el total que el vendedor indica haber recibido.",
  "payments.expectedTotal": "Total esperado",
  "payments.totalToCredit": "Total a acreditar",
  "payments.amountDue": "Monto de la cuota",
  "payments.paymentDate": "Fecha de Pago",
  "payments.paymentMethod": "Método de pago",
  "payments.methodTransfer": "Transferencia",
  "payments.collectionNote": "Nota del cobro",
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

describe("PaymentItem payment number", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the payment ID on the mobile card", () => {
    renderItem(basePayment);

    expect(screen.getByText("#11")).toBeInTheDocument();
  });
});

describe("PaymentDetailModal apply shortcut", () => {
  afterEach(() => {
    cleanup();
  });

  const pendingPayment = {
    ...basePayment,
    status: "pending",
    payment_type: "installment",
    contract_status: "approved",
  };

  it("shows the warning and applies a pending payment for admins", () => {
    const onApply = vi.fn();

    render(
      <MemoryRouter>
        <PaymentDetailModal
          payment={pendingPayment}
          userRole="admin"
          onClose={vi.fn()}
          onApply={onApply}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(translations["payments.willMarkAsPaid"])).toBeInTheDocument();
    const applyButton = screen.getByRole("button", {
      name: translations["payments.applyPayment"],
    });
    expect(applyButton).toBeEnabled();

    fireEvent.click(applyButton);
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it("keeps submitted payments on the approval flow", () => {
    render(
      <MemoryRouter>
        <PaymentDetailModal
          payment={{ ...basePayment, contract: { status: "approved" } }}
          userRole="admin"
          onClose={vi.fn()}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(
      screen.queryByText(translations["payments.willMarkAsPaid"])
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: translations["payments.applyPayment"],
      })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: translations["payments.approvePayment"] })
    ).toBeEnabled();
  });

  it("does not expose the shortcut for non-admin users", () => {
    render(
      <MemoryRouter>
        <PaymentDetailModal
          payment={pendingPayment}
          userRole="seller"
          onClose={vi.fn()}
          onApply={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(
      screen.queryByText(translations["payments.willMarkAsPaid"])
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: translations["payments.applyPayment"],
      })
    ).not.toBeInTheDocument();
  });

  it("disables applying a reservation whose contract is not approved", () => {
    render(
      <MemoryRouter>
        <PaymentDetailModal
          payment={{ ...pendingPayment, payment_type: "reservation", contract_status: "pending" }}
          userRole="admin"
          onClose={vi.fn()}
          onApply={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("button", { name: translations["payments.applyPayment"] })
    ).toBeDisabled();
  });
});

describe("ApproveModal apply mode", () => {
  afterEach(() => {
    cleanup();
  });

  it("uses apply copy and warns that the payment becomes paid", () => {
    render(
      <ApproveModal
        paymentInfo={{ id: 11, description: "Cuota", status: "pending" }}
        onClose={vi.fn()}
        handleApprove={vi.fn()}
        approveLoading={false}
        approvalResult={null}
        editAmount={5000}
        setEditAmount={vi.fn()}
        editInterest={0}
        setEditInterest={vi.fn()}
        t={(key) => translations[key] ?? key}
        hasReceipt={false}
        handleDownloadReceipt={vi.fn()}
        mode="apply"
      />
    );

    expect(screen.getByText(translations["payments.applyWillMarkPaid"])).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: translations["payments.applyPayment"] })
    ).toBeInTheDocument();
  });
});

describe("PaymentItem declared collection amount", () => {
  afterEach(() => {
    cleanup();
    paymentsApi.approve.mockReset();
  });

  const declaredPayment = {
    ...basePayment,
    payment_type: "installment",
    contract_status: "approved",
    contract: { status: "approved", currency: "HNL" },
    amount: 195000,
    interest_amount: 5000,
    declared_amount: 95000,
  };

  it("preloads the seller-declared amount with no extra interest", () => {
    renderItem(declaredPayment);

    expect(screen.getByText("Monto declarado: L 95,000")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));

    const [amountInput, interestInput] = screen.getAllByRole("spinbutton");
    expect(amountInput).toHaveValue(95000);
    expect(interestInput).toHaveValue(0);
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(translations["payments.declaredAmountBySeller"])
    ).toBeInTheDocument();
    expect(within(dialog).getByText("L 200,000")).toBeInTheDocument();
  });

  it("approves the declared amount when the admin does not edit it", async () => {
    paymentsApi.approve.mockResolvedValue({});

    renderItem(declaredPayment);
    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));
    fireEvent.click(
      screen.getByRole("button", { name: translations["payments.approvePayment"] })
    );

    await waitFor(() =>
      expect(paymentsApi.approve).toHaveBeenCalledWith(11, {
        paid_amount: 95000,
      })
    );
  });

  it("lets the admin override the declared amount", async () => {
    paymentsApi.approve.mockResolvedValue({});

    renderItem(declaredPayment);
    fireEvent.click(screen.getByRole("button", { name: /aprobar/i }));

    const [amountInput] = screen.getAllByRole("spinbutton");
    fireEvent.change(amountInput, { target: { value: "90000" } });
    fireEvent.click(
      screen.getByRole("button", { name: translations["payments.approvePayment"] })
    );

    await waitFor(() =>
      expect(paymentsApi.approve).toHaveBeenCalledWith(11, {
        paid_amount: 90000,
      })
    );
  });

  it("shows the declared amount as the credit total in the detail modal", () => {
    render(
      <MemoryRouter>
        <PaymentDetailModal
          payment={declaredPayment}
          userRole="admin"
          onClose={vi.fn()}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(
      screen.getByText(translations["payments.declaredAmountBySeller"])
    ).toBeInTheDocument();
    expect(screen.getAllByText("L 95,000")).toHaveLength(2);
    expect(screen.getByText(translations["payments.totalToCredit"])).toBeInTheDocument();
    expect(screen.queryByText("L 200,000")).not.toBeInTheDocument();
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
