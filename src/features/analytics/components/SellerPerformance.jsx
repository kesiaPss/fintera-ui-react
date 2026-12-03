import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import PropTypes from "prop-types";
import { Skeleton } from "@/shared/ui";
import { formatLargeNumber } from "@/shared/utils/formatters";
import ChartDataTable from "./ChartDataTable";
import { shortSellerName } from "./sellerDisplayName";

const TOP_SELLERS = 10;

// Bar series from the 07b frame: the leading seller is emphasised, the rest
// share a softer green and the aggregate column is muted grey.
const SELLER_BAR_COLORS = {
  leader: "#16A34A",
  rest: "#86EFAC",
  others: "#CBD5E1",
  contracts: "#2563EB",
};

const CalendarIcon = () => (
  <svg
    className="h-3 w-3 shrink-0 text-ink-3"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
    />
  </svg>
);

const ChevronIcon = ({ open = false }) => (
  <svg
    className={`h-3 w-3 shrink-0 text-ink-3 transition-transform ${
      open ? "rotate-180" : ""
    }`}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

// Unit-testable but native selects render differently per browser (arrow,
// baseline, option sheet), so the card-local month filter is a controlled
// popover that matches the 07b frame exactly.
const MonthFilter = ({ value, options, onChange, t }) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const selected = options.find((option) => option.value === value);
  const label = selected ? selected.label : t("analytics.allMonths");
  const items = [{ value: "all", label: t("analytics.allMonths") }, ...options];

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("analytics.sellerMonthFilter")}
        onClick={() => setOpen((current) => !current)}
        className="flex h-7 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-micro font-semibold text-ink-2 transition-colors hover:bg-surface-2"
      >
        <CalendarIcon />
        <span className="whitespace-nowrap">{label}</span>
        <ChevronIcon open={open} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={t("analytics.sellerMonthFilter")}
          className="absolute right-0 top-[32px] z-40 max-h-64 min-w-40 overflow-y-auto rounded-control border border-line bg-surface p-1 shadow-pop"
        >
          {items.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitem"
                aria-current={active ? "true" : undefined}
                onClick={() => {
                  setOpen(false);
                  onChange(option.value);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-micro font-semibold transition-colors ${
                  active
                    ? "bg-surface-2 text-ink"
                    : "text-ink-2 hover:bg-surface-2"
                }`}
              >
                {option.label}
                {active && (
                  <span aria-hidden="true" className="text-brand-mid">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

MonthFilter.propTypes = {
  value: PropTypes.string.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.string, label: PropTypes.string })
  ).isRequired,
  onChange: PropTypes.func.isRequired,
  t: PropTypes.func.isRequired,
};

const SellerPerformance = memo(
  ({
    sellersPerformance,
    sellerChartOptions,
    monthFilter,
    setMonthFilter,
    rangeLabel,
    isLoading,
    t,
    formatCurrency,
    monthOptions,
  }) => {
    const { columns } = useMemo(() => {
      const list = [...(sellersPerformance || [])].sort(
        (a, b) => Number(b.total_sales || 0) - Number(a.total_sales || 0)
      );
      if (list.length <= TOP_SELLERS) {
        return { columns: list, othersCount: 0 };
      }
      const top = list.slice(0, TOP_SELLERS);
      const rest = list.slice(TOP_SELLERS);
      const others = {
        seller_id: "others",
        seller_name: t("analytics.othersSellers", { count: rest.length }),
        total_sales: rest.reduce(
          (acc, seller) => acc + Number(seller.total_sales || 0),
          0
        ),
        active_contracts: rest.reduce(
          (acc, seller) => acc + Number(seller.active_contracts || 0),
          0
        ),
        isOthers: true,
      };
      return { columns: [...top, others], othersCount: rest.length };
    }, [sellersPerformance, t]);

    const chartData = useMemo(() => {
      if (columns.length === 0) return { labels: [], datasets: [] };
      const maxAmount = Math.max(
        ...columns.map((seller) => Number(seller.total_sales) || 0),
        0
      );
      return {
        labels: columns.map((seller) =>
          seller.isOthers
            ? seller.seller_name
            : shortSellerName(seller.seller_name)
        ),
        datasets: [
          {
            type: "bar",
            label: t("analytics.totalSales"),
            data: columns.map((seller) => seller.total_sales),
            backgroundColor: columns.map((seller) => {
              if (seller.isOthers) return SELLER_BAR_COLORS.others;
              if (Number(seller.total_sales) === maxAmount)
                return SELLER_BAR_COLORS.leader;
              return SELLER_BAR_COLORS.rest;
            }),
            borderColor: "transparent",
            borderWidth: 0,
            borderRadius: {
              topLeft: 4,
              topRight: 4,
              bottomLeft: 0,
              bottomRight: 0,
            },
            // Higher order draws first (behind), so the line render below sits
            // above the bars like the 07b frame.
            order: 1,
            yAxisID: "y",
          },
          {
            type: "line",
            label: t("analytics.contractsApproved"),
            data: columns.map((seller) => seller.active_contracts),
            borderColor: SELLER_BAR_COLORS.contracts,
            backgroundColor: "rgba(37, 99, 235, 0.12)",
            borderWidth: 2,
            pointRadius: 3.5,
            pointHoverRadius: 5,
            pointBackgroundColor: "#FFFFFF",
            pointBorderColor: SELLER_BAR_COLORS.contracts,
            pointBorderWidth: 2,
            fill: false,
            tension: 0.4,
            order: 0,
            yAxisID: "y1",
          },
        ],
      };
    }, [columns, t]);

    const chartOptions = useMemo(() => {
      const base = sellerChartOptions || {};
      return {
        ...base,
        plugins: {
          ...base.plugins,
          tooltip: {
            ...base.plugins?.tooltip,
            callbacks: {
              ...base.plugins?.tooltip?.callbacks,
              title: (items) => {
                const item = items?.[0];
                if (!item) return "";
                return (
                  columns[item.dataIndex]?.seller_name ?? item.label ?? ""
                );
              },
            },
          },
        },
      };
    }, [sellerChartOptions, columns]);

    const topSellers = useMemo(
      () =>
        [...(sellersPerformance || [])]
          .sort(
            (a, b) => Number(b.total_sales || 0) - Number(a.total_sales || 0)
          )
          .slice(0, 3),
      [sellersPerformance]
    );

    return (
      <section
        id="seller-performance-section"
        role="region"
        aria-label={t("analytics.sellerPerformance")}
        className="card-hover relative rounded-card border border-line bg-surface p-5 hover:border-line-strong"
      >
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-title font-bold text-ink">
                {t("analytics.sellerPerformance")}
              </h3>
              <Link
                to="/analytics/sellers"
                className="text-label font-bold text-brand-strong hover:underline"
              >
                {t("analytics.viewAll")} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="mt-0.5 text-label text-ink-3">
              {t("analytics.sellerPerformanceSubtitle")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <MonthFilter
              value={monthFilter}
              options={monthOptions}
              onChange={setMonthFilter}
              t={t}
            />
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-mid" />
              <span className="text-micro font-semibold text-ink-3">
                {t("analytics.totalSales")}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-info" />
              <span className="text-micro font-semibold text-ink-3">
                {t("analytics.contractsApproved")}
              </span>
            </div>
          </div>
        </div>
        {rangeLabel && (
          <p className="mt-1 text-micro font-medium text-ink-3">
            {t("analytics.sellerLocalFilterNotice", { range: rangeLabel })}
          </p>
        )}

        <div
          className="mt-4 h-[320px] w-full text-ink-2"
          role="img"
          aria-label={t("analytics.sellerPerformance")}
        >
          {isLoading ? (
            <div className="flex h-full items-center justify-center px-6">
              <Skeleton rows={6} className="w-full" />
            </div>
          ) : (
            <Bar data={chartData} options={chartOptions} />
          )}
        </div>

        <ChartDataTable
          caption={t("analytics.sellerPerformance")}
          columns={[
            t("analytics.sellerLabel"),
            t("analytics.totalSales"),
            t("analytics.contractsApproved"),
          ]}
          rows={columns.map((seller) => [
            seller.seller_name,
            formatLargeNumber(seller.total_sales),
            seller.active_contracts,
          ])}
        />

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? [0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="rounded-control border border-line bg-surface-2 p-3"
                >
                  <Skeleton rows={2} />
                </div>
              ))
            : topSellers.map((seller, index) => (
                <div
                  key={seller.seller_id}
                  className="flex items-center gap-3 rounded-control border border-line bg-surface-2 p-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-label font-bold text-brand-strong">
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <h4 className="truncate text-label font-semibold text-ink">
                      {seller.seller_name}
                    </h4>
                    <div className="mt-0.5 flex items-center gap-1.5 text-micro font-semibold">
                      <span className="text-brand-strong">
                        {formatCurrency(seller.total_sales)}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-line-strong" />
                      <span className="text-info">
                        {seller.active_contracts}{" "}
                        {t("analytics.contractsApproved")}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
        </div>
      </section>
    );
  }
);

SellerPerformance.displayName = "SellerPerformance";

SellerPerformance.propTypes = {
  sellersPerformance: PropTypes.array,
  sellerChartOptions: PropTypes.object.isRequired,
  monthFilter: PropTypes.string.isRequired,
  setMonthFilter: PropTypes.func.isRequired,
  rangeLabel: PropTypes.string,
  isLoading: PropTypes.bool,
  t: PropTypes.func.isRequired,
  formatCurrency: PropTypes.func.isRequired,
  monthOptions: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.string, label: PropTypes.string })
  ).isRequired,
};

export default SellerPerformance;
