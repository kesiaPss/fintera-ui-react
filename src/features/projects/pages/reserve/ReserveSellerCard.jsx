import PropTypes from "prop-types";
import { useLocale } from "@/contexts/LocaleContext";
import { sellerName } from "../../../seller/utils/assignment";
import { Chip } from "@/shared/ui";

const sellerInitials = (seller) => {
  const name = seller ? sellerName(seller) : "";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return initials || "A";
};

function ReserveSellerCard({ seller, isSeller = false, showLabel = true }) {
  const { t } = useLocale();
  const label = seller ? sellerName(seller) : "";
  const hint = isSeller
    ? t("reservations.sellerWizard.sellerSelfHint")
    : seller
      ? t("reservations.sellerWizard.sellerFollowUp")
      : t("sellerAssignments.automaticSellerHint");

  return (
    <div className="flex flex-col gap-2">
      {showLabel && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.6px] text-ink-3">
            {t("sellerAssignments.assignedSeller")}
          </p>
          {isSeller && <Chip tone="success">{t("reservations.sellerWizard.sellerMe")}</Chip>}
        </div>
      )}

      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-info-soft text-micro font-bold text-info"
        >
          {sellerInitials(seller)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-label font-bold text-ink">
            {label || t("sellerAssignments.automaticSeller")}
          </p>
          <p className="text-micro font-medium text-ink-3">{hint}</p>
        </div>
      </div>

      {isSeller && (
        <p className="text-micro font-medium text-ink-3">
          {t("reservations.sellerWizard.sellerAdminHint")}
        </p>
      )}
    </div>
  );
}

ReserveSellerCard.propTypes = {
  seller: PropTypes.object,
  isSeller: PropTypes.bool,
  showLabel: PropTypes.bool,
};

export default ReserveSellerCard;
