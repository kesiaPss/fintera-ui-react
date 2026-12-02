import {
  getDefaultCurrency,
  getFormatSettings,
  getIntlLocale,
} from "./formatSettings";

export const formatLargeNumber = (num, locale) => {
  const value = Number(num || 0);
  if (Number.isNaN(value)) return '0';
  const localeCode = locale || getIntlLocale();
  if (value >= 1000000000) {
    const formatted = (value / 1000000000).toFixed(1);
    return formatted.replace('.0', '') + 'B';
  } else if (value >= 1000000) {
    const formatted = (value / 1000000).toFixed(1);
    return formatted.replace('.0', '') + 'M';
  } else if (value >= 1000) {
    const formatted = (value / 1000).toFixed(1);
    return formatted.replace('.0', '') + 'K';
  }
  return value.toLocaleString(localeCode);
};

const CURRENCY_PREFIXES = {
  HNL: "L",
  GTQ: "Q",
};

/**
 * @param {number|string} v
 * @param {string|{currency?: string, locale?: string, compact?: boolean}} options
 *   A currency code string for backwards compatibility, or an options object.
 *   `compact` renders large values with locale-aware abbreviations (L 1.99M).
 */
export const formatCurrency = (v, options = {}) => {
  if (v === null || v === undefined || v === "") return "—";
  const num = Number(v);
  if (isNaN(num)) return String(v);
  const opts = typeof options === "string" ? { currency: options } : options;
  const code = String(opts.currency || getDefaultCurrency()).toUpperCase();
  const intlLocale = opts.locale || getIntlLocale();
  const formatted = opts.compact
    ? new Intl.NumberFormat(intlLocale, {
        notation: "compact",
        maximumFractionDigits: 2,
      }).format(num)
    : (() => {
        const fractionDigits = Number.isInteger(num) ? 0 : 2;
        return new Intl.NumberFormat(intlLocale, {
          minimumFractionDigits: fractionDigits,
          maximumFractionDigits: fractionDigits,
        }).format(num);
      })();
  const prefix = CURRENCY_PREFIXES[code];
  return prefix ? `${prefix} ${formatted}` : `${formatted} ${code}`;
};

const isZeroDate = (value) => {
  const raw = String(value || "");
  return raw.startsWith("0001-01-01") || raw.startsWith("0000-00-00");
};

export const formatDate = (d) => {
  if (!d || isZeroDate(d)) return "—";
  const value = /^\d{4}-\d{2}-\d{2}$/.test(String(d))
    ? `${d}T12:00:00`
    : d;
  const dt = new Date(value);
  if (isNaN(dt.getTime())) return d;
  const { timezone } = getFormatSettings();
  return dt.toLocaleDateString(getIntlLocale(), {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: timezone,
  });
};

export const formatDateTime = (d) => {
  if (!d || isZeroDate(d)) return "—";
  const value = /^\d{4}-\d{2}-\d{2}$/.test(String(d))
    ? `${d}T12:00:00`
    : d;
  const dt = new Date(value);
  if (isNaN(dt.getTime())) return "—";
  const { timezone } = getFormatSettings();
  return dt.toLocaleString(getIntlLocale(), {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  });
};
