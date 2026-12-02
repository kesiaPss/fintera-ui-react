import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { ProjectSelect, Table, EmptyState } from "@/shared/ui";
import { formatCurrency } from "@/shared/utils/formatters";
import { analyticsApi } from "../../api";
import { useAnalyticsPeriod } from "../../hooks/useAnalyticsPeriod";
import PeriodSelect from "../../components/PeriodSelect";
import RankingLayout from "../../components/RankingLayout";

export default function GrowthRankingPage() {
  const { t } = useLocale();
  const { period, setMode, step, applyCustomRange } = useAnalyticsPeriod(t);
  const [filterValue, setFilterValue] = useState("All");
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);

  const projectParams = useMemo(
    () => (filterValue !== "All" ? { project_id: filterValue } : {}),
    [filterValue]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    analyticsApi
      .getPerformance({
        ...projectParams,
        start_date: period.startDate,
        end_date: period.endDate,
      })
      .then((data) => {
        if (!cancelled) setPerformance(data || []);
      })
      .catch(() => {
        if (!cancelled) setPerformance(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectParams, period.startDate, period.endDate]);

  const rows = useMemo(() => {
    const list = Array.isArray(performance) ? performance : [];
    return [...list]
      .map((item) => ({
        ...item,
        growth:
          item.has_previous_period !== false &&
          Number.isFinite(Number(item.growth_percentage))
            ? Number(item.growth_percentage)
            : null,
      }))
      .sort((a, b) => (b.growth ?? -Infinity) - (a.growth ?? -Infinity));
  }, [performance]);

  return (
    <RankingLayout
      title={{
        text: t("analytics.rankingsGrowthTitle"),
        backLabel: t("analytics.rankingsBack"),
      }}
      rangeLabel={t("analytics.comparedWith", {
        range: period.label,
        prev: period.prevLabel,
      })}
      filters={
        <>
          <ProjectSelect
            value={filterValue}
            onChange={(val) => setFilterValue(val)}
            allLabel={t("common.all")}
            ariaLabel={t("analytics.allProjects")}
          />
          <PeriodSelect
            period={period}
            setMode={setMode}
            step={step}
            applyCustomRange={applyCustomRange}
          />
        </>
      }
    >
      <section
        aria-label={t("analytics.rankingsGrowthTitle")}
        className="rounded-card border border-line bg-surface p-5"
      >
        {loading ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-control bg-surface-2" />
            ))}
          </div>
        ) : (
          <Table
            columns={[
              {
                key: "rank",
                header: "#",
                render: (row) => (
                  <span className="text-label font-bold text-ink-3">
                    {row.rank}
                  </span>
                ),
              },
              {
                key: "project_name",
                header: t("analytics.projectLabel"),
                render: (row) => (
                  <Link
                    to={`/projects/${row.project_id}`}
                    className="text-body font-semibold text-ink hover:text-brand-strong hover:underline"
                  >
                    {row.project_name}
                  </Link>
                ),
              },
              {
                key: "current_amount",
                header: t("analytics.totalSales"),
                align: "right",
                render: (row) => (
                  <span className="text-body font-bold tabular-nums text-ink">
                    {formatCurrency(row.current_amount)}
                  </span>
                ),
              },
              {
                key: "growth",
                header: t("analytics.rankGrowthColumn"),
                align: "right",
                render: (row) =>
                  row.growth === null ? (
                    <span className="text-micro font-medium text-ink-3">
                      {t("analytics.noPrevious")}
                    </span>
                  ) : (
                    <span
                      className={`text-body font-bold tabular-nums ${
                        row.growth < 0 ? "text-danger" : "text-brand-strong"
                      }`}
                    >
                      {row.growth > 0 ? "+" : ""}
                      {row.growth.toFixed(1)}%
                    </span>
                  ),
              },
            ]}
            rows={rows.map((row, index) => ({ ...row, rank: index + 1 }))}
            getRowKey={(row) => String(row.project_id ?? row.project_name)}
            empty={
              <EmptyState
                variant="no-results"
                title={t("analytics.rankEmptyGrowth")}
              />
            }
          />
        )}
      </section>
    </RankingLayout>
  );
}
