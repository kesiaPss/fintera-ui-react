import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Card, Skeleton } from "@/shared/ui";
import ChartDataTable from "./ChartDataTable";

const LISTED_PROJECTS = 4;

const GrowthByProject = memo(({ performance, t, isLoading = false }) => {
  const rows = useMemo(() => {
    const list = (Array.isArray(performance) ? performance : []).map(
      (item) => ({
        key: `project-${item.project_id ?? item.project_name}`,
        name: item.project_name,
        growth: Number.isFinite(Number(item.growth_percentage))
          ? Number(item.growth_percentage)
          : null,
        hasPrevious: item.has_previous_period !== false,
        currentAmount: Number(item.current_amount) || 0,
        previousAmount: Number(item.previous_amount) || 0,
        isAggregate: false,
      })
    );

    const comparable = list.filter((row) => row.hasPrevious);
    if (list.length <= LISTED_PROJECTS) return list;

    // Rank by growth, then fill the remaining slots with the largest projects
    // that have no previous window, so the card always lists four names plus
    // the aggregate once there are more than four projects.
    const ranked = [...comparable].sort((a, b) => b.growth - a.growth);
    const fillers = list
      .filter((row) => !row.hasPrevious)
      .sort((a, b) => b.currentAmount - a.currentAmount);
    const listed = [
      ...ranked.slice(0, LISTED_PROJECTS),
      ...fillers.slice(0, Math.max(0, LISTED_PROJECTS - ranked.length)),
    ];
    const rest = list.filter((row) => !listed.includes(row));
    const restComparable = rest.filter((row) => row.hasPrevious);
    const currentSum = restComparable.reduce(
      (acc, row) => acc + row.currentAmount,
      0
    );
    const previousSum = restComparable.reduce(
      (acc, row) => acc + row.previousAmount,
      0
    );
    const aggregateGrowth =
      previousSum > 0 ? ((currentSum - previousSum) / previousSum) * 100 : null;

    return [
      ...listed,
      {
        key: "aggregate",
        name: t("analytics.othersProjects", { count: rest.length }),
        growth: aggregateGrowth,
        hasPrevious: previousSum > 0,
        isAggregate: true,
      },
    ];
  }, [performance, t]);

  return (
    <div aria-label={t("analytics.growthTitle")} role="group">
      <Card
        title={t("analytics.growthTitle")}
        action={
          <span className="flex items-center gap-3">
            <span className="text-micro font-medium text-ink-3">
              {t("analytics.growthSubtitle")}
            </span>
            <Link
              to="/analytics/growth"
              className="text-label font-bold text-brand-strong hover:underline"
            >
              {t("analytics.viewAll")} <span aria-hidden="true">→</span>
            </Link>
          </span>
        }
        className="h-full"
        bodyClassName="flex flex-col gap-3 px-4 pb-4 pt-2"
      >
        {isLoading ? (
          <Skeleton rows={4} />
        ) : rows.length === 0 ? (
          <p className="text-body text-ink-3">
            {t("analytics.growthNoProjects")}
          </p>
        ) : (
          rows.map((row) => {
            const showGrowth = row.hasPrevious && row.growth !== null;
            return (
              <div key={row.key} className="flex items-center gap-2.5">
                <span
                  className={`w-40 shrink-0 truncate text-micro font-semibold ${
                    row.isAggregate ? "text-ink-3" : "text-ink-2"
                  }`}
                  title={row.name}
                >
                  {row.name}
                </span>
                <div
                  className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-[5px] bg-track"
                  aria-hidden="true"
                >
                  {showGrowth && (
                    <div
                      className={`h-full rounded-[5px] ${
                        row.isAggregate
                          ? row.growth < 0
                            ? "bg-danger/40"
                            : "bg-line-strong"
                          : row.growth < 0
                            ? "bg-danger"
                            : "bg-brand-mid"
                      }`}
                      style={{
                        width: `${Math.min(Math.abs(row.growth), 100)}%`,
                      }}
                    />
                  )}
                </div>
                <span
                  className={`w-16 shrink-0 text-right text-micro font-bold ${
                    !showGrowth || row.isAggregate
                      ? "text-ink-3"
                      : row.growth < 0
                        ? "text-danger"
                        : "text-brand-strong"
                  }`}
                >
                  {showGrowth
                    ? `${row.growth > 0 ? "+" : ""}${row.growth.toFixed(1)}%`
                    : t("analytics.noPrevious")}
                </span>
              </div>
            );
          })
        )}
        <ChartDataTable
          caption={t("analytics.growthTitle")}
          columns={[
            t("analytics.projectLabel"),
            t("analytics.growthAnalysis"),
          ]}
          rows={rows.map((row) => [
            row.name,
            row.hasPrevious && row.growth !== null
              ? `${row.growth > 0 ? "+" : ""}${row.growth.toFixed(1)}%`
              : t("analytics.noPrevious"),
          ])}
        />
      </Card>
    </div>
  );
});

GrowthByProject.displayName = "GrowthByProject";

GrowthByProject.propTypes = {
  performance: PropTypes.array,
  t: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
};

export default GrowthByProject;
