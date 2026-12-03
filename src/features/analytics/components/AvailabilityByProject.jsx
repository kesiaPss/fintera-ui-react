import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Skeleton } from "@/shared/ui";

const SEGMENTS = [
  { key: "available", labelKey: "analytics.available", color: "bg-surface-2" },
  { key: "reserved", labelKey: "analytics.reserved", color: "bg-warning" },
  { key: "sold", labelKey: "analytics.sold", color: "bg-brand" },
];

const LISTED_PROJECTS = 3;

const AvailabilityByProject = memo(({ distribution, todayLabel, t, isLoading = false }) => {
  const rows = useMemo(() => {
    const projects = Array.isArray(distribution?.projects)
      ? distribution.projects
      : null;
    if (!projects) return null;

    const toRow = (project, isAggregate) => {
      const total = Number(project.total) || 0;
      const sold = Number(project.financed || 0) + Number(project.fully_paid || 0);
      return {
        key: isAggregate ? "aggregate" : `project-${project.project_id}`,
        name: isAggregate
          ? t("analytics.othersProjects", { count: project.project_count })
          : project.project_name,
        available: Number(project.available) || 0,
        reserved: Number(project.reserved) || 0,
        sold,
        total,
        isAggregate: Boolean(isAggregate),
      };
    };

    const sorted = [...projects].sort(
      (a, b) => (Number(b.total) || 0) - (Number(a.total) || 0)
    );
    if (sorted.length <= LISTED_PROJECTS) {
      return sorted.map((project) => toRow(project, false));
    }
    const listed = sorted.slice(0, LISTED_PROJECTS).map((p) => toRow(p, false));
    const rest = sorted.slice(LISTED_PROJECTS);
    const aggregate = toRow(
      {
        project_count: rest.length,
        available: rest.reduce((acc, p) => acc + Number(p.available || 0), 0),
        reserved: rest.reduce((acc, p) => acc + Number(p.reserved || 0), 0),
        financed: rest.reduce((acc, p) => acc + Number(p.financed || 0), 0),
        fully_paid: rest.reduce((acc, p) => acc + Number(p.fully_paid || 0), 0),
        total: rest.reduce((acc, p) => acc + Number(p.total || 0), 0),
      },
      true
    );
    return [...listed, aggregate];
  }, [distribution, t]);

  const global = useMemo(() => {
    if (!distribution) return null;
    const total = Number(distribution.total_lots) || 0;
    if (total <= 0) return null;
    const sold =
      Number(distribution.financed || 0) + Number(distribution.fully_paid || 0);
    const occupied = Number(distribution.reserved || 0) + sold;
    return {
      total,
      soldPercent: Math.round((occupied / total) * 100),
      projectCount: Array.isArray(distribution.projects)
        ? distribution.projects.length
        : null,
    };
  }, [distribution]);

  if (isLoading || !distribution) {
    return (
      <section
        role="region"
        aria-label={t("analytics.availabilityTitle")}
        className="card-hover rounded-card border border-line bg-surface p-5 hover:border-line-strong"
      >
        <h3 className="text-title font-bold text-ink">
          {t("analytics.availabilityTitle")}
        </h3>
        <div className="mt-4">
          <Skeleton rows={10} />
        </div>
      </section>
    );
  }

  return (
    <section
      role="region"
      aria-label={t("analytics.availabilityTitle")}
      className="card-hover rounded-card border border-line bg-surface p-5 hover:border-line-strong"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-title font-bold text-ink">
          {t("analytics.availabilityTitle")}
        </h3>
        <span className="flex items-center gap-3">
          {global && (
            <span className="text-micro font-bold text-brand-strong">
              {t("analytics.availabilityOccupancy", {
                percent: global.soldPercent,
              })}
            </span>
          )}
          <Link
            to="/projects"
            className="text-label font-bold text-brand-strong hover:underline"
          >
            {t("analytics.viewAll")} <span aria-hidden="true">→</span>
          </Link>
        </span>
      </div>
      <p className="mt-0.5 text-label text-ink-3">
        {global
          ? t("analytics.availabilityCaption", {
              lots: global.total,
              projects: global.projectCount ?? "—",
            })
          : todayLabel}
      </p>

      {rows ? (
        <ul className="mt-4 flex flex-col gap-3">
          {rows.map((row) => (
            <li key={row.key}>
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`min-w-0 truncate text-label font-semibold ${
                    row.isAggregate ? "text-ink-3" : "text-ink"
                  }`}
                  title={row.name}
                >
                  {row.name}
                </span>
                <span className="shrink-0 text-micro font-bold text-brand-strong">
                  {t("analytics.lotsFree", { count: row.available })}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-2"
              >
                {row.total > 0 && (
                  <>
                    <div
                      className="h-full bg-line-strong"
                      style={{ width: `${(row.available / row.total) * 100}%` }}
                    />
                    <div
                      className="h-full bg-warning"
                      style={{ width: `${(row.reserved / row.total) * 100}%` }}
                    />
                    <div
                      className="h-full bg-brand"
                      style={{ width: `${(row.sold / row.total) * 100}%` }}
                    />
                  </>
                )}
              </div>
              <p className="mt-1 text-micro font-medium text-ink-3">
                {t("analytics.availabilityRowCaption", {
                  available: row.available,
                  reserved: row.reserved,
                  sold: row.sold,
                  total: row.total,
                })}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-4 flex flex-col gap-3" aria-label={t("analytics.availabilityTitle")}>
          {SEGMENTS.map((segment) => (
            <li key={segment.key} className="flex items-center justify-between">
              <span className="text-label font-medium text-ink-2">
                {t(segment.labelKey)}
              </span>
              <span className="text-label font-bold tabular-nums text-ink">
                {Number(distribution[segment.key]) || 0}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center gap-3 border-t border-line pt-3">
        {[
          { labelKey: "analytics.available", color: "bg-line-strong" },
          { labelKey: "analytics.reserved", color: "bg-warning" },
          { labelKey: "analytics.sold", color: "bg-brand" },
        ].map((item) => (
          <span key={item.labelKey} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${item.color}`}
            />
            <span className="text-micro font-medium text-ink-3">
              {t(item.labelKey)}
            </span>
          </span>
        ))}
      </div>
    </section>
  );
});

AvailabilityByProject.displayName = "AvailabilityByProject";

AvailabilityByProject.propTypes = {
  distribution: PropTypes.object,
  todayLabel: PropTypes.string,
  t: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
};

export default AvailabilityByProject;
