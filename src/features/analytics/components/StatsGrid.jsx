import { memo } from "react";
import PropTypes from "prop-types";
import { Skeleton } from "@/shared/ui";

const StatsGrid = memo(({ stats, t, compareLabel, isLoading = false }) => {
  return (
    <section
      id="analytics-stats"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {stats.map((stat) => {
        const isNegative = String(stat.change || "").startsWith("-");
        return (
          <div
            key={stat.label}
            className="card-hover rounded-xl border border-line bg-surface p-3.5 hover:border-line-strong"
          >
            {isLoading ? (
              <Skeleton rows={3} />
            ) : (
              <>
                <p className="text-micro font-bold uppercase tracking-wide text-ink-3">
                  {stat.label}
                </p>
                <p className="mt-1.5 text-[22px] font-bold leading-tight tabular-nums text-ink">
                  {stat.value}
                </p>
                {stat.change ? (
                  <p className="mt-1 text-micro font-semibold">
                    <span
                      className={isNegative ? "text-danger" : "text-brand"}
                    >
                      {stat.change}
                    </span>{" "}
                    <span className="font-medium text-ink-3">
                      {stat.compareLabel || compareLabel}
                    </span>
                  </p>
                ) : stat.caption ? (
                  <p className="mt-1 text-micro font-medium text-ink-3">
                    {stat.caption}
                  </p>
                ) : (
                  <p className="mt-1 text-micro font-medium text-ink-3">
                    {t("analytics.noPrevious")}
                  </p>
                )}
              </>
            )}
          </div>
        );
      })}
    </section>
  );
});

StatsGrid.displayName = "StatsGrid";

StatsGrid.propTypes = {
  stats: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      change: PropTypes.string,
      compareLabel: PropTypes.string,
      caption: PropTypes.string,
    })
  ).isRequired,
  t: PropTypes.func.isRequired,
  compareLabel: PropTypes.string,
  isLoading: PropTypes.bool,
};

export default StatsGrid;
