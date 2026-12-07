import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useLocale } from "../../../contexts/LocaleContext";
import {
  colorName,
  contrastRatio,
  extractLogoColors,
  normalizeHex,
  readableForeground,
  suggestPalette,
  updateRole,
  lighten,
  darken,
} from "../themePalette";

const ROLES = ["primary", "secondary", "accent"];

function HexInput({ value, label, onCommit, invalidLabel }) {
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);
  const errorId = `${label.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-error`;

  useEffect(() => {
    setDraft(value);
    setInvalid(false);
  }, [value]);

  const commit = (raw) => {
    const normalized = normalizeHex(raw);
    if (!normalized) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onCommit(normalized);
  };

  return (
    <div className="flex flex-col items-end">
      <input
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        value={draft}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          if (normalizeHex(next)) commit(next);
          else setInvalid(false);
        }}
        onBlur={(event) => {
          const normalized = normalizeHex(event.target.value);
          if (!normalized) {
            setDraft(value);
            setInvalid(event.target.value.trim().length > 0);
            return;
          }
          setDraft(normalized);
          commit(normalized);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit(event.currentTarget.value);
          }
        }}
        maxLength={7}
        spellCheck="false"
        className="w-[84px] rounded-chip border border-line bg-surface px-2 py-1 text-right text-micro font-bold uppercase tabular-nums text-ink-2 focus:border-brand focus:outline-none"
      />
      {invalid && (
        <span id={errorId} role="alert" className="mt-1 text-[10px] font-medium text-danger">
          {invalidLabel}
        </span>
      )}
    </div>
  );
}

HexInput.propTypes = {
  value: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  onCommit: PropTypes.func.isRequired,
  invalidLabel: PropTypes.string.isRequired,
};

function PaletteSection({ palette, onChange, logoSrc }) {
  const { t } = useLocale();
  const [detected, setDetected] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisKey, setAnalysisKey] = useState(0);
  const [mode, setMode] = useState("light");

  useEffect(() => {
    let active = true;
    if (!logoSrc) {
      setDetected([]);
      setAnalyzing(false);
      return undefined;
    }
    setAnalyzing(true);
    extractLogoColors(logoSrc).then((colors) => {
      if (!active) return;
      setDetected(colors);
      setAnalyzing(false);
    });
    return () => {
      active = false;
    };
  }, [logoSrc, analysisKey]);

  const suggestion = useMemo(() => suggestPalette(detected), [detected]);
  const current = palette[mode];
  const foreground = readableForeground(current.primary);
  const ratio = contrastRatio(current.primary, foreground);

  const roleLabels = {
    primary: {
      label: t("branding.palette.primary"),
      use: t("branding.palette.primaryUse"),
    },
    secondary: {
      label: t("branding.palette.secondary"),
      use: t("branding.palette.secondaryUse"),
    },
    accent: {
      label: t("branding.palette.accent"),
      use: t("branding.palette.accentUse"),
    },
  };

  const applySuggestion = () => {
    onChange({ light: suggestion.light, dark: suggestion.dark });
  };

  return (
    <section aria-labelledby="brand-palette-title" className="border-t border-line pt-4">
      <div>
        <h3 id="brand-palette-title" className="text-[15px] font-bold text-ink">
          {t("branding.palette.title")}
        </h3>
        <p className="mt-0.5 text-label font-medium text-ink-3">
          {t("branding.palette.subtitle")}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-control border border-line bg-surface-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.05em] text-ink-3">
              {t("branding.palette.detectedTitle")}
            </span>
            <button
              type="button"
              onClick={() => setAnalysisKey((value) => value + 1)}
              className="text-[10px] font-bold text-brand-strong hover:underline"
            >
              {t("branding.palette.reanalyze")}
            </button>
          </div>

          {detected.length > 0 ? (
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {detected.slice(0, 3).map((color) => (
                <div key={color.hex} className="min-w-0">
                  <div
                    className="h-11 w-full rounded-chip border border-line"
                    style={{ backgroundColor: color.hex }}
                    aria-hidden="true"
                  />
                  <p className="mt-1 truncate text-[10px] font-semibold text-ink-2">
                    {color.hex}
                  </p>
                  <p className="truncate text-[9px] font-medium text-ink-3">
                    {t(`branding.palette.colorNames.${colorName(color.hex)}`)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[10px] font-medium text-ink-3" aria-live="polite">
              {analyzing
                ? t("branding.palette.analyzing")
                : t("branding.palette.detectedEmpty")}
            </p>
          )}

          {detected.length > 0 && (
            <p className="mt-2 text-[9.5px] font-medium text-ink-3">
              {t("branding.palette.detectedHint", { count: detected.length })}
            </p>
          )}
        </div>

        <div className="rounded-control border border-line bg-surface-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.05em] text-ink-3">
              {t("branding.palette.suggestionTitle")}
            </span>
            {suggestion.matchesLogo && (
              <span className="text-[9.5px] font-semibold text-brand-strong">
                {t("branding.palette.matchesLogo")}
              </span>
            )}
          </div>

          <div
            className="mt-2.5 inline-flex rounded-chip border border-line bg-surface p-0.5"
            role="group"
            aria-label={t("branding.palette.themeLabel")}
          >
            {["light", "dark"].map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                onClick={() => setMode(option)}
                className={`rounded-[5px] px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  mode === option
                    ? "bg-surface-2 text-ink shadow-sm"
                    : "text-ink-3 hover:text-ink"
                }`}
              >
                {t(`branding.palette.${option}`)}
              </button>
            ))}
          </div>

          <div className="mt-2 space-y-1.5">
            {ROLES.map((role) => (
              <div key={role} className="flex items-center gap-2">
                <span
                  className="h-[18px] w-[18px] shrink-0 rounded-[5px] border border-line"
                  style={{ backgroundColor: current[role] }}
                  aria-hidden="true"
                />
                <span className="w-[84px] shrink-0 text-[10px] font-semibold text-ink-2">
                  {roleLabels[role].label}
                </span>
                <span className="flex-1 truncate text-[9px] font-medium text-ink-3">
                  {roleLabels[role].use}
                </span>
                <HexInput
                  value={current[role]}
                  label={`${roleLabels[role].label} ${t(`branding.palette.${mode}`)}`}
                  invalidLabel={t("branding.palette.invalidColor")}
                  onCommit={(hex) =>
                    onChange(updateRole(palette, mode, role, hex))
                  }
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={applySuggestion}
            className="mt-2.5 h-[30px] w-full rounded-control bg-brand px-3 text-[11px] font-bold text-white transition-colors hover:bg-brand-strong"
          >
            {t("branding.palette.applySuggestion")}
          </button>
        </div>

        <div className="rounded-control border border-line bg-surface p-3">
          <span className="text-[9px] font-bold uppercase tracking-[0.05em] text-ink-3">
            {t("branding.palette.previewTitle")}
          </span>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex h-[30px] items-center rounded-control px-3 text-[11px] font-bold"
              style={{ backgroundColor: current.primary, color: foreground }}
            >
              {t("branding.palette.previewButton")}
            </span>
            <span
              className="inline-flex h-[22px] items-center rounded-[5px] px-2 text-[10px] font-bold"
              style={{
                backgroundColor: lighten(current.secondary, 0.78),
                color: darken(current.secondary, 0.25),
              }}
            >
              {t("branding.palette.previewChip")}
            </span>
            <span
              className="text-[10px] font-bold"
              style={{ color: current.accent }}
            >
              {t("branding.palette.previewLink")}
            </span>
          </div>
          <p className="mt-2 text-[9.5px] font-medium text-ink-3">
            {t("branding.palette.previewHint")}
          </p>
          {ratio < 4.5 && (
            <p role="status" className="mt-1 text-[9.5px] font-semibold text-warning">
              {t("branding.palette.contrastLow", { ratio: ratio.toFixed(1) })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

PaletteSection.propTypes = {
  palette: PropTypes.shape({
    light: PropTypes.objectOf(PropTypes.string).isRequired,
    dark: PropTypes.objectOf(PropTypes.string).isRequired,
  }).isRequired,
  onChange: PropTypes.func.isRequired,
  logoSrc: PropTypes.string,
};

export default PaletteSection;
