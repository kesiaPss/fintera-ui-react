import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { Skeleton } from "@/shared/ui";
import { formatCurrency } from "@/shared/utils/formatters";

function EyeIcon({ off = false, className = "h-4 w-4" }) {
  if (off) {
    return (
      <svg
        className={className}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.88 9.88a3 3 0 104.24 4.24" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.73 5.08A10.43 10.43 0 0112 5c7 0 10 7 10 7a13.16 13.16 0 01-1.67 2.68" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6.61 6.61A13.526 13.526 0 002 12s3 7 10 7a9.74 9.74 0 005.39-1.61" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2 2l20 20" />
      </svg>
    );
  }
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M2.2 12C3.4 9.2 7 5 12 5s8.6 4.2 9.8 7c-1.2 2.8-4.8 7-9.8 7s-8.6-4.2-9.8-7z"
      />
      <circle cx="12" cy="12" r="3" strokeWidth={2} />
    </svg>
  );
}

EyeIcon.propTypes = {
  off: PropTypes.bool,
  className: PropTypes.string,
};

function SellerCommissionCard({
  summary,
  loading = false,
  hidden = true,
  onToggleHidden,
  year = new Date().getFullYear(),
}) {
  const { t } = useLocale();
  const pending = Number(summary?.pending || 0);
  const paid = Number(summary?.paid || 0);
  const progress = Number(summary?.progress || 0);
  const accumulated = summary?.accumulated;
  const pendingCount = summary?.pendingCount;

  return (
    <section
      aria-labelledby="seller-commission-title"
      className="motion-fade-up flex flex-col rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="seller-commission-title"
          className="text-title font-bold text-ink"
        >
          {t("sellerHome.commissionTitle")}
        </h2>
        <Link
          to="/vendedor/comisiones"
          className="text-label font-semibold text-brand hover:underline"
        >
          {t("sellerHome.commissionView")}
        </Link>
      </div>

      {loading ? (
        <div className="mt-4">
          <Skeleton rows={5} />
        </div>
      ) : (
        <>
          <dl className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-label text-ink-2">
                <span
                  className="h-2 w-2 rounded-full bg-warning-base"
                  aria-hidden="true"
                />
                {t("sellerHome.commissionPending")}
              </dt>
              <dd className="text-label font-bold tabular-nums text-warning">
                {formatCurrency(pending)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-1.5 text-label text-ink-2">
                <span
                  className="h-2 w-2 rounded-full bg-brand"
                  aria-hidden="true"
                />
                {t("sellerHome.commissionPaid")}
              </dt>
              <dd className="text-label font-bold tabular-nums text-brand-strong">
                {formatCurrency(paid)}
              </dd>
            </div>
          </dl>

          {pendingCount > 0 && (
            <p className="mt-1 text-micro text-ink-3">
              {t("sellerHome.commissionApproving", { count: pendingCount })}
            </p>
          )}

          <div
            role="progressbar"
            aria-label={t("sellerHome.commissionPaid")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-line"
          >
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-1.5 flex justify-between gap-2 text-micro text-ink-3">
            <span>
              {t("sellerHome.commissionPaidProgress", {
                percent: Math.round(progress),
              })}
            </span>
            <span>
              {t("sellerHome.commissionPendingProgress", {
                percent: 100 - Math.round(progress),
              })}
            </span>
          </div>

          <div className="mt-auto border-t border-line pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-micro font-bold uppercase tracking-wide text-ink-3">
                {t("sellerHome.commissionAccumulated", { year })}
              </p>
              <div className="flex items-center gap-2">
                <p className="text-body-lg font-bold tabular-nums text-ink">
                  {hidden
                    ? "L ••••••"
                    : accumulated === null || accumulated === undefined
                      ? "—"
                      : formatCurrency(accumulated)}
                </p>
                <button
                  type="button"
                  onClick={onToggleHidden}
                  aria-pressed={!hidden}
                  aria-label={
                    hidden
                      ? t("sellerHome.commissionShow")
                      : t("sellerHome.commissionHide")
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
                >
                  <EyeIcon off={hidden} />
                </button>
              </div>
            </div>
            {hidden && (
              <p className="mt-1 text-micro text-ink-3">
                {t("sellerHome.commissionHiddenHint")}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}

SellerCommissionCard.propTypes = {
  summary: PropTypes.shape({
    pending: PropTypes.number,
    paid: PropTypes.number,
    month: PropTypes.number,
    accumulated: PropTypes.number,
    pendingCount: PropTypes.number,
    progress: PropTypes.number,
  }),
  loading: PropTypes.bool,
  hidden: PropTypes.bool,
  onToggleHidden: PropTypes.func,
  year: PropTypes.number,
};

export default SellerCommissionCard;
