import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Skeleton } from "@/shared/ui";

const BUCKETS = [
  {
    key: "days_30",
    labelKey: "analytics.moraBucket30",
    color: "bg-warning-base",
  },
  {
    key: "days_60",
    labelKey: "analytics.moraBucket60",
    color: "bg-orange-strong",
  },
  {
    key: "days_90_plus",
    labelKey: "analytics.moraBucket90Plus",
    color: "bg-danger",
  },
];

const MoraCard = memo(
  ({
    amount,
    installments,
    clients,
    aging,
    previousMonthTotal,
    topClients,
    compareLabel,
    t,
    formatCurrency,
    isLoading = false,
  }) => {
    const buckets = useMemo(() => {
      if (!aging) return null;
      const values = BUCKETS.map((bucket) => ({
        ...bucket,
        amount: Number(aging[bucket.key]?.amount ?? 0),
        installments: Number(aging[bucket.key]?.installments ?? 0),
        clients: Number(aging[bucket.key]?.clients ?? 0),
      }));
      const sum = values.reduce((acc, item) => acc + item.amount, 0);
      return {
        values: values.map((item) => ({
          ...item,
          share: sum > 0 ? (item.amount / sum) * 100 : 0,
        })),
        sum,
      };
    }, [aging]);

    const momChange = useMemo(() => {
      const prev = Number(previousMonthTotal);
      const current = Number(amount);
      if (!Number.isFinite(prev) || !Number.isFinite(current) || prev <= 0) {
        return null;
      }
      const value = ((current - prev) / prev) * 100;
      return `${value > 0 ? "+" : ""}${value.toFixed(0)}%`;
    }, [amount, previousMonthTotal]);

    const ninetyDayChange = useMemo(() => {
      if (!aging) return null;
      const prev = Number(aging.days_90_plus?.previous_amount);
      const current = Number(aging.days_90_plus?.amount);
      if (!Number.isFinite(prev) || !Number.isFinite(current) || prev <= 0) {
        return null;
      }
      const value = ((current - prev) / prev) * 100;
      if (Math.abs(value) < 0.5) return null;
      return {
        direction: value > 0 ? "up" : "down",
        percent: Math.abs(value).toFixed(0),
      };
    }, [aging]);

    if (isLoading) {
      return (
        <section
          aria-label={t("analytics.moraTitle")}
          className="card-hover flex h-full flex-col gap-3.5 rounded-xl border border-danger-border bg-danger-faint p-[18px]"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-body font-bold text-danger-strong">
                {t("analytics.moraTitle")}
              </h3>
              <span className="inline-flex h-4 w-fit items-center rounded-[4px] border border-danger-border bg-surface px-[5px] text-[8px] font-bold uppercase leading-none tracking-wide text-warning">
                {t("analytics.snapshotMarker")}
              </span>
            </div>
          </div>
          <Skeleton rows={10} />
        </section>
      );
    }

    return (
      <section
        aria-label={t("analytics.moraTitle")}
        className="card-hover flex h-full flex-col gap-3.5 rounded-xl border border-danger-border bg-danger-faint p-[18px]"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            <h3 className="text-body font-bold text-danger-strong">
              {t("analytics.moraTitle")}
            </h3>
            <span className="inline-flex h-4 w-fit items-center rounded-[4px] border border-danger-border bg-surface px-[5px] text-[8px] font-bold uppercase leading-none tracking-wide text-warning">
              {t("analytics.snapshotMarker")}
            </span>
          </div>
          <Link
            to="/payments?status=overdue"
            className="shrink-0 text-micro font-bold text-danger hover:underline"
          >
            {t("analytics.viewCollections")} <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="flex flex-col gap-px">
          <p className="text-display font-bold tabular-nums text-danger">
            {formatCurrency(amount ?? 0)}
          </p>
          <div className="flex flex-col gap-px">
            {installments != null ? (
              <span className="text-micro font-semibold text-danger-strong">
                {t("analytics.moraInstallmentsMeta", { count: installments })}
              </span>
            ) : (
              <span className="text-micro font-medium text-danger-strong">
                {t("analytics.moraCaptionNeutral")}
              </span>
            )}
            {clients != null && (
              <span className="text-[10px] font-medium text-warning">
                {t("analytics.moraClientsMeta", { count: clients })}
              </span>
            )}
          </div>
        </div>

        {buckets && buckets.sum > 0 && (
          <>
            <div
              aria-hidden="true"
              className="flex h-3 w-full gap-[3px] overflow-hidden rounded-md"
            >
              {buckets.values
                .filter((bucket) => bucket.amount > 0)
                .map((bucket) => (
                  <div
                    key={bucket.key}
                    className={`h-full ${bucket.color}`}
                    style={{ flexGrow: bucket.amount, flexBasis: 0 }}
                  />
                ))}
            </div>

            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {buckets.values.map((bucket) => (
                <li
                  key={bucket.key}
                  className="flex flex-col gap-1.5 rounded-control border border-danger-border bg-surface p-3"
                >
                  <p className="flex items-center gap-1.5 text-micro font-semibold text-danger-deep">
                    <span
                      aria-hidden="true"
                      className={`h-[7px] w-[7px] rounded-full ${bucket.color}`}
                    />
                    {t(bucket.labelKey)}
                  </p>
                  <p className="text-xl font-bold tabular-nums text-danger">
                    {formatCurrency(bucket.amount)}
                  </p>
                  <p className="text-[10px] font-medium leading-[14px] text-warning">
                    {t("analytics.moraBucketCaption", {
                      share: bucket.share.toFixed(0),
                      installments: bucket.installments,
                    })}
                  </p>
                  <div
                    aria-hidden="true"
                    className="h-1.5 w-full overflow-hidden rounded-[3px] bg-danger-soft"
                  >
                    <div
                      className={`h-full rounded-[3px] ${bucket.color}`}
                      style={{ width: `${bucket.share}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>

            {topClients && Number(topClients.count) > 0 && (
              <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2">
                <p className="text-micro font-semibold text-danger-strong">
                  {t("analytics.moraConcentration", {
                    count: topClients.count,
                    share: Number(topClients.share).toFixed(0),
                  })}
                </p>
                <Link
                  to="/users"
                  className="shrink-0 text-micro font-bold text-danger hover:underline"
                >
                  {t("analytics.viewClients")}{" "}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            )}
          </>
        )}

        {(momChange || ninetyDayChange) && (
          <p className="text-[10px] font-medium text-warning">
            {momChange && (
              <span>
                <span>{momChange}</span>{" "}
                {t("analytics.vsPrevMonth", { label: compareLabel || "" })}
              </span>
            )}
            {momChange && ninetyDayChange && (
              <span aria-hidden="true"> · </span>
            )}
            {ninetyDayChange && (
              <span>
                {t(
                  ninetyDayChange.direction === "up"
                    ? "analytics.mora90Grew"
                    : "analytics.mora90Fell",
                  { percent: ninetyDayChange.percent }
                )}
              </span>
            )}
          </p>
        )}
      </section>
    );
  }
);

MoraCard.displayName = "MoraCard";

MoraCard.propTypes = {
  amount: PropTypes.number,
  installments: PropTypes.number,
  clients: PropTypes.number,
  aging: PropTypes.object,
  previousMonthTotal: PropTypes.number,
  topClients: PropTypes.shape({
    count: PropTypes.number,
    share: PropTypes.number,
  }),
  compareLabel: PropTypes.string,
  t: PropTypes.func.isRequired,
  formatCurrency: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
};

export default MoraCard;
