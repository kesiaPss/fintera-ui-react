import { useId } from "react";
import PropTypes from "prop-types";

function Slider({
  label,
  description,
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  formatValue,
  valueBadge,
  minLabel,
  maxLabel,
  notice,
  quickOptions = [],
  onQuickSelect,
  disabled = false,
  invalid = false,
  ariaLabel,
  id,
  className = "",
}) {
  const autoId = useId();
  const inputId = id || `slider-${autoId}`;
  const numericMin = Number(min) || 0;
  const numericMax = Number(max);
  const safeMax = Number.isFinite(numericMax) ? numericMax : numericMin;
  const numericValue = Number(value);
  const safeValue = Number.isFinite(numericValue)
    ? Math.min(Math.max(numericValue, numericMin), safeMax)
    : numericMin;
  const range = safeMax - numericMin;
  const fillPercent = range > 0 ? ((safeValue - numericMin) / range) * 100 : 0;
  const displayValue = formatValue ? formatValue(safeValue) : safeValue;

  return (
    <div className={`flex w-full flex-col gap-1.5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {label && (
            <label
              htmlFor={inputId}
              className="block text-label font-semibold text-ink-2"
            >
              {label}
            </label>
          )}
          {description && (
            <p className="text-micro text-ink-3">{description}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-control border border-line bg-surface px-2.5 py-1 text-section font-bold tabular-nums text-ink">
            {displayValue}
          </span>
          {valueBadge && (
            <span className="rounded-chip bg-brand-soft px-1.5 py-0.5 text-micro font-bold leading-none text-brand-strong">
              {valueBadge}
            </span>
          )}
        </div>
      </div>

      <input
        id={inputId}
        type="range"
        min={numericMin}
        max={safeMax}
        step={step}
        value={safeValue}
        disabled={disabled}
        onChange={(event) => onChange?.(Number(event.target.value))}
        aria-label={ariaLabel || (typeof label === "string" ? label : undefined)}
        aria-valuetext={String(displayValue)}
        aria-invalid={invalid || undefined}
        className="h-2 w-full cursor-pointer appearance-none rounded-full disabled:cursor-not-allowed disabled:opacity-60 [&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-[18px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[var(--slider-accent)] [&::-moz-range-thumb]:bg-surface [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-[18px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[var(--slider-accent)] [&::-webkit-slider-thumb]:bg-surface"
        style={{
          "--slider-accent": invalid
            ? "var(--color-danger)"
            : "var(--color-brand-mid)",
          background: `linear-gradient(to right, var(--slider-accent) 0%, var(--slider-accent) ${fillPercent}%, var(--color-track) ${fillPercent}%, var(--color-track) 100%)`,
        }}
      />

      {(minLabel || maxLabel) && (
        <div className="flex items-start justify-between gap-3 text-micro text-ink-3">
          <span>{minLabel}</span>
          <span className="text-right">{maxLabel}</span>
        </div>
      )}

      {notice && (
        <p className="text-micro font-semibold text-brand-strong">{notice}</p>
      )}

      {quickOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {quickOptions.map((option) => {
            const selected = Number(option.value) === safeValue;
            return (
              <button
                key={`${option.value}-${option.label}`}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onQuickSelect?.(Number(option.value))}
                className={`rounded-chip border px-2 py-1 text-micro font-semibold transition-colors ${
                  selected
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-line bg-surface text-ink-2 hover:bg-surface-2"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

Slider.propTypes = {
  label: PropTypes.node,
  description: PropTypes.node,
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  min: PropTypes.number,
  max: PropTypes.number,
  step: PropTypes.number,
  onChange: PropTypes.func,
  formatValue: PropTypes.func,
  valueBadge: PropTypes.node,
  minLabel: PropTypes.node,
  maxLabel: PropTypes.node,
  notice: PropTypes.node,
  quickOptions: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.node,
      value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    })
  ),
  onQuickSelect: PropTypes.func,
  disabled: PropTypes.bool,
  invalid: PropTypes.bool,
  ariaLabel: PropTypes.string,
  id: PropTypes.string,
  className: PropTypes.string,
};

export default Slider;
