import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthContext from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { Button, ErrorState, Skeleton } from "@/shared/ui";
import { formatCurrency } from "@/shared/utils/formatters";
import { openWhatsApp } from "@/shared/utils/whatsapp";
import { getIntlLocale } from "@/shared/utils/formatSettings";
import { paymentsApi } from "@/features/payments/api";
import { projectsApi } from "@/features/projects/api";
import { sellerApi } from "@/features/seller/api";
import {
  normalizeReferral,
  referralReservations,
} from "@/features/seller/utils/referral";
import { composeReminderMessage } from "@/features/seller/utils/messages";
import { paymentLateFee } from "@/features/seller/utils/format";
import SellerLinkRow from "@/features/seller/components/SellerLinkRow";
import RegisterCollectionPanel from "@/features/seller/components/RegisterCollectionPanel";
import { dashboardApi } from "../api";
import {
  commissionSummary,
  contractsFromPayload,
  dayRowsFromContracts,
  newClientsThisMonth,
  salesVariationPercent,
  sellerMonthSales,
  sellerPreviousMonthSales,
  todayCollectionsTotal,
} from "../utils/sellerHome";
import SellerDayList from "../components/SellerDayList";
import SellerCommissionCard from "../components/SellerCommissionCard";
import SellerRecentReservations from "../components/SellerRecentReservations";

const ACCUMULATED_KEY = "fintera.seller.accumulated-visible";

const VALUE_TONES = {
  ink: "text-ink",
  brand: "text-brand-strong",
};

function KpiCard({ label, value, caption, tone = "ink", index = 0 }) {
  return (
    <div
      className="motion-fade-up rounded-card border border-line bg-surface p-3.5 sm:p-4"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <p className="text-micro font-bold uppercase tracking-wide text-ink-3">
        {label}
      </p>
      <p
        className={`mt-1.5 text-[22px] font-bold leading-tight tabular-nums ${VALUE_TONES[tone]}`}
      >
        {value}
      </p>
      {caption && (
        <p className="mt-1 text-micro font-medium text-ink-3">{caption}</p>
      )}
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="rounded-card border border-line bg-surface p-3.5 sm:p-4">
      <Skeleton rows={3} />
    </div>
  );
}

const SellerDashboard = ({ user }) => {
  const { t, locale } = useLocale();
  const { user: authUser } = useContext(AuthContext);
  const { showToast } = useToast();
  const navigate = useNavigate();
  const currentUser = user || authUser;

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);

  const [referral, setReferral] = useState(null);
  const [referralLoading, setReferralLoading] = useState(true);
  const [referralError, setReferralError] = useState(false);

  const [contracts, setContracts] = useState([]);
  const [contractsLoading, setContractsLoading] = useState(true);
  const [reservations, setReservations] = useState([]);
  const [reservationsLoading, setReservationsLoading] = useState(true);

  const [collectTarget, setCollectTarget] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [accumulatedVisible, setAccumulatedVisible] = useState(() => {
    try {
      return localStorage.getItem(ACCUMULATED_KEY) === "1";
    } catch {
      return false;
    }
  });

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(false);
    try {
      const now = new Date();
      const data = await dashboardApi.getSellerStats(
        now.getMonth() + 1,
        now.getFullYear()
      );
      setStats(data ?? {});
    } catch {
      setStatsError(true);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadReferral = useCallback(async () => {
    setReferralLoading(true);
    setReferralError(false);
    try {
      const data = await sellerApi.getReferral();
      setReferral(normalizeReferral(data));
    } catch {
      setReferralError(true);
    } finally {
      setReferralLoading(false);
    }
  }, []);

  const loadContracts = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setContractsLoading(true);
    try {
      const data = await sellerApi.contracts();
      setContracts(contractsFromPayload(data));
    } catch {
      setContracts([]);
    } finally {
      setContractsLoading(false);
    }
  }, []);

  const loadReservations = useCallback(async () => {
    setReservationsLoading(true);
    try {
      const data = await sellerApi.getReferralReservations({ all: 1 });
      setReservations(referralReservations(data));
    } catch {
      setReservations([]);
    } finally {
      setReservationsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadReferral();
    loadContracts();
    loadReservations();
  }, [loadStats, loadReferral, loadContracts, loadReservations]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    const key =
      hour < 12
        ? "dashboard.goodMorning"
        : hour < 19
          ? "dashboard.goodAfternoon"
          : "dashboard.goodEvening";
    const firstName =
      currentUser?.full_name?.split(" ")[0] ||
      currentUser?.email?.split("@")[0] ||
      "";
    if (!firstName) {
      return t(key, { name: "" }).replace(/,\s*$/, "");
    }
    return t(key, { name: firstName });
  }, [t, currentUser?.full_name, currentUser?.email]);

  const todayLabel = useMemo(() => {
    const label = new Date().toLocaleDateString(getIntlLocale(locale), {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }, [locale]);

  const dayRows = useMemo(
    () => dayRowsFromContracts(contracts),
    [contracts]
  );
  const monthSales = useMemo(() => sellerMonthSales(stats), [stats]);
  const previousMonthSales = useMemo(
    () => sellerPreviousMonthSales(stats),
    [stats]
  );
  const salesVariation = useMemo(
    () => salesVariationPercent(monthSales, previousMonthSales),
    [monthSales, previousMonthSales]
  );
  const newClients = useMemo(() => {
    const explicit = Number(stats?.new_clients_this_month);
    if (Number.isFinite(explicit)) return explicit;
    return newClientsThisMonth(contracts);
  }, [contracts, stats?.new_clients_this_month]);
  const commission = useMemo(() => commissionSummary(stats), [stats]);
  const collectionsToday = useMemo(
    () => todayCollectionsTotal(dayRows),
    [dayRows]
  );
  const activeClients = useMemo(() => {
    const explicit = Number(stats?.active_leads);
    if (Number.isFinite(explicit)) return explicit;
    const names = new Set(
      contracts
        .map((contract) => contract.applicant_name)
        .filter(Boolean)
    );
    return names.size;
  }, [contracts, stats?.active_leads]);
  const overdueCount = useMemo(
    () => dayRows.filter((row) => row.status === "overdue").length,
    [dayRows]
  );
  const pendingClients = useMemo(
    () => dayRows.filter((row) => row.status !== "in_review").length,
    [dayRows]
  );

  const kpis = useMemo(
    () => [
      {
        key: "sales",
        label: t("sellerHome.kpiSales"),
        value: monthSales === null ? "—" : formatCurrency(monthSales),
        caption: t("sellerHome.kpiSalesVsPrevious", {
          percent:
            salesVariation === null
              ? "—"
              : `${salesVariation > 0 ? "+" : ""}${salesVariation}`,
        }),
        tone: "ink",
      },
      {
        key: "commission",
        label: t("sellerHome.kpiCommission"),
        value: formatCurrency(commission.month),
        tone: "brand",
      },
      {
        key: "clients",
        label: t("sellerHome.kpiClients"),
        value: activeClients,
        caption: t("sellerHome.kpiClientsActiveThisMonth", {
          count: newClients,
        }),
        tone: "ink",
      },
      {
        key: "collections",
        label: t("sellerHome.kpiCollections"),
        value: formatCurrency(collectionsToday),
        caption: [
          pendingClients === 1
            ? t("sellerHome.kpiClientsOne", { count: pendingClients })
            : t("sellerHome.kpiClientsMany", { count: pendingClients }),
          overdueCount === 1
            ? t("sellerHome.kpiOverdueOne", { count: overdueCount })
            : t("sellerHome.kpiOverdueMany", { count: overdueCount }),
        ].join(" · "),
        tone: "ink",
      },
    ],
    [
      activeClients,
      collectionsToday,
      commission.month,
      monthSales,
      newClients,
      overdueCount,
      pendingClients,
      salesVariation,
      t,
    ]
  );

  const toggleAccumulated = () => {
    setAccumulatedVisible((previous) => {
      const next = !previous;
      try {
        localStorage.setItem(ACCUMULATED_KEY, next ? "1" : "0");
      } catch {
        // Private mode: the toggle still works for this session.
      }
      return next;
    });
  };

  const openCollect = (row) => {
    if (!row?.payment) return;
    setCollectTarget({
      contract: row.contract,
      row,
      payment: row.payment,
    });
  };

  const submitCollection = async (payload) => {
    const paymentId = collectTarget?.payment?.id;
    if (!paymentId || !payload?.receipt) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("receipt", payload.receipt);
      formData.append("amount", String(payload.amount));
      formData.append("method", payload.method || "transfer");
      formData.append("payment_date", payload.paymentDate || "");
      if (payload.reference) {
        formData.append("reference", payload.reference);
        formData.append("authorization_number", payload.reference);
      }
      if (payload.note) formData.append("note", payload.note);
      await paymentsApi.uploadReceipt(paymentId, formData);

      showToast(t("seller.collectionSubmitted"));
      setCollectTarget(null);
      await loadContracts({ silent: true });
      loadStats();
    } catch (err) {
      showToast(err?.message || t("seller.uploadReceiptError"), "error");
    } finally {
      setUploading(false);
    }
  };

  const sendReminder = async (row) => {
    if (!row?.payment) return;
    let accounts = [];
    if (row.projectGuid) {
      try {
        const response = await projectsApi.getPublicPaymentInstructions(
          row.projectGuid
        );
        accounts = response?.payment_instructions || response?.data || [];
      } catch {
        accounts = [];
      }
    }

    if (!row.phone) {
      showToast(t("sellerHome.whatsappMissingPhone"), "warning");
    }

    const text = composeReminderMessage({
      t,
      row: {
        status: row.status === "overdue" ? "overdue" : "today",
        installmentLabel: row.installmentLabel,
        lotName: row.lotName,
        projectName: row.projectName,
        amount: Number(row.amount || 0),
        lateFee: paymentLateFee(row.payment),
        dueDate: row.dueDate,
        clientName: row.clientName,
      },
      accounts,
    });

    openWhatsApp({ phone: row.phone, text });
  };

  const sendPanelReminder = (target) => {
    const contract = target?.contract;
    const row = target?.row;
    sendReminder({
      payment: target?.payment,
      status:
        String(target?.payment?.status || "").toLowerCase() === "overdue"
          ? "overdue"
          : "today",
      installmentLabel:
        target?.payment?.label || target?.payment?.payment_type,
      lotName: contract?.lot_name || row?.lot_name,
      projectName: contract?.project_name || row?.project_name,
      amount:
        Number(target?.payment?.amount || 0) +
        paymentLateFee(target?.payment),
      lateFee: paymentLateFee(target?.payment),
      dueDate: target?.payment?.due_date,
      clientName: contract?.applicant_name || row?.applicant_name,
      phone: contract?.applicant_phone || contract?.client_phone,
      projectId:
        contract?.project_id ??
        contract?.project_guid ??
        contract?.project?.id ??
        null,
      projectGuid:
        contract?.project_guid ??
        contract?.project?.guid ??
        contract?.lot?.project?.guid ??
        null,
    });
  };

  return (
    <div className="space-y-5">
      <header className="motion-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-page font-bold tracking-tight text-ink">
            {greeting}
          </h1>
          <p className="mt-1 text-body text-ink-3">{todayLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            id="seller-register-collection-btn"
            onClick={() => navigate("/vendedor/cobros")}
          >
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
            {t("sellerHome.registerCollection")}
          </Button>
          <Button
            id="seller-new-reservation-btn"
            variant="secondary"
            onClick={() => navigate("/projects")}
          >
            {t("sellerHome.newReservation")}
          </Button>
        </div>
      </header>

      {statsLoading && (
        <span role="status" className="sr-only">
          {t("common.loading")}
        </span>
      )}

      {statsError ? (
        <ErrorState
          title={t("sellerDashboard.loadErrorTitle")}
          description={t("sellerDashboard.loadErrorDescription")}
          onRetry={loadStats}
        />
      ) : (
        <>
          <section aria-labelledby="seller-kpis-title">
            <h2 id="seller-kpis-title" className="sr-only">
              {t("sellerDashboard.summaryTitle")}
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {statsLoading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <KpiSkeleton key={index} />
                  ))
                : kpis.map((kpi, index) => {
                    const { key: kpiKey, ...kpiProps } = kpi;
                    return (
                      <KpiCard key={kpiKey} index={index} {...kpiProps} />
                    );
                  })}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SellerDayList
                rows={dayRows}
                loading={contractsLoading}
                onRegister={openCollect}
                onWhatsApp={sendReminder}
              />
            </div>
            <SellerCommissionCard
              summary={commission}
              loading={statsLoading}
              hidden={!accumulatedVisible}
              onToggleHidden={toggleAccumulated}
            />
          </div>

          <SellerLinkRow
            referral={referral}
            sellerName={referral?.seller_name || currentUser?.full_name}
            loading={referralLoading}
            error={referralError}
            onRetry={loadReferral}
          />

          <SellerRecentReservations
            rows={reservations.slice(0, 4)}
            loading={reservationsLoading}
          />
        </>
      )}

      <RegisterCollectionPanel
        open={Boolean(collectTarget)}
        target={collectTarget}
        uploading={uploading}
        onClose={() => {
          if (!uploading) setCollectTarget(null);
        }}
        onSubmit={submitCollection}
        onWhatsApp={sendPanelReminder}
      />
    </div>
  );
};

export default SellerDashboard;
