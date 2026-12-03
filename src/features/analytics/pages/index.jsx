import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { ProjectSelect } from "@/shared/ui";
import {
  formatCurrency as formatCurrencyShared,
  formatDate,
} from "@/shared/utils/formatters";
import { analyticsApi } from "../api";
import { paymentsApi } from "../../payments/api";
import { useAnalyticsPeriod } from "../hooks/useAnalyticsPeriod";
import {
  percentDelta,
  absoluteDelta,
  pointsDelta,
  rate,
} from "../deltas";
import ExportDropdown from "../components/ExportDropdown";
import StatsGrid from "../components/StatsGrid";
import PeriodSelect from "../components/PeriodSelect";
import SectionHeading from "../components/SectionHeading";
import RevenueTrendChart from "../components/RevenueTrendChart";
import SellerPerformance from "../components/SellerPerformance";
import IncomeMixCard from "../components/IncomeMixCard";
import AvailabilityByProject from "../components/AvailabilityByProject";
import GrowthByProject from "../components/GrowthByProject";
import MoraCard from "../components/MoraCard";
import ClosingInsight from "../components/ClosingInsight";
import { buildClosingInsight } from "../components/insights";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const MONTH_KEYS = [
  "months.january",
  "months.february",
  "months.march",
  "months.april",
  "months.may",
  "months.june",
  "months.july",
  "months.august",
  "months.september",
  "months.october",
  "months.november",
  "months.december",
];

const Analytics = () => {
  const { t } = useLocale();
  const { showToast } = useToast();

  const { period, setMode, step, applyCustomRange } = useAnalyticsPeriod(t);
  const [filterValue, setFilterValue] = useState("All");
  const [sellerMonth, setSellerMonth] = useState("all");

  const [overview, setOverview] = useState(null);
  const [previousOverview, setPreviousOverview] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [sellers, setSellers] = useState(null);
  const [distribution, setDistribution] = useState(null);
  const [paymentsStats, setPaymentsStats] = useState(null);

  const [periodLoading, setPeriodLoading] = useState(true);
  const [sellersLoading, setSellersLoading] = useState(true);
  const [snapshotsLoading, setSnapshotsLoading] = useState(true);

  const projectParams = useMemo(
    () => (filterValue !== "All" ? { project_id: filterValue } : {}),
    [filterValue]
  );

  // Period surfaces: current window, previous-year window and growth.
  useEffect(() => {
    let cancelled = false;
    setPeriodLoading(true);
    Promise.allSettled([
      analyticsApi.getOverview({
        ...projectParams,
        start_date: period.startDate,
        end_date: period.endDate,
        year: period.year,
      }),
      analyticsApi.getOverview({
        ...projectParams,
        start_date: period.prevStartDate,
        end_date: period.prevEndDate,
      }),
      analyticsApi.getPerformance({
        ...projectParams,
        start_date: period.startDate,
        end_date: period.endDate,
      }),
    ]).then(([current, previous, growth]) => {
      if (cancelled) return;
      if (current.status === "fulfilled") setOverview(current.value);
      else {
        setOverview(null);
        showToast(t("analytics.errorFetchingData"), "error");
      }
      setPreviousOverview(
        previous.status === "fulfilled" ? previous.value : null
      );
      setPerformance(growth.status === "fulfilled" ? growth.value || [] : null);
      setPeriodLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [
    projectParams,
    period.startDate,
    period.endDate,
    period.prevStartDate,
    period.prevEndDate,
    period.year,
    showToast,
    t,
  ]);

  // Sellers: header range unless the card's local month filter narrows it.
  useEffect(() => {
    let cancelled = false;
    setSellersLoading(true);
    let start = period.startDate;
    let end = period.endDate;
    if (sellerMonth !== "all") {
      const month = Number(sellerMonth);
      start = new Date(period.year, month, 1).toISOString().split("T")[0];
      end = new Date(period.year, month + 1, 0).toISOString().split("T")[0];
    }
    analyticsApi
      .getSellers({ ...projectParams, start_date: start, end_date: end })
      .then((data) => {
        if (!cancelled) setSellers(data || []);
      })
      .catch(() => {
        if (!cancelled) setSellers(null);
      })
      .finally(() => {
        if (!cancelled) setSellersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    projectParams,
    period.startDate,
    period.endDate,
    period.year,
    sellerMonth,
  ]);

  // Snapshots: fetched once per project filter; the range never touches them.
  useEffect(() => {
    let cancelled = false;
    setSnapshotsLoading(true);
    Promise.allSettled([
      analyticsApi.getDistribution(projectParams),
      paymentsApi.getStatsCached(),
    ])
      .then(([dist, stats]) => {
        if (cancelled) return;
        setDistribution(dist.status === "fulfilled" ? dist.value || null : null);
        setPaymentsStats(
          stats.status === "fulfilled" ? stats.value || null : null
        );
      })
      .finally(() => {
        if (!cancelled) setSnapshotsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectParams]);

  const handleFilterChange = useCallback((val) => {
    setFilterValue(val);
  }, []);

  const money = useCallback((value) => formatCurrencyShared(value), []);
  const moneyCompact = useCallback(
    (value) => formatCurrencyShared(value, { compact: true }),
    []
  );

  const trendData = useMemo(() => overview?.revenue_trend || [], [overview]);

  const statsForGrid = useMemo(() => {
    const cur = overview;
    const prev = previousOverview;
    const compareLabel = t("analytics.vsRange", { range: period.prevLabel });

    const conversion = cur
      ? rate(cur.active_contracts, cur.reservations_count)
      : null;
    const prevConversion = prev
      ? rate(prev.active_contracts, prev.reservations_count)
      : null;

    return [
      {
        label: t("analytics.kpiRevenueCollected"),
        value: money(cur?.total_revenue),
        change: percentDelta(cur?.total_revenue, prev?.total_revenue),
        compareLabel,
      },
      {
        label: t("analytics.kpiContractsSigned"),
        value: cur?.active_contracts ?? "0",
        change: absoluteDelta(cur?.active_contracts, prev?.active_contracts),
        compareLabel,
      },
      {
        label: t("analytics.kpiTicketAverage"),
        value: money(cur?.average_payment),
        change: percentDelta(cur?.average_payment, prev?.average_payment),
        compareLabel,
      },
      {
        label: t("analytics.kpiConversion"),
        value: conversion !== null ? `${conversion.toFixed(0)}%` : "—",
        change: pointsDelta(conversion, prevConversion),
        compareLabel,
        caption:
          cur && Number(cur.reservations_count) > 0
            ? t("analytics.conversionCaption", {
                signed: cur.active_contracts ?? 0,
                reservations: cur.reservations_count,
              })
            : null,
      },
    ];
  }, [overview, previousOverview, period.prevLabel, t, money]);

  const overdue = useMemo(() => {
    const stats = paymentsStats || {};
    const block = stats.overdue || {};
    return {
      amount: Number(stats.total_overdue ?? 0),
      installments: stats.overdue_count ?? null,
      clients: stats.overdue_clients ?? null,
      aging: block.aging ?? null,
      previousMonthTotal: block.previous_month_total ?? null,
      topClients: block.top_clients ?? null,
    };
  }, [paymentsStats]);

  const monthOptions = useMemo(
    () =>
      MONTH_KEYS.map((key, index) => ({
        value: String(index),
        label: t(key),
      })),
    [t]
  );

  const sellerChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(17, 24, 39, 0.95)",
          padding: 12,
          cornerRadius: 12,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: "rgba(71, 85, 105, 0.85)",
            font: { family: "'Inter', sans-serif", size: 10 },
            maxRotation: 0,
            autoSkip: false,
          },
          border: { display: false },
        },
        y: {
          position: "left",
          grid: { color: "rgba(156, 163, 175, 0.1)" },
          border: { display: false },
          ticks: {
            color: "rgba(71, 85, 105, 0.85)",
            font: { family: "'Inter', sans-serif" },
            callback: (value) => moneyCompact(value),
          },
        },
        y1: {
          position: "right",
          grid: { drawOnChartArea: false },
          border: { display: false },
          beginAtZero: true,
          ticks: {
            color: "rgba(71, 85, 105, 0.85)",
            precision: 0,
            stepSize: 3,
          },
        },
      },
      interaction: { mode: "index", intersect: false },
    }),
    [moneyCompact]
  );

  const closingInsight = useMemo(
    () => buildClosingInsight(performance, distribution, t),
    [performance, distribution, t]
  );

  const todayLabel = useMemo(
    () => t("analytics.snapshotCaption", { date: formatDate(new Date()) }),
    [t]
  );

  const previousMonthLabel = useMemo(
    () => t(MONTH_KEYS[(new Date().getMonth() + 11) % 12]),
    [t]
  );

  const projectSubtitle = useMemo(() => {
    const projectLabel =
      filterValue === "All"
        ? t("analytics.allProjects")
        : filterValue;
    return t("analytics.subtitle", {
      range: period.label,
      project: projectLabel,
    });
  }, [filterValue, period.label, t]);

  const handleExport = useCallback(
    async (format) => {
      try {
        const queryParams = {
          ...projectParams,
          start_date: period.startDate,
          end_date: period.endDate,
          format,
        };
        const blob = await analyticsApi.exportReport(queryParams);
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `analytics-report-${period.startDate}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        showToast(t("common.downloadSuccess"), "success");
      } catch (err) {
        console.error("Export error:", err);
        showToast(t("common.downloadError"), "error");
      }
    },
    [projectParams, period.startDate, period.endDate, t, showToast]
  );

  return (
    <main className="min-h-screen w-full bg-canvas px-6 pb-6 page-shell xl:px-[48px] xl:pb-[48px]">
      <div className="mx-auto max-w-[1600px] space-y-5">
        <header
          id="analytics-header"
          className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
        >
          <div>
            <h1 className="text-page font-bold tracking-tight text-ink">
              {t("analytics.title")}
            </h1>
            <p className="mt-1 text-body text-ink-3">{projectSubtitle}</p>
          </div>

          <div
            id="analytics-filters"
            className="flex flex-wrap items-center gap-2"
          >
            <ProjectSelect
              value={filterValue}
              onChange={handleFilterChange}
              allLabel={t("common.all")}
              ariaLabel={t("analytics.allProjects")}
            />
            <PeriodSelect
              period={period}
              setMode={setMode}
              step={step}
              applyCustomRange={applyCustomRange}
            />
            <div id="analytics-export-dropdown">
              <ExportDropdown
                startDate={period.startDate}
                endDate={period.endDate}
                projectId={filterValue !== "All" ? filterValue : undefined}
                onExportBase={handleExport}
              />
            </div>
          </div>
        </header>

        <section
          aria-label={t("analytics.sectionPeriod")}
          className="space-y-5"
        >
          <SectionHeading
            title={t("analytics.sectionPeriod")}
            caption={t("analytics.comparedWith", {
              range: period.label,
              prev: period.prevLabel,
            })}
          />

          <StatsGrid
            stats={statsForGrid}
            t={t}
            isLoading={periodLoading}
          />

          <RevenueTrendChart
            trendData={trendData}
            rangeLabel={t("analytics.trendRange", { year: period.year })}
            isLoading={periodLoading}
            t={t}
          />

          <SellerPerformance
            sellersPerformance={sellers || []}
            sellerChartOptions={sellerChartOptions}
            monthFilter={sellerMonth}
            setMonthFilter={setSellerMonth}
            rangeLabel={period.label}
            isLoading={sellersLoading}
            t={t}
            formatCurrency={money}
            monthOptions={monthOptions}
          />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <IncomeMixCard
              incomeMix={overview?.income_mix || null}
              total={overview?.total_revenue}
              rangeLabel={period.label}
              t={t}
              formatCurrency={money}
              isLoading={periodLoading}
            />
            <GrowthByProject
              performance={performance || []}
              t={t}
              isLoading={periodLoading}
            />
          </div>
        </section>

        <section aria-label={t("analytics.sectionToday")} className="space-y-5">
          <SectionHeading
            title={t("analytics.sectionToday")}
            marker={t("analytics.snapshotMarker")}
            caption={todayLabel}
          />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <AvailabilityByProject
              distribution={distribution}
              todayLabel={todayLabel}
              t={t}
              isLoading={snapshotsLoading}
            />
            <MoraCard
              amount={overdue.amount}
              installments={overdue.installments}
              clients={overdue.clients}
              aging={overdue.aging}
              previousMonthTotal={overdue.previousMonthTotal}
              topClients={overdue.topClients}
              compareLabel={previousMonthLabel}
              t={t}
              formatCurrency={money}
              isLoading={snapshotsLoading}
            />
          </div>

          <ClosingInsight insight={closingInsight} t={t} />
        </section>
      </div>
    </main>
  );
};

export default Analytics;
