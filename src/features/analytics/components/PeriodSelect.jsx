import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Button, Dialog, Input } from "@/shared/ui";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [draftStart, setDraftStart] = useState(() =>
    toInputDate(period.start)
  );
  const [draftEnd, setDraftEnd] = useState(() => toInputDate(period.end));
  const [error, setError] = useState(null);

  const showSteppers = period.mode !== "custom";

  const modeLabel = useMemo(() => {
    if (period.mode === "year") {
      const currentYear = new Date().getFullYear();
      return period.year === currentYear
        ? t("analytics.periodThisYear", { year: period.year })
        : String(period.year);
    }
    if (period.mode === "quarter") {
      return t("analytics.periodQuarterShort", {
        quarter: period.quarter,
        year: period.year,
      });
    }
    return period.label;
  }, [period, t]);

  const openDialog = () => {
    setDraftStart(toInputDate(period.start));
    setDraftEnd(toInputDate(period.end));
    setError(null);
    setDialogOpen(true);
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handlePointer = (event) => {
      if (!dropdownRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const chooseMode = (next) => {
    setMenuOpen(false);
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
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={t("analytics.periodLabel")}
            onClick={() => setMenuOpen((value) => !value)}
            className="flex h-[38px] items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-label font-semibold text-ink-2 transition-colors hover:bg-surface-2"
          >
            <span className="whitespace-nowrap">{modeLabel}</span>
            <svg
              className={`h-3.5 w-3.5 shrink-0 text-ink-3 transition-transform ${
                menuOpen ? "rotate-180" : ""
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
          {menuOpen && (
            <div
              role="menu"
              aria-label={t("analytics.periodLabel")}
              className="absolute left-0 top-[42px] z-40 min-w-44 rounded-control border border-line bg-surface p-1 shadow-pop"
            >
              {MODE_OPTIONS.map((option) => {
                const active = period.mode === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="menuitem"
                    onClick={() => chooseMode(option.value)}
                    className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-left text-body font-semibold transition-colors ${
                      active
                        ? "bg-surface-2 text-ink"
                        : "text-ink-2 hover:bg-surface-2"
                    }`}
                  >
                    {t(option.labelKey)}
                    {active && (
                      <svg
                        className="h-3.5 w-3.5 text-brand-mid"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          )}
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
    quarter: PropTypes.number,
    label: PropTypes.string.isRequired,
  }).isRequired,
  setMode: PropTypes.func.isRequired,
  step: PropTypes.func.isRequired,
  applyCustomRange: PropTypes.func.isRequired,
};
