import { memo, useMemo } from "react";
import { Line } from "react-chartjs-2";
import PropTypes from "prop-types";
import { formatLargeNumber } from "@/shared/utils/formatters";
import ChartDataTable from "./ChartDataTable";
import { localizeMonth, monthOrder } from "./monthLabels";

const LINE_COLORS = {
  realBorder: "rgb(22, 163, 74)",
  realFillTop: "rgba(22, 163, 74, 0.22)",
  realFillBottom: "rgba(22, 163, 74, 0.02)",
  projected: "rgb(100, 116, 139)",
  grid: "rgba(156, 163, 175, 0.12)",
  tick: "rgba(71, 85, 105, 0.85)",
};

const RevenueTrendChart = memo(
  ({ trendData, rangeLabel, isLoading, t }) => {
    const sortedData = useMemo(
      () =>
        [...(trendData || [])].sort((a, b) => {
          return (monthOrder[a.label] ?? 99) - (monthOrder[b.label] ?? 99);
        }),
      [trendData]
    );

    const chartData = useMemo(
      () => ({
        labels: sortedData.map((point) => localizeMonth(point.label, t)),
        datasets: [
          {
            label: t("analytics.realData"),
            data: sortedData.map((point) => point.real),
            borderColor: LINE_COLORS.realBorder,
            borderWidth: 2,
            fill: "origin",
            tension: 0.35,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: LINE_COLORS.realBorder,
          },
          {
            label: t("analytics.projections"),
            data: sortedData.map((point) => point.projected),
            borderColor: LINE_COLORS.projected,
            borderWidth: 2,
            borderDash: [5, 5],
            fill: false,
            tension: 0.35,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointStyle: "circle",
            pointBorderColor: LINE_COLORS.projected,
            pointBackgroundColor: "rgba(255, 255, 255, 0.9)",
          },
        ],
      }),
      [sortedData, t]
    );

    const options = useMemo(
      () => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              usePointStyle: true,
              padding: 20,
              color: LINE_COLORS.tick,
              font: { family: "'Inter', sans-serif", size: 12 },
            },
          },
          tooltip: {
            backgroundColor: "rgba(17, 24, 39, 0.95)",
            padding: 12,
            cornerRadius: 12,
            titleColor: "#fff",
            bodyColor: "#cbd5e1",
            borderColor: "rgba(255,255,255,0.1)",
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: LINE_COLORS.tick, font: { family: "'Inter', sans-serif" } },
            border: { display: false },
          },
          y: {
            grid: { color: LINE_COLORS.grid },
            border: { display: false },
            ticks: {
              color: LINE_COLORS.tick,
              font: { family: "'Inter', sans-serif" },
              callback: (value) => formatLargeNumber(value),
            },
          },
        },
        interaction: { mode: "index", intersect: false },
      }),
      []
    );

    return (
      <section
        id="revenue-chart"
        role="region"
        aria-label={t("analytics.revenueTrend")}
        className="relative rounded-card border border-line bg-surface p-5 text-ink"
      >
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-title font-bold text-ink">
            {t("analytics.revenueTrend")}
          </h3>
          {rangeLabel && (
            <span className="text-micro font-medium text-ink-3">
              {rangeLabel}
            </span>
          )}
        </div>
        <p className="mb-3 text-label text-ink-3">
          {t("analytics.revenueTrendSubtitle")}
        </p>
        <div
          className="relative h-[300px] text-ink-2"
          role="img"
          aria-label={t("analytics.revenueTrend")}
        >
          {isLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-control bg-surface/60">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            </div>
          )}
          <Line data={chartData} options={options} />
        </div>
        <ChartDataTable
          caption={t("analytics.revenueTrend")}
          columns={[
            t("analytics.monthLabel"),
            t("analytics.realData"),
            t("analytics.projections"),
          ]}
          rows={sortedData.map((point) => [
            localizeMonth(point.label, t),
            formatLargeNumber(point.real),
            formatLargeNumber(point.projected),
          ])}
        />
      </section>
    );
  }
);

RevenueTrendChart.displayName = "RevenueTrendChart";

RevenueTrendChart.propTypes = {
  trendData: PropTypes.array,
  rangeLabel: PropTypes.string,
  isLoading: PropTypes.bool,
  t: PropTypes.func.isRequired,
};

export default RevenueTrendChart;
