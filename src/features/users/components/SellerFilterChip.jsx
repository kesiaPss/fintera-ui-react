import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/contexts/LocaleContext";

// The active seller filter. It reads as a chip but behaves as a filter: the x
// removes it, so the admin gets back to the unfiltered client book.
function SellerFilterChip({ name, onRemove }) {
  const { t } = useLocale();

  return (
    <span className="inline-flex h-8 max-w-full items-center gap-1 rounded-chip bg-brand-soft pl-3 text-label font-semibold text-brand-strong">
      <span className="truncate">
        {t("users.clients.sellerFilter", { name })}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={t("users.clients.removeSellerFilter")}
          title={t("users.clients.removeSellerFilter")}
          className="mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-chip text-brand-strong transition-colors hover:bg-brand/15"
        >
          <FontAwesomeIcon icon={faXmark} className="h-3.5 w-3.5" />
        </button>
      )}
    </span>
  );
}

SellerFilterChip.propTypes = {
  name: PropTypes.string.isRequired,
  onRemove: PropTypes.func,
};

export default SellerFilterChip;
