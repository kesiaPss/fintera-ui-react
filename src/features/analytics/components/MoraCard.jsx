import { memo, useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";

const BUCKETS = [
  { key: "days_30", labelKey: "analytics.moraBucket30", color: "bg-warning" },
  { key: "days_60", labelKey: "analytics.moraBucket60", color: "bg-danger" },
  {
    key: "days_90_plus",
    labelKey: "analytics.moraBucket90Plus",
    color: "bg-danger-strong",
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
      return { values, sum };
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

    return (
      <section
        aria-label={t("analytics.moraTitle")}
        className="flex h-full flex-col rounded-xl border border-danger/30 bg-danger-soft/50 p-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-label font-bold text-danger">
            {t("analytics.moraTitle")}
          </h3>
          <span className="rounded-full bg-danger/10 px-2 py-0.5 text-micro font-bold uppercase tracking-wide text-danger">
            {t("analytics.snapshotMarker")}
          </span>
        </div>
        <p className="mt-1 text-page font-bold tabular-nums text-danger">
          {formatCurrency(amount ?? 0)}
        </p>
        <p className="mt-1 text-micro font-medium text-danger">
          {installments != null && clients != null
            ? t("analytics.moraBreakdown", { installments, clients })
            : t("analytics.moraCaptionNeutral")}
        </p>

        {buckets && buckets.sum > 0 ? (
          <>
            <div
              aria-hidden="true"
              className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-danger/10"
            >
              {buckets.values.map((bucket) => (
                <div
                  key={bucket.key}
                  className={`h-full ${bucket.color}`}
                  style={{
                    width: `${(bucket.amount / buckets.sum) * 100}%`,
                  }}
                />
              ))}
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {buckets.values.map((bucket) => (
                <li
                  key={bucket.key}
                  className="rounded-control bg-danger/5 p-2.5"
                >
                  <p className="flex items-center gap-1.5 text-micro font-bold text-danger">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${bucket.color}`}
                    />
                    {t(bucket.labelKey)}
                  </p>
                  <p className="mt-1 text-body font-bold tabular-nums text-danger">
                    {formatCurrency(bucket.amount)}
                  </p>
                  <p className="text-micro font-medium text-danger/80">
                    {t("analytics.moraBucketCaption", {
                      share: ((bucket.amount / buckets.sum) * 100).toFixed(0),
                      installments: bucket.installments,
                    })}
                  </p>
                </li>
              ))}
            </ul>
            {topClients && Number(topClients.count) > 0 && (
              <p className="mt-3 text-micro font-semibold text-danger">
                {t("analytics.moraConcentration", {
                  count: topClients.count,
                  share: Number(topClients.share).toFixed(0),
                })}
              </p>
            )}
          </>
        ) : (
          momChange && (
            <p className="mt-2 text-micro font-bold text-danger">
              {momChange}{" "}
              <span className="font-medium">{compareLabel}</span>
            </p>
          )
        )}

        {buckets && buckets.sum > 0 && momChange && (
          <p className="mt-2 text-micro font-bold text-danger">
            {momChange}{" "}
            <span className="font-medium">
              {t("analytics.vsPrevMonth", { label: compareLabel || "" })}
            </span>
          </p>
        )}

        <Link
          to="/payments?status=overdue"
          className="mt-auto inline-flex w-fit items-center gap-1 pt-3 text-label font-bold text-danger hover:underline"
        >
          <span>{t("analytics.viewCollections")}</span>
          <span aria-hidden="true">→</span>
        </Link>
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
};

export default MoraCard;
