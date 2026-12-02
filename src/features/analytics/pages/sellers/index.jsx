import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { ProjectSelect, Table, EmptyState } from "@/shared/ui";
import { formatCurrency } from "@/shared/utils/formatters";
import { analyticsApi } from "../../api";
import { useAnalyticsPeriod } from "../../hooks/useAnalyticsPeriod";
import PeriodSelect from "../../components/PeriodSelect";
import RankingLayout from "../../components/RankingLayout";

export default function SellersRankingPage() {
  const { t } = useLocale();
  const { period, setMode, step, applyCustomRange } = useAnalyticsPeriod(t);
  const [filterValue, setFilterValue] = useState("All");
  const [sellers, setSellers] = useState(null);
  const [loading, setLoading] = useState(true);

  const projectParams = useMemo(
    () => (filterValue !== "All" ? { project_id: filterValue } : {}),
    [filterValue]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    analyticsApi
      .getSellers({
        ...projectParams,
        start_date: period.startDate,
        end_date: period.endDate,
      })
      .then((data) => {
        if (!cancelled) setSellers(data || []);
      })
      .catch(() => {
        if (!cancelled) setSellers(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectParams, period.startDate, period.endDate]);

  const rows = useMemo(
    () =>
      [...(sellers || [])].sort(
        (a, b) => Number(b.total_sales || 0) - Number(a.total_sales || 0)
      ),
    [sellers]
  );

  return (
    <RankingLayout
      title={{
        text: t("analytics.rankingsSellersTitle"),
        backLabel: t("analytics.rankingsBack"),
      }}
      rangeLabel={period.label}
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
        aria-label={t("analytics.rankingsSellersTitle")}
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
                key: "seller_name",
                header: t("analytics.rankSellerColumn"),
                render: (row) => (
                  <span className="text-body font-semibold text-ink">
                    {row.seller_name}
                  </span>
                ),
              },
              {
                key: "total_sales",
                header: t("analytics.totalSales"),
                align: "right",
                render: (row) => (
                  <span className="text-body font-bold tabular-nums text-ink">
                    {formatCurrency(row.total_sales)}
                  </span>
                ),
              },
              {
                key: "active_contracts",
                header: t("analytics.rankContractsColumn"),
                align: "right",
                render: (row) => (
                  <span className="text-body tabular-nums text-ink-2">
                    {row.active_contracts}
                  </span>
                ),
              },
            ]}
            rows={rows.map((seller, index) => ({
              ...seller,
              rank: index + 1,
            }))}
            getRowKey={(row) => row.seller_id}
            empty={
              <EmptyState
                variant="no-results"
                title={t("analytics.rankEmptySellers")}
              />
            }
          />
        )}
      </section>
    </RankingLayout>
  );
}
