import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Button, Dialog, Input, Select } from "@/shared/ui";
import { useLocale } from "@/contexts/LocaleContext";

const MODE_OPTIONS = [
  { value: "month", labelKey: "analytics.periodMonth" },
  { value: "quarter", labelKey: "analytics.periodQuarter" },
  { value: "year", labelKey: "analytics.periodYear" },
  { value: "custom", labelKey: "analytics.periodCustom" },
];

const toInputDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const fromInputDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Header range control: mode select plus contextual steppers, and a dialog
 * for the custom range. Owns nothing — the period model lives upstream.
 */
export default function PeriodSelect({ period, setMode, step, applyCustomRange }) {
  const { t } = useLocale();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(() =>
    toInputDate(period.start)
  );
  const [draftEnd, setDraftEnd] = useState(() => toInputDate(period.end));
  const [error, setError] = useState(null);

  const showSteppers = period.mode !== "custom";

  const yearLabel = useMemo(() => {
    if (period.mode === "year") return ` ${period.year}`;
    return "";
  }, [period.mode, period.year]);

  const openDialog = () => {
    setDraftStart(toInputDate(period.start));
    setDraftEnd(toInputDate(period.end));
    setError(null);
    setDialogOpen(true);
  };

  const handleSelectChange = (event) => {
    const next = event.target.value;
    if (next === "custom") {
      openDialog();
      return;
    }
    setMode(next);
  };

  const applyDraft = () => {
    const start = fromInputDate(draftStart);
    const end = fromInputDate(draftEnd);
    if (!start || !end) {
      setError(t("analytics.errorCustomRangeIncomplete"));
      return;
    }
    if (start > end) {
      setError(t("analytics.errorCustomRangeOrder"));
      return;
    }
    applyCustomRange(start, end);
    setDialogOpen(false);
  };

  return (
    <>
      <div
        id="analytics-period-select"
        className="flex items-center gap-2"
      >
        {showSteppers && (
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={t("common.previous")}
            className="flex h-[38px] w-8 items-center justify-center rounded-control border border-line bg-surface text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
        <div className="flex items-center gap-2">
          <Select
            aria-label={t("analytics.periodLabel")}
            value={period.mode}
            onChange={handleSelectChange}
            className="h-[38px] w-auto min-w-[128px] text-body"
          >
            {MODE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </Select>
          <span className="whitespace-nowrap text-label font-semibold text-ink-2">
            {period.label}
            {yearLabel}
          </span>
        </div>
        {showSteppers && (
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={t("common.next")}
            className="flex h-[38px] w-8 items-center justify-center rounded-control border border-line bg-surface text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={t("analytics.periodCustom")}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="primary" onClick={applyDraft}>
              {t("common.apply")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-label font-semibold text-ink-2">
              {t("analytics.periodStart")}
            </span>
            <Input
              type="date"
              value={draftStart}
              onChange={(event) => setDraftStart(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-label font-semibold text-ink-2">
              {t("analytics.periodEnd")}
            </span>
            <Input
              type="date"
              value={draftEnd}
              onChange={(event) => setDraftEnd(event.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="text-micro font-semibold text-danger">
              {error}
            </p>
          )}
        </div>
      </Dialog>
    </>
  );
}

PeriodSelect.propTypes = {
  period: PropTypes.shape({
    mode: PropTypes.string.isRequired,
    start: PropTypes.instanceOf(Date).isRequired,
    end: PropTypes.instanceOf(Date).isRequired,
    year: PropTypes.number.isRequired,
    label: PropTypes.string.isRequired,
  }).isRequired,
  setMode: PropTypes.func.isRequired,
  step: PropTypes.func.isRequired,
  applyCustomRange: PropTypes.func.isRequired,
};
