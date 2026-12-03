import { memo, useMemo } from "react";
import PropTypes from "prop-types";
import { Skeleton } from "@/shared/ui";

const CATEGORY_META = [
  { key: "down_payment", labelKey: "analytics.mixDownPayment", color: "bg-brand" },
  {
    key: "installments",
    labelKey: "analytics.mixInstallments",
    color: "bg-brand-light",
  },
  {
    key: "late_interest",
    labelKey: "analytics.mixLateInterest",
    color: "bg-warning-base",
  },
  { key: "other", labelKey: "analytics.mixOther", color: "bg-line-strong" },
];

const IncomeMixCard = memo(({ incomeMix, total, rangeLabel, t, formatCurrency, isLoading = false }) => {
  const categories = useMemo(() => {
    if (!incomeMix) return null;
    const values = CATEGORY_META.map((meta) => ({
      ...meta,
      amount: Number(incomeMix[meta.key] ?? 0),
    }));
    const sum = values.reduce((acc, item) => acc + item.amount, 0);
    if (sum <= 0) return { values: values.map((v) => ({ ...v, share: 0 })), sum: 0 };
    return {
      values: values.map((v) => ({
        ...v,
        share: (v.amount / sum) * 100,
      })),
      sum,
    };
  }, [incomeMix]);

  const insight = useMemo(() => {
    if (!categories || categories.sum <= 0) return null;
    const sorted = [...categories.values].sort((a, b) => b.share - a.share);
    const topTwoShare = sorted[0].share + sorted[1].share;
    const interest = categories.values.find((v) => v.key === "late_interest");
    return t("analytics.mixInsight", {
      share: topTwoShare.toFixed(1),
      interestShare: interest ? interest.share.toFixed(1) : "0.0",
    });
  }, [categories, t]);

  if (isLoading) {
    return (
      <section
        role="region"
        aria-label={t("analytics.incomeMixTitle")}
        className="card-hover rounded-card border border-line bg-surface p-5 hover:border-line-strong"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-title font-bold text-ink">
            {t("analytics.incomeMixTitle")}
          </h3>
          {rangeLabel && (
            <span className="text-micro font-medium text-ink-3">
              {rangeLabel}
            </span>
          )}
        </div>
        <div className="mt-4">
          <Skeleton rows={10} />
        </div>
      </section>
    );
  }

  if (!categories) {
    return (
      <section
        role="region"
        aria-label={t("analytics.incomeMixTitle")}
        className="card-hover rounded-card border border-line bg-surface p-5 hover:border-line-strong"
      >
        <h3 className="text-title font-bold text-ink">
          {t("analytics.incomeMixTitle")}
        </h3>
        <p className="mt-6 text-body text-ink-3">
          {t("analytics.incomeMixUnavailable")}
        </p>
      </section>
    );
  }

  return (
    <section
      role="region"
      aria-label={t("analytics.incomeMixTitle")}
      className="card-hover rounded-card border border-line bg-surface p-5 hover:border-line-strong"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-title font-bold text-ink">
          {t("analytics.incomeMixTitle")}
        </h3>
        {rangeLabel && (
          <span className="text-micro font-medium text-ink-3">{rangeLabel}</span>
        )}
      </div>
      <p className="mt-0.5 text-label text-ink-3">
        {t("analytics.incomeMixSubtitle", { range: rangeLabel || "" })}
      </p>

      <p className="mt-4 text-page font-bold tabular-nums text-ink">
        {formatCurrency(total ?? categories.sum)}
      </p>

      <div
        aria-hidden="true"
        className="mt-3 flex h-7 w-full overflow-hidden rounded-lg bg-surface-2"
      >
        {categories.values.map((item) => (
          <div
            key={item.key}
            className={`h-full ${item.color}`}
            style={{ width: `${item.share}%` }}
          />
        ))}
      </div>

      <ul className="mt-4 flex flex-col gap-2.5">
        {categories.values.map((item) => (
          <li key={item.key} className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.color}`}
            />
            <span className="min-w-0 flex-1 truncate text-label font-medium text-ink-2">
              {t(item.labelKey)}
            </span>
            <span className="shrink-0 text-label font-bold tabular-nums text-ink">
              {formatCurrency(item.amount)}
            </span>
            <span className="w-12 shrink-0 text-right text-micro font-semibold tabular-nums text-ink-3">
              {item.share.toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>

      {insight && (
        <p className="mt-4 rounded-lg bg-surface-2 px-3 py-2.5 text-micro font-medium text-ink-2">
          {insight}
        </p>
      )}
    </section>
  );
});

IncomeMixCard.displayName = "IncomeMixCard";

IncomeMixCard.propTypes = {
  incomeMix: PropTypes.shape({
    down_payment: PropTypes.number,
    installments: PropTypes.number,
    late_interest: PropTypes.number,
    other: PropTypes.number,
  }),
  total: PropTypes.number,
  rangeLabel: PropTypes.string,
  t: PropTypes.func.isRequired,
  formatCurrency: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
};

export default IncomeMixCard;
