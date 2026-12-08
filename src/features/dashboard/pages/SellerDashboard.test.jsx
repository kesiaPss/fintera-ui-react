import { render, screen, cleanup, waitFor, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import SellerDashboard from "./SellerDashboard";
import { dashboardApi } from "../api";
import { sellerApi } from "@/features/seller/api";
import { paymentsApi } from "@/features/payments/api";
import { projectsApi } from "@/features/projects/api";

expect.extend(matchers);

const translations = {
  "dashboard.goodMorning": "Buenos días, {name}",
  "dashboard.goodAfternoon": "Buenas tardes, {name}",
  "dashboard.goodEvening": "Buenas noches, {name}",
  "common.loading": "Cargando...",
  "common.notAvailable": "N/A",
  "common.retry": "Reintentar",
  "common.cancel": "Cancelar",
  "common.copiedToClipboard": "Copiado al portapapeles",
  "common.copyError": "No pudimos copiar",
  "common.loadError": "Algo salió mal",
  "sellerDashboard.summaryTitle": "Resumen",
  "sellerDashboard.loadErrorTitle": "No pudimos cargar tu día",
  "sellerDashboard.loadErrorDescription": "Revisa tu conexión e intenta de nuevo.",
  "sellerHome.dayTitle": "Tu día",
  "sellerHome.dayPending": "{count} pendientes",
  "sellerHome.dayView": "Ver cobros →",
  "sellerHome.dayEmptyTitle": "Sin cobros para hoy",
  "sellerHome.dayEmptyDescription": "Cuando tus clientes tengan cuotas por cobrar hoy, aparecerán aquí.",
  "sellerHome.dayFootnote": "Registrar un cobro lo envía a revisión.",
  "sellerHome.statusToday": "Hoy",
  "sellerHome.statusOverdue": "Vencido",
  "sellerHome.statusInReview": "En revisión",
  "sellerHome.overdueAgo": "hace {time} días",
  "sellerHome.overdueOneDay": "hace 1 día",
  "sellerHome.mora": "mora {amount}",
  "sellerHome.inReviewNote": "Registrado · en revisión con administración",
  "sellerHome.register": "Registrar",
  "sellerHome.whatsapp": "WhatsApp",
  "sellerHome.kpiSales": "VENTAS DEL MES",
  "sellerHome.kpiSalesVsPrevious": "{percent}% vs. mes anterior",
  "sellerHome.kpiClientsActiveThisMonth": "{count} activos este mes",
  "sellerHome.kpiCommission": "COMISIÓN DEL MES",
  "sellerHome.kpiClients": "CLIENTES ACTIVOS",
  "sellerHome.kpiCollections": "COBROS DE HOY",
  "sellerHome.kpiCollectionsCaption": "{clients} clientes · {overdue} vencidos",
  "sellerHome.registerCollection": "Registrar cobro",
  "sellerHome.newReservation": "Nueva reserva",
  "sellerHome.commissionTitle": "Comisión",
  "sellerHome.commissionPending": "Por aprobar",
  "sellerHome.commissionPaid": "Pagada este mes",
  "sellerHome.commissionApproving": "Al aprobar {count} cobros",
  "sellerHome.commissionPaidProgress": "{percent}% pagado",
  "sellerHome.commissionPendingProgress": "{percent}% pendiente",
  "sellerHome.commissionAccumulated": "ACUMULADO {year}",
  "sellerHome.commissionHiddenHint": "Oculto por defecto · toca el ojo",
  "sellerHome.commissionShow": "Mostrar comisión acumulada",
  "sellerHome.commissionHide": "Ocultar comisión acumulada",
  "sellerHome.commissionView": "Ver comisiones →",
  "sellerHome.linkTitle": "TU ENLACE",
  "sellerHome.linkMaterials": "Materiales →",
  "sellerHome.linkCopy": "Copiar",
  "sellerHome.linkCopied": "Copiado",
  "sellerHome.linkWhatsApp": "WhatsApp",
  "sellerHome.linkQr": "QR",
  "sellerHome.linkUnavailable": "Tu enlace estará disponible cuando el administrador lo active.",
  "sellerHome.qrTitle": "QR de tu enlace",
  "sellerHome.qrSubtitle": "Escanea y abre tu enlace",
  "sellerHome.qrDownload": "Descargar PNG",
  "sellerHome.qrShare": "Compartir",
  "sellerHome.qrCaption": "Cada escaneo cuenta como visita.",
  "sellerHome.materialsTitle": "Materiales para compartir",
  "sellerHome.materialsDescription": "Plantillas listas.",
  "sellerHome.materialsTemplate": "Plantilla de WhatsApp",
  "sellerHome.materialsTemplateDescription": "Saludo listo.",
  "sellerHome.materialsCopy": "Copiar mensaje",
  "sellerHome.materialsOpen": "Abrir WhatsApp",
  "sellerHome.materialsQr": "QR para compartir",
  "sellerHome.metricsVisits": "VISITAS",
  "sellerHome.metricsUniques": "ÚNICOS",
  "sellerHome.metricsReservations": "RESERVAS",
  "sellerHome.metricsConversion": "CONVERSIÓN",
  "sellerHome.metricsCommission": "COMISIÓN DEL ENLACE",
  "sellerHome.captionUniques": "{percent}% de las visitas",
  "sellerHome.captionConversion": "{reservations} de {uniques} únicos",
  "sellerHome.captionCommissionPending": "{amount} por aprobar",
  "sellerHome.recentTitle": "Reservas recientes",
  "sellerHome.recentView": "Ver todas →",
  "sellerHome.recentEmptyTitle": "Sin reservas aún",
  "sellerHome.recentEmptyDescription": "Las reservas aparecerán aquí.",
  "sellerHome.recentFootnote": "Origen Enlace = reservó desde tu enlace",
  "sellerHome.columnsClient": "CLIENTE",
  "sellerHome.columnsLot": "LOTE",
  "sellerHome.columnsAmount": "MONTO",
  "sellerHome.columnsOrigin": "ORIGEN",
  "sellerHome.columnsStatus": "ESTADO",
  "sellerHome.columnsDate": "FECHA",
  "sellerHome.whatsappReminder": "Hola {name} 👋 La {installment} de {lot} vence hoy. Monto {amount}.\n{accounts}",
  "sellerHome.whatsappReminderOverdue": "Hola {name} 👋 La {installment} de {lot} venció el {due}. Monto {amount}{moraDetail}.\n{accounts}",
  "sellerHome.whatsappMoraDetail": ": {installment} + {mora} de mora",
  "sellerHome.whatsappNoAccounts": "Escríbeme por los datos bancarios.",
  "sellerHome.whatsappShare": "Soy {seller}, asesor de {appName}. Reserva aquí: {url}",
  "sellerHome.whatsappMissingPhone": "Este cliente no tiene teléfono registrado.",
  "seller.registerCollection": "Registrar cobro",
  "seller.installment": "Cuota",
  "seller.expectedAmounts": "Montos esperados",
  "seller.installmentAmount": "Cuota",
  "seller.lateInterest": "Interés por mora ({days} días)",
  "seller.expectedTotal": "Total esperado",
  "seller.receivedAmount": "Monto recibido",
  "seller.receivedAmountHint": "Si es menor, se registra un pago parcial.",
  "seller.method": "Método",
  "seller.methodTransfer": "Transferencia",
  "seller.methodOnlyTransfers": "Solo transferencias",
  "seller.paymentDate": "Fecha del pago",
  "seller.reference": "Referencia",
  "seller.referencePlaceholder": "TRX-90411",
  "seller.receipt": "Comprobante",
  "seller.collectionReceipt": "Comprobante de la transferencia",
  "seller.receiptRequired": "Adjunta el comprobante",
  "seller.note": "Nota (opcional)",
  "seller.notePlaceholder": "Nota",
  "seller.collectionNotice": "El pago queda en revisión.",
  "seller.sendReminder": "Enviar recordatorio por WhatsApp",
  "seller.appliesTo": "Se aplica a",
  "seller.balanceAfter": "Saldo después del pago",
  "seller.collectionSubmitted": "Comprobante enviado. El cobro queda en revisión.",
  "seller.overduePayment": "Vencida",
  "seller.unnamedClient": "Sin nombre",
  "seller.installmentOf": "Cuota {index} de {total}",
  "origin.referral": "Enlace",
  "origin.direct": "Directo",
  "origin.historical": "Histórico",
};

const t = (key, params = {}) =>
  String(translations[key] ?? key).replace(/\{(\w+)\}/g, (_, name) =>
    params[name] === undefined ? `{${name}}` : String(params[name])
  );

const showToast = vi.fn();

vi.mock("@/contexts/LocaleContext", () => ({
  useLocale: () => ({ t, locale: "es" }),
}));

vi.mock("../api", () => ({
  dashboardApi: {
    getSellerStats: vi.fn(),
    getCommissions: vi.fn(),
    downloadCommissions: vi.fn(),
  },
}));

vi.mock("@/features/seller/api", () => ({
  sellerApi: {
    getReferral: vi.fn(),
    contracts: vi.fn(),
    getReferralReservations: vi.fn(),
  },
}));

vi.mock("@/features/payments/api", () => ({
  paymentsApi: { uploadReceipt: vi.fn() },
}));

vi.mock("@/features/projects/api", () => ({
  projectsApi: { getPublicPaymentInstructions: vi.fn() },
}));

vi.mock("@/contexts/ToastContext", () => ({
  useToast: () => ({ showToast }),
}));

const now = new Date();
const isoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const today = isoDate(now);
const twoDaysAgo = isoDate(new Date(now.getTime() - 2 * 86_400_000));

const sellerStats = {
  total_sales_value: 900000,
  active_leads: 7,
  pending_commission: 7000,
  paid_commission: 9000,
  accumulated_commission: 33000,
  pending_commission_count: 2,
  chart_data: {
    labels: ["jun", "jul", "ago", "sep", "oct", "nov"],
    data: [50000, 70000, 80000, 90000, 110000, 320000],
  },
};

const contracts = [
  {
    guid: "c-1",
    id: 1,
    created_at: new Date().toISOString(),
    applicant_name: "Milton Perez",
    applicant_phone: "+504 9999-8888",
    project_name: "Portal Mar de Plata",
    lot_name: "Lote 3",
    project_id: 7,
    project_guid: "project-guid-7",
    balance: 300000,
    status: "approved",
    next_payment: {
      id: 42,
      amount: 54583,
      due_date: today,
      payment_type: "installment",
      label: "Cuota 3",
      status: "pending",
    },
  },
  {
    guid: "c-2",
    id: 2,
    created_at: new Date().toISOString(),
    applicant_name: "Sergio Peralta",
    applicant_phone: "+504 8888-7777",
    project_name: "Portal Mar de Oro",
    lot_name: "Lote 12",
    project_id: 7,
    project_guid: "project-guid-7",
    balance: 298800,
    status: "approved",
    next_payment: {
      id: 43,
      amount: 40000,
      late_fee: 1200,
      due_date: twoDaysAgo,
      payment_type: "installment",
      label: "Cuota 1",
      status: "overdue",
    },
  },
  {
    guid: "c-3",
    id: 3,
    created_at: new Date().toISOString(),
    applicant_name: "Alexander Remon",
    project_name: "Mar de Plata",
    lot_name: "Lote 9",
    balance: 200000,
    status: "approved",
    next_payment: {
      id: 44,
      amount: 42300,
      due_date: today,
      payment_type: "installment",
      label: "Cuota 3",
      status: "submitted",
      has_receipt: true,
    },
  },
];

const reservations = [
  {
    client_name: "Milton Perez",
    lot_label: "Lote 3",
    project_name: "Mar de Plata",
    amount: 750000,
    origin: "direct",
    status: "approved",
    date: "2026-12-01",
  },
  {
    client_name: "Juan Luis guerra",
    lot_label: "Lote 014",
    project_name: "Condominios Omega",
    amount: 300000,
    origin: "referral",
    status: "approved",
    date: "2026-11-16",
  },
];

const referral = {
  referral_guid: "9f2c1e6a",
  slug: "cristofer-m",
  visits: 6,
  unique_visitors: 4,
  attributed_reservations: 2,
  generated_commission: 33000,
  pending_commission: 12000,
  conversion_rate: 50,
};

const seller = {
  id: 2,
  full_name: "Cristofer Hernandez",
  email: "cristofer@example.com",
  role: "seller",
};

const renderDashboard = () =>
  render(
    <MemoryRouter>
      <SellerDashboard user={seller} />
    </MemoryRouter>
  );

beforeEach(() => {
  localStorage.clear();
  dashboardApi.getSellerStats.mockReset();
  sellerApi.getReferral.mockReset();
  sellerApi.contracts.mockReset();
  sellerApi.getReferralReservations.mockReset();
  paymentsApi.uploadReceipt.mockReset();
  projectsApi.getPublicPaymentInstructions.mockReset();
  showToast.mockReset();

  dashboardApi.getSellerStats.mockResolvedValue(sellerStats);
  sellerApi.getReferral.mockResolvedValue(referral);
  sellerApi.contracts.mockResolvedValue({ contracts });
  sellerApi.getReferralReservations.mockResolvedValue({
    reservations,
  });
  paymentsApi.uploadReceipt.mockResolvedValue({});
  projectsApi.getPublicPaymentInstructions.mockResolvedValue({
    payment_instructions: [
      {
        bank_name: "Banco Atlántida",
        account_number: "005505585",
        beneficiary_name: "Fintera SA",
      },
    ],
  });
});

afterEach(() => {
  cleanup();
});

describe("SellerDashboard", () => {
  it("offers register collection and new reservation quick actions", async () => {
    renderDashboard();

    expect(
      await screen.findByRole("button", { name: "Registrar cobro" })
    ).toHaveAttribute("id", "seller-register-collection-btn");
    expect(
      screen.getByRole("button", { name: "Nueva reserva" })
    ).toHaveAttribute("id", "seller-new-reservation-btn");
    expect(
      screen.queryByRole("button", { name: "Crear cliente" })
    ).not.toBeInTheDocument();
  });

  it("renders the unified home: KPIs, day list, commission, link row and reservations", async () => {
    renderDashboard();

    expect(
      await screen.findByRole("heading", {
        name: /Buen[oa]s (días|tardes|noches), Cristofer/i,
      })
    ).toBeInTheDocument();

    expect(screen.getByText("VENTAS DEL MES")).toBeInTheDocument();
    expect(screen.getByText("L 320,000")).toBeInTheDocument();
    expect(screen.getByText("+191% vs. mes anterior")).toBeInTheDocument();
    expect(screen.getByText("COMISIÓN DEL MES")).toBeInTheDocument();
    expect(screen.getByText("CLIENTES ACTIVOS")).toBeInTheDocument();
    expect(screen.getByText("3 activos este mes")).toBeInTheDocument();
    expect(screen.getByText("COBROS DE HOY")).toBeInTheDocument();

    expect(screen.getByText("Tu día")).toBeInTheDocument();
    expect((await screen.findAllByText("Milton Perez")).length).toBeGreaterThan(0);
    expect(screen.getByText("Sergio Peralta")).toBeInTheDocument();
    expect(screen.getAllByText("Vencido").length).toBeGreaterThan(0);
    expect(screen.getByText("En revisión")).toBeInTheDocument();
    expect(screen.getByText("L 54,583")).toBeInTheDocument();
    expect(screen.getByText("L 41,200")).toBeInTheDocument();

    expect(screen.getByText("Comisión")).toBeInTheDocument();
    expect(screen.getByText("Por aprobar")).toBeInTheDocument();
    expect(screen.getByText("Al aprobar 2 cobros")).toBeInTheDocument();

    expect(screen.getByText("TU ENLACE")).toBeInTheDocument();
    expect(screen.getByText("VISITAS")).toBeInTheDocument();
    expect(screen.getByText("ÚNICOS")).toBeInTheDocument();
    expect(screen.getByText("CONVERSIÓN")).toBeInTheDocument();
    expect(screen.getByText("COMISIÓN DEL ENLACE")).toBeInTheDocument();
    expect(screen.getByText("L 33,000")).toBeInTheDocument();

    expect(screen.getByText("Reservas recientes")).toBeInTheDocument();
    expect(screen.getByText("Juan Luis guerra")).toBeInTheDocument();
    expect(screen.getAllByText("Enlace").length).toBeGreaterThan(0);
  });

  it("shows a loading state while the seller stats are pending", async () => {
    let resolve;
    dashboardApi.getSellerStats.mockReturnValue(
      new Promise((res) => {
        resolve = res;
      })
    );

    renderDashboard();

    expect(screen.getByRole("status")).toHaveTextContent("Cargando...");

    resolve(sellerStats);
    expect(await screen.findByText("VENTAS DEL MES")).toBeInTheDocument();
  });

  it("shows an error state and retries the request", async () => {
    dashboardApi.getSellerStats
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(sellerStats);

    renderDashboard();

    expect(
      await screen.findByText("No pudimos cargar tu día")
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: /Reintentar/i })
    );

    await waitFor(() =>
      expect(dashboardApi.getSellerStats).toHaveBeenCalledTimes(2)
    );
    expect(await screen.findByText("VENTAS DEL MES")).toBeInTheDocument();
  });

  it("renders empty states for the day list and recent reservations", async () => {
    sellerApi.contracts.mockResolvedValue({ contracts: [] });
    sellerApi.getReferralReservations.mockResolvedValue({ reservations: [] });

    renderDashboard();

    expect(
      await screen.findByText("Sin cobros para hoy")
    ).toBeInTheDocument();
    expect(screen.getByText("Sin reservas aún")).toBeInTheDocument();
  });

  it("keeps the accumulated commission hidden by default and persists the reveal", async () => {
    renderDashboard();

    expect(
      await screen.findByText("Oculto por defecto · toca el ojo")
    ).toBeInTheDocument();
    expect(screen.getByText("L ••••••")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Mostrar comisión acumulada" })
    );

    expect(screen.queryByText("L ••••••")).not.toBeInTheDocument();
    expect(screen.getAllByText("L 33,000").length).toBeGreaterThan(0);
    expect(localStorage.getItem("fintera.seller.accumulated-visible")).toBe(
      "1"
    );
  });

  it("opens WhatsApp directly with the composed reminder and no preview", async () => {
    const openSpy = vi
      .spyOn(window, "open")
      .mockImplementation(() => null);

    renderDashboard();

    await screen.findByText("Sergio Peralta");
    const sergioRow = screen.getByText("Sergio Peralta").closest("li");
    fireEvent.click(
      within(sergioRow).getByRole("button", { name: /WhatsApp/i })
    );

    await waitFor(() => expect(openSpy).toHaveBeenCalled());
    const url = openSpy.mock.calls[0][0];
    expect(url).toContain("wa.me/50488887777");
    expect(decodeURIComponent(url)).toContain("Sergio Peralta");
    expect(decodeURIComponent(url)).toContain("Banco Atlántida");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    openSpy.mockRestore();
  });

  it("opens WhatsApp on the link row with the share text naming the app", async () => {
    const openSpy = vi
      .spyOn(window, "open")
      .mockImplementation(() => null);

    renderDashboard();

    await screen.findByText("TU ENLACE");
    const linkRowSection = screen.getByText("TU ENLACE").closest("section");
    fireEvent.click(
      within(linkRowSection).getByRole("button", { name: "WhatsApp" })
    );

    await waitFor(() => expect(openSpy).toHaveBeenCalled());
    const url = openSpy.mock.calls[0][0];
    expect(url).toContain("wa.me");
    const text = decodeURIComponent(url);
    expect(text).toContain("Soy Cristofer Hernandez, asesor de Fintera");
    expect(text).toContain("/r/9f2c1e6a");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    openSpy.mockRestore();
  });

  it("opens the collection panel from a day row and submits amount, method and receipt", async () => {
    renderDashboard();

    await screen.findAllByText("Milton Perez");
    fireEvent.click(screen.getAllByRole("button", { name: "Registrar" })[0]);

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Monto recibido")).toBeInTheDocument();
    expect(within(dialog).getByText("Solo transferencias")).toBeInTheDocument();
    expect(within(dialog).getByText("Saldo después del pago")).toBeInTheDocument();

    const amount = within(dialog).getByLabelText("Monto recibido");
    fireEvent.change(amount, { target: { value: "50000" } });

    fireEvent.change(
      within(dialog).getByLabelText("Comprobante"),
      {
        target: {
          files: [new File(["receipt"], "comprobante.pdf")],
        },
      }
    );

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Registrar cobro" })
    );

    await waitFor(() =>
      expect(paymentsApi.uploadReceipt).toHaveBeenCalledTimes(1)
    );
    const [paymentId, formData] = paymentsApi.uploadReceipt.mock.calls[0];
    expect(paymentId).toBe(42);
    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get("amount")).toBe("50000");
    expect(formData.get("method")).toBe("transfer");
    expect(formData.get("payment_date")).toBeTruthy();
    expect(formData.get("receipt")).toBeInstanceOf(File);
  });

  it("submits the partial amount the seller edits instead of the expected total", async () => {
    renderDashboard();

    await screen.findAllByText("Milton Perez");
    fireEvent.click(screen.getAllByRole("button", { name: "Registrar" })[0]);

    const dialog = await screen.findByRole("dialog");
    const amount = within(dialog).getByLabelText("Monto recibido");
    expect(amount).toHaveValue(54583);

    fireEvent.change(amount, { target: { value: "25000" } });
    fireEvent.change(within(dialog).getByLabelText("Comprobante"), {
      target: { files: [new File(["receipt"], "parcial.pdf")] },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Registrar cobro" })
    );

    await waitFor(() =>
      expect(paymentsApi.uploadReceipt).toHaveBeenCalledTimes(1)
    );
    const [, formData] = paymentsApi.uploadReceipt.mock.calls[0];
    expect(formData.get("amount")).toBe("25000");
    expect(formData.get("amount")).not.toBe("54583");
  });

  it("keeps focus on the reference and note fields while the panel re-renders", async () => {
    renderDashboard();

    await screen.findAllByText("Milton Perez");
    fireEvent.click(screen.getAllByRole("button", { name: "Registrar" })[0]);

    const dialog = await screen.findByRole("dialog");
    const reference = within(dialog).getByLabelText("Referencia");
    reference.focus();
    fireEvent.change(reference, { target: { value: "TRX-90411" } });
    expect(reference).toHaveFocus();
    expect(reference).toHaveValue("TRX-90411");

    const note = within(dialog).getByLabelText("Nota (opcional)");
    note.focus();
    fireEvent.change(note, { target: { value: "Pago parcial" } });
    expect(note).toHaveFocus();
    expect(note).toHaveValue("Pago parcial");
  });
});
