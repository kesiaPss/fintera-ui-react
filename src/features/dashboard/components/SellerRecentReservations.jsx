import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { Chip, EmptyState, Skeleton } from "@/shared/ui";
import { formatCurrency, formatDate } from "@/shared/utils/formatters";
import {
  reservationAmount,
  reservationClientName,
  reservationDate,
  reservationLotProject,
  reservationStatus,
  reservationStatusTone,
  reservationStatusTranslationKey,
} from "@/features/seller/utils/referral";
import OriginChip from "@/features/seller/components/OriginChip";

function SellerRecentReservations({ rows = [], loading = false }) {
  const { t } = useLocale();

  return (
    <section
      aria-labelledby="seller-recent-title"
      className="motion-fade-up rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="seller-recent-title"
          className="text-title font-bold text-ink"
        >
          {t("sellerHome.recentTitle")}
        </h2>
        <Link
          to="/vendedor/comisiones"
          className="text-label font-semibold text-brand hover:underline"
        >
          {t("sellerHome.recentView")}
        </Link>
      </div>

      {loading ? (
        <div className="mt-4">
          <Skeleton rows={4} />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-4"
          title={t("sellerHome.recentEmptyTitle")}
          description={t("sellerHome.recentEmptyDescription")}
        />
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-micro font-bold uppercase tracking-wide text-ink-3">
                <th scope="col" className="py-2 pr-3">
                  {t("sellerHome.columnsClient")}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t("sellerHome.columnsLot")}
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {t("sellerHome.columnsAmount")}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t("sellerHome.columnsOrigin")}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t("sellerHome.columnsStatus")}
                </th>
                <th scope="col" className="py-2 pl-3 text-right">
                  {t("sellerHome.columnsDate")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const statusKey = reservationStatusTranslationKey(row);
                const status = reservationStatus(row);
                return (
                  <tr
                    key={`${reservationClientName(row)}-${index}`}
                    className="border-b border-line last:border-0"
                  >
                    <td className="py-2.5 pr-3 text-label font-semibold text-ink">
                      {reservationClientName(row) || t("common.notAvailable")}
                    </td>
                    <td className="px-3 py-2.5 text-label text-ink-2">
                      {reservationLotProject(row) || t("common.notAvailable")}
                    </td>
                    <td className="px-3 py-2.5 text-right text-label font-semibold tabular-nums text-ink">
                      {formatCurrency(reservationAmount(row))}
                    </td>
                    <td className="px-3 py-2.5">
                      <OriginChip origin={row.origin} />
                    </td>
                    <td className="px-3 py-2.5">
                      {status ? (
                        <Chip tone={reservationStatusTone(row)}>
                          {statusKey ? t(statusKey) : status}
                        </Chip>
                      ) : (
                        <span className="text-ink-3">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-micro text-ink-3">
                      {formatDate(reservationDate(row))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-micro text-ink-3">
        {t("sellerHome.recentFootnote")}
      </p>
    </section>
  );
}

SellerRecentReservations.propTypes = {
  rows: PropTypes.arrayOf(PropTypes.object),
  loading: PropTypes.bool,
};

export default SellerRecentReservations;
