import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { Button, Chip, EmptyState, Skeleton } from "@/shared/ui";
import { formatDate, money } from "@/features/seller/utils/format";

const STATUS = {
  today: { tone: "warning", key: "sellerHome.statusToday" },
  overdue: { tone: "danger", key: "sellerHome.statusOverdue" },
  in_review: { tone: "info", key: "sellerHome.statusInReview" },
};

function RegisterIcon({ className = "h-3.5 w-3.5" }) {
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
        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
      />
    </svg>
  );
}

function WhatsAppIcon({ className = "h-3.5 w-3.5" }) {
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
        d="M8 10h.01M12 10h.01M16 10h.01M21 12a9 9 0 01-13.1 8L3 21l1-4.9A9 9 0 1121 12z"
      />
    </svg>
  );
}

function initials(name) {
  return String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function SellerDayList({
  rows = [],
  loading = false,
  onRegister,
  onWhatsApp,
}) {
  const { t } = useLocale();
  const pending = rows.filter((row) => row.status !== "in_review").length;

  return (
    <section
      aria-labelledby="seller-day-title"
      className="motion-fade-up rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2
            id="seller-day-title"
            className="text-title font-bold text-ink"
          >
            {t("sellerHome.dayTitle")}
          </h2>
          <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-micro font-bold text-brand-strong">
            {pending === 1
              ? t("sellerHome.dayPendingOne")
              : t("sellerHome.dayPendingMany", { count: pending })}
          </span>
        </div>
        <Link
          to="/vendedor/cobros"
          className="shrink-0 text-label font-semibold text-brand hover:underline"
        >
          {t("sellerHome.dayView")}
        </Link>
      </div>

      {loading ? (
        <div className="mt-4">
          <Skeleton rows={4} />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-4"
          title={t("sellerHome.dayEmptyTitle")}
          description={t("sellerHome.dayEmptyDescription")}
        />
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {rows.map((row) => {
            const status = STATUS[row.status] || STATUS.today;
            const label = [row.lotName, row.projectName]
              .filter(Boolean)
              .join(" · ");
            return (
              <li
                key={row.key}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex w-full items-center gap-2 sm:w-[104px] sm:flex-col sm:items-start">
                  <Chip tone={status.tone}>{t(status.key)}</Chip>
                  <span className="text-micro text-ink-3">
                    {row.status === "overdue"
                      ? row.overdueDays <= 1
                        ? t("sellerHome.overdueOneDay")
                        : t("sellerHome.overdueAgo", { time: row.overdueDays })
                      : row.dueTime || formatDate(row.dueDate)}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-info-soft text-micro font-bold text-info"
                    aria-hidden="true"
                  >
                    {initials(row.clientName) || "?"}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-label font-semibold text-ink">
                      {row.clientName || t("seller.unnamedClient")}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-micro text-ink-3">
                        {[row.installmentLabel, label]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {row.lateFee > 0 && (
                        <span className="shrink-0 whitespace-nowrap rounded bg-danger-soft px-1 py-0.5 text-[10px] font-bold text-danger">
                          {t("sellerHome.mora", {
                            amount: money(row.lateFee),
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="shrink-0 text-label font-bold tabular-nums text-ink sm:w-28 sm:text-right">
                  {money(row.amount)}
                </p>

                {row.status === "in_review" ? (
                  <p className="text-micro font-medium text-info sm:w-[190px]">
                    {t("sellerHome.inReviewNote")}
                  </p>
                ) : (
                  <div className="flex shrink-0 gap-2">
                    <Button
                      size="sm"
                      onClick={() => onRegister?.(row)}
                      disabled={!row.paymentId}
                    >
                      <RegisterIcon />
                      {t("sellerHome.register")}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onWhatsApp?.(row)}
                    >
                      <WhatsAppIcon />
                      {t("sellerHome.whatsapp")}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-3 text-micro text-ink-3">{t("sellerHome.dayFootnote")}</p>
    </section>
  );
}

SellerDayList.propTypes = {
  rows: PropTypes.arrayOf(PropTypes.object),
  loading: PropTypes.bool,
  onRegister: PropTypes.func,
  onWhatsApp: PropTypes.func,
};

export default SellerDayList;
