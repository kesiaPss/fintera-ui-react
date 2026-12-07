import PropTypes from "prop-types";
import { useLocale } from "../../../contexts/LocaleContext";
import { OVERDUE_AGE_BUCKETS } from "../utils/overdueAge";

const OPTIONS = [
  { value: "", labelKey: "payments.overdueAgeAll" },
  { value: "30", labelKey: "payments.overdueAge30" },
  { value: "60", labelKey: "payments.overdueAge60" },
  { value: "90", labelKey: "payments.overdueAge90Plus" },
];

function OverdueAgeFilter({ value, onChange, className = "" }) {
  const { t } = useLocale();

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <span className="shrink-0 text-micro font-semibold text-ink-3">
        {t("payments.overdueAge")}
      </span>
      <div
        role="radiogroup"
        aria-label={t("payments.overdueAge")}
        className="flex flex-wrap items-center gap-1.5"
      >
        {OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value || "all"}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange?.(option.value)}
              className={`h-7 rounded-chip border px-2.5 text-[10.5px] font-semibold transition-colors ${
                selected
                  ? "border-transparent bg-brand-soft text-brand-strong"
                  : "border-line bg-surface text-ink-2 hover:text-ink"
              }`}
            >
              {t(option.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

OverdueAgeFilter.propTypes = {
  value: PropTypes.oneOf(OVERDUE_AGE_BUCKETS),
  onChange: PropTypes.func,
  className: PropTypes.string,
};

export default OverdueAgeFilter;
