import { useState } from "react";
import { useLocale } from "../../../contexts/LocaleContext";
import { useToast } from "../../../contexts/ToastContext";
import { Toggle as Switch } from "../../../shared/ui";
import SettingsSaveBar from "./SettingsSaveBar";
import SettingsSection from "./SettingsSection";
import { useSettingsSaveBarRegistration } from "../hooks/useSettingsSaveBarRegistration";
import { useSettingsDraft } from "../hooks/useSettingsDraft";
import {
  settingsErrorClass,
  settingsGridWideClass,
  settingsHelperClass,
  settingsInputClass,
  settingsInputDefaultClass,
  settingsInputErrorClass,
  settingsLabelClass,
  settingsSubsectionTitleClass,
} from "./settingsFormStyles";

// Document requirements travel in the save payload only when the admin
// actually toggled them, so unrelated saves keep the section minimal.
const DOCUMENT_FIELDS = [
  "require_identity_document",
  "require_tax_document",
];

const FIELDS = [
  "default_currency",
  "down_payment_min_percent",
  "down_payment_max_percent",
  "reservation_min_percent",
  "payment_term_min",
  "payment_term_max",
  "reservation_hold_hours",
  "reservation_due_days",
  "down_payment_due_days",
  "down_payment_due_days_with_reservation",
  "bank_payment_due_months",
  "cash_payment_due_months",
  ...DOCUMENT_FIELDS,
];

const CURRENCIES = ["HNL", "USD", "EUR"];


function Toggle({ checked, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-line py-3.5 last:border-b-0">
      <div className="min-w-0">
        <p className="text-body-lg font-semibold text-ink">{label}</p>
        {description && (
          <p className="mt-0.5 text-micro text-ink-3">{description}</p>
        )}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

const inputClass = (hasError) =>
  `${settingsInputClass} ${hasError ? settingsInputErrorClass : settingsInputDefaultClass}`;

const isValidPercent = (value) =>
  Number.isFinite(value) && value >= 0 && value <= 100;

const isValidMonths = (value) =>
  Number.isFinite(value) && value >= 1 && value <= 360;

// The cash balance payment is a single configured window: 1–100 months.
const isValidCashMonths = (value) =>
  Number.isFinite(value) && value >= 1 && value <= 100;

function FinanceSettingsForm() {
  const { t } = useLocale();
  const { showToast } = useToast();
  const { settings, draft, setField, reset, dirty, save, loading } =
    useSettingsDraft(FIELDS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleDiscard = () => {
    reset();
    setErrors({});
  };

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: "" }));
    }
  };

  const submitDraft = async () => {
    const nextErrors = {};
    const currency = String(draft.default_currency || "").trim().toUpperCase();
    const primaMin = Number(draft.down_payment_min_percent);
    const primaMax = Number(draft.down_payment_max_percent);
    const reserveMin = Number(draft.reservation_min_percent);
    const termMin = Number(draft.payment_term_min);
    const termMax = Number(draft.payment_term_max);
    const holdHours = Number(draft.reservation_hold_hours);
    const reservationDueDays = Number(draft.reservation_due_days);
    const downPaymentDueDays = Number(draft.down_payment_due_days);
    const downPaymentWithReservation = Number(
      draft.down_payment_due_days_with_reservation
    );
    const bankPaymentDueMonths = Number(draft.bank_payment_due_months);
    const cashPaymentDueMonths = Number(draft.cash_payment_due_months);

    if (!/^[A-Z]{3}$/.test(currency)) {
      nextErrors.default_currency = t("branding.finance.errorCurrency");
    }
    if (!isValidPercent(primaMin) || !isValidPercent(primaMax)) {
      nextErrors.down_payment_min_percent = t("branding.finance.errorPercent");
      nextErrors.down_payment_max_percent = t("branding.finance.errorPercent");
    } else if (primaMin > primaMax) {
      nextErrors.down_payment_max_percent = t("branding.finance.errorOrder");
    }
    if (!isValidPercent(reserveMin)) {
      nextErrors.reservation_min_percent = t("branding.finance.errorPercent");
    }
    if (!isValidMonths(termMin) || !isValidMonths(termMax)) {
      nextErrors.payment_term_min = t("branding.finance.errorTerm");
      nextErrors.payment_term_max = t("branding.finance.errorTerm");
    } else if (termMin > termMax) {
      nextErrors.payment_term_max = t("branding.finance.errorOrder");
    }
    if (!Number.isFinite(holdHours) || holdHours < 1 || holdHours > 720) {
      nextErrors.reservation_hold_hours = t("branding.finance.errorHoldHours");
    }
    if (
      !Number.isFinite(reservationDueDays) ||
      reservationDueDays < 1 ||
      reservationDueDays > 365
    ) {
      nextErrors.reservation_due_days = t("branding.finance.errorDueDays");
    }
    if (
      !Number.isFinite(downPaymentDueDays) ||
      downPaymentDueDays < 1 ||
      downPaymentDueDays > 365
    ) {
      nextErrors.down_payment_due_days = t("branding.finance.errorDueDays");
    } else if (
      Number.isFinite(reservationDueDays) &&
      downPaymentDueDays < reservationDueDays
    ) {
      nextErrors.down_payment_due_days = t("branding.finance.errorDueOrder");
    }
    if (
      !Number.isFinite(downPaymentWithReservation) ||
      downPaymentWithReservation < 1 ||
      downPaymentWithReservation > 365
    ) {
      nextErrors.down_payment_due_days_with_reservation = t(
        "branding.finance.errorDueDays"
      );
    } else if (
      Number.isFinite(downPaymentDueDays) &&
      downPaymentWithReservation < downPaymentDueDays
    ) {
      nextErrors.down_payment_due_days_with_reservation = t(
        "branding.finance.errorDueOrder"
      );
    }
    if (
      !isValidCashMonths(bankPaymentDueMonths)
    ) {
      nextErrors.bank_payment_due_months = t(
        "branding.finance.errorCashPaymentDueMonths"
      );
    }
    if (!isValidCashMonths(cashPaymentDueMonths)) {
      nextErrors.cash_payment_due_months = t(
        "branding.finance.errorCashPaymentDueMonths"
      );
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const payload = {
        default_currency: currency,
        down_payment_min_percent: Math.round(primaMin),
        down_payment_max_percent: Math.round(primaMax),
        reservation_min_percent: reserveMin,
        payment_term_min: Math.round(termMin),
        payment_term_max: Math.round(termMax),
        reservation_hold_hours: Math.round(holdHours),
        reservation_due_days: Math.round(reservationDueDays),
        down_payment_due_days: Math.round(downPaymentDueDays),
        down_payment_due_days_with_reservation: Math.round(
          downPaymentWithReservation
        ),
        bank_payment_due_months: Math.round(bankPaymentDueMonths),
        cash_payment_due_months: Math.round(cashPaymentDueMonths),
      };
      DOCUMENT_FIELDS.forEach((field) => {
        if (Boolean(draft[field]) !== Boolean(settings?.[field])) {
          payload[field] = Boolean(draft[field]);
        }
      });
      await save(payload);
      showToast(t("branding.finance.saved"), "success");
    } catch (requestError) {
      showToast(requestError?.message || t("branding.finance.error"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitDraft();
  };

  const currencyOptions =
    draft.default_currency && !CURRENCIES.includes(draft.default_currency)
      ? [draft.default_currency, ...CURRENCIES]
      : CURRENCIES;

  const inShell = useSettingsSaveBarRegistration("finance", {
    dirty,
    saving,
    onDiscard: handleDiscard,
    onSubmit: submitDraft,
  });

  return (
    <SettingsSection
      title={t("branding.finance.title")}
      description={t("branding.finance.subtitle")}
    >
      {loading ? (
        <div className="space-y-3" aria-live="polite">
          <div className="h-10 animate-pulse rounded-control bg-surface-2" />
          <div className="h-10 animate-pulse rounded-control bg-surface-2" />
          <div className="h-10 animate-pulse rounded-control bg-surface-2" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h3 className={settingsSubsectionTitleClass}>
              {t("branding.finance.financingTitle")}
            </h3>
            <div className={`mt-2.5 ${settingsGridWideClass}`}>
              <div>
                <label htmlFor="finance-currency" className={settingsLabelClass}>
                  {t("branding.finance.currency")}
                </label>
                <select
                  id="finance-currency"
                  className={inputClass(errors.default_currency)}
                  value={draft.default_currency || "HNL"}
                  onChange={(event) => {
                    setField("default_currency", event.target.value);
                    clearError("default_currency");
                  }}
                  aria-invalid={Boolean(errors.default_currency)}
                  aria-describedby="finance-currency-help finance-currency-error"
                >
                  {currencyOptions.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
                <p id="finance-currency-help" className={settingsHelperClass}>
                  {t("branding.finance.currencyHint")}
                </p>
                {errors.default_currency && (
                  <p id="finance-currency-error" role="alert" className={settingsErrorClass}>
                    {errors.default_currency}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prima-min" className={settingsLabelClass}>
                  {t("branding.finance.primaMin")}
                </label>
                <input
                  id="prima-min"
                  type="number"
                  min="0"
                  max="100"
                  className={inputClass(errors.down_payment_min_percent)}
                  value={draft.down_payment_min_percent ?? 20}
                  onChange={(event) => {
                    setField("down_payment_min_percent", event.target.value);
                    clearError("down_payment_min_percent");
                  }}
                  aria-invalid={Boolean(errors.down_payment_min_percent)}
                  aria-describedby="prima-min-error"
                />
                {errors.down_payment_min_percent && (
                  <p id="prima-min-error" role="alert" className={settingsErrorClass}>
                    {errors.down_payment_min_percent}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="prima-max" className={settingsLabelClass}>
                  {t("branding.finance.primaMax")}
                </label>
                <input
                  id="prima-max"
                  type="number"
                  min="0"
                  max="100"
                  className={inputClass(errors.down_payment_max_percent)}
                  value={draft.down_payment_max_percent ?? 80}
                  onChange={(event) => {
                    setField("down_payment_max_percent", event.target.value);
                    clearError("down_payment_max_percent");
                  }}
                  aria-invalid={Boolean(errors.down_payment_max_percent)}
                  aria-describedby="prima-max-help prima-max-error"
                />
                <p id="prima-max-help" className={settingsHelperClass}>
                  {t("branding.finance.primaMaxHint")}
                </p>
                {errors.down_payment_max_percent && (
                  <p id="prima-max-error" role="alert" className={settingsErrorClass}>
                    {errors.down_payment_max_percent}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="reserve-min-percent" className={settingsLabelClass}>
                  {t("branding.finance.reservationMinPercent")}
                </label>
                <input
                  id="reserve-min-percent"
                  type="number"
                  min="0"
                  max="100"
                  className={inputClass(errors.reservation_min_percent)}
                  value={draft.reservation_min_percent ?? 50}
                  onChange={(event) => {
                    setField("reservation_min_percent", event.target.value);
                    clearError("reservation_min_percent");
                  }}
                  aria-invalid={Boolean(errors.reservation_min_percent)}
                  aria-describedby="reserve-min-percent-help reserve-min-percent-error"
                />
                <p id="reserve-min-percent-help" className={settingsHelperClass}>
                  {t("branding.finance.reservationMinPercentHint")}
                </p>
                {errors.reservation_min_percent && (
                  <p
                    id="reserve-min-percent-error"
                    role="alert"
                    className={settingsErrorClass}
                  >
                    {errors.reservation_min_percent}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="term-min" className={settingsLabelClass}>
                  {t("branding.finance.termMin")}
                </label>
                <input
                  id="term-min"
                  type="number"
                  min="1"
                  max="360"
                  className={inputClass(errors.payment_term_min)}
                  value={draft.payment_term_min ?? 3}
                  onChange={(event) => {
                    setField("payment_term_min", event.target.value);
                    clearError("payment_term_min");
                  }}
                  aria-invalid={Boolean(errors.payment_term_min)}
                  aria-describedby="term-min-error"
                />
                {errors.payment_term_min && (
                  <p id="term-min-error" role="alert" className={settingsErrorClass}>
                    {errors.payment_term_min}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="term-max" className={settingsLabelClass}>
                  {t("branding.finance.termMax")}
                </label>
                <input
                  id="term-max"
                  type="number"
                  min="1"
                  max="360"
                  className={inputClass(errors.payment_term_max)}
                  value={draft.payment_term_max ?? 24}
                  onChange={(event) => {
                    setField("payment_term_max", event.target.value);
                    clearError("payment_term_max");
                  }}
                  aria-invalid={Boolean(errors.payment_term_max)}
                  aria-describedby="term-max-error"
                />
                {errors.payment_term_max && (
                  <p id="term-max-error" role="alert" className={settingsErrorClass}>
                    {errors.payment_term_max}
                  </p>
                )}
              </div>

            </div>
          </div>

          <div className="border-t border-line pt-[18px]">
            <h3 className={settingsSubsectionTitleClass}>
              {t("branding.finance.reservationsTitle")}
            </h3>
            <div className={`mt-2.5 ${settingsGridWideClass}`}>
              <div>
                <label htmlFor="finance-hold-hours" className={settingsLabelClass}>
                  {t("branding.finance.holdHours")}
                </label>
                <input
                  id="finance-hold-hours"
                  type="number"
                  min="1"
                  max="720"
                  className={inputClass(errors.reservation_hold_hours)}
                  value={draft.reservation_hold_hours ?? 48}
                  onChange={(event) => {
                    setField("reservation_hold_hours", event.target.value);
                    clearError("reservation_hold_hours");
                  }}
                  aria-invalid={Boolean(errors.reservation_hold_hours)}
                  aria-describedby="finance-hold-hours-help finance-hold-hours-error"
                />
                <p id="finance-hold-hours-help" className={settingsHelperClass}>
                  {t("branding.finance.holdHoursHint")}
                </p>
                {errors.reservation_hold_hours && (
                  <p
                    id="finance-hold-hours-error"
                    role="alert"
                    className={settingsErrorClass}
                  >
                    {errors.reservation_hold_hours}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="finance-reservation-due-days" className={settingsLabelClass}>
                  {t("branding.finance.reservationDueDays")}
                </label>
                <input
                  id="finance-reservation-due-days"
                  type="number"
                  min="1"
                  max="365"
                  className={inputClass(errors.reservation_due_days)}
                  value={draft.reservation_due_days ?? 7}
                  onChange={(event) => {
                    setField("reservation_due_days", event.target.value);
                    clearError("reservation_due_days");
                  }}
                  aria-invalid={Boolean(errors.reservation_due_days)}
                  aria-describedby="finance-reservation-due-days-error"
                />
                {errors.reservation_due_days && (
                  <p
                    id="finance-reservation-due-days-error"
                    role="alert"
                    className={settingsErrorClass}
                  >
                    {errors.reservation_due_days}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="finance-down-payment-due-days" className={settingsLabelClass}>
                  {t("branding.finance.downPaymentDueDays")}
                </label>
                <input
                  id="finance-down-payment-due-days"
                  type="number"
                  min="1"
                  max="365"
                  className={inputClass(errors.down_payment_due_days)}
                  value={draft.down_payment_due_days ?? 14}
                  onChange={(event) => {
                    setField("down_payment_due_days", event.target.value);
                    clearError("down_payment_due_days");
                  }}
                  aria-invalid={Boolean(errors.down_payment_due_days)}
                  aria-describedby="finance-down-payment-due-days-error"
                />
                {errors.down_payment_due_days && (
                  <p
                    id="finance-down-payment-due-days-error"
                    role="alert"
                    className={settingsErrorClass}
                  >
                    {errors.down_payment_due_days}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="finance-down-payment-with-reservation"
                  className={settingsLabelClass}
                >
                  {t("branding.finance.downPaymentWithReservation")}
                </label>
                <input
                  id="finance-down-payment-with-reservation"
                  type="number"
                  min="1"
                  max="365"
                  className={inputClass(
                    errors.down_payment_due_days_with_reservation
                  )}
                  value={draft.down_payment_due_days_with_reservation ?? 21}
                  onChange={(event) => {
                    setField(
                      "down_payment_due_days_with_reservation",
                      event.target.value
                    );
                    clearError("down_payment_due_days_with_reservation");
                  }}
                  aria-invalid={Boolean(
                    errors.down_payment_due_days_with_reservation
                  )}
                  aria-describedby="finance-down-payment-with-reservation-error"
                />
                {errors.down_payment_due_days_with_reservation && (
                  <p
                    id="finance-down-payment-with-reservation-error"
                    role="alert"
                    className={settingsErrorClass}
                  >
                    {errors.down_payment_due_days_with_reservation}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="finance-bank-payment-due-months"
                  className={settingsLabelClass}
                >
                  {t("branding.finance.bankPaymentDueMonths")}
                </label>
                <input
                  id="finance-bank-payment-due-months"
                  type="number"
                  min="1"
                  max="100"
                  className={inputClass(errors.bank_payment_due_months)}
                  value={draft.bank_payment_due_months ?? 4}
                  onChange={(event) => {
                    setField("bank_payment_due_months", event.target.value);
                    clearError("bank_payment_due_months");
                  }}
                  aria-invalid={Boolean(errors.bank_payment_due_months)}
                  aria-describedby="finance-bank-payment-due-months-help finance-bank-payment-due-months-error"
                />
                <p
                  id="finance-bank-payment-due-months-help"
                  className={settingsHelperClass}
                >
                  {t("branding.finance.bankPaymentDueMonthsHint")}
                </p>
                {errors.bank_payment_due_months && (
                  <p
                    id="finance-bank-payment-due-months-error"
                    role="alert"
                    className={settingsErrorClass}
                  >
                    {errors.bank_payment_due_months}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="cash-payment-due-months" className={settingsLabelClass}>
                  {t("branding.finance.cashPaymentDueMonths")}
                </label>
                <input
                  id="cash-payment-due-months"
                  type="number"
                  min="1"
                  max="100"
                  className={inputClass(errors.cash_payment_due_months)}
                  value={draft.cash_payment_due_months ?? 6}
                  onChange={(event) => {
                    setField("cash_payment_due_months", event.target.value);
                    clearError("cash_payment_due_months");
                  }}
                  aria-invalid={Boolean(errors.cash_payment_due_months)}
                  aria-describedby="cash-payment-due-months-help cash-payment-due-months-error"
                />
                <p id="cash-payment-due-months-help" className={settingsHelperClass}>
                  {t("branding.finance.cashPaymentDueMonthsHint")}
                </p>
                {errors.cash_payment_due_months && (
                  <p
                    id="cash-payment-due-months-error"
                    role="alert"
                    className={settingsErrorClass}
                  >
                    {errors.cash_payment_due_months}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-line pt-[18px]">
            <h3 className={settingsSubsectionTitleClass}>
              {t("branding.finance.documentsTitle")}
            </h3>
            <div className="mt-1">
              <Toggle
                checked={Boolean(draft.require_identity_document)}
                onChange={(value) =>
                  setField("require_identity_document", value)
                }
                label={t("branding.finance.requireIdentity")}
                description={t("branding.finance.requireIdentityHint")}
              />
              <Toggle
                checked={Boolean(draft.require_tax_document)}
                onChange={(value) => setField("require_tax_document", value)}
                label={t("branding.finance.requireTax")}
                description={t("branding.finance.requireTaxHint")}
              />
            </div>
          </div>

          {!inShell && (
            <SettingsSaveBar
              visible={dirty}
              saving={saving}
              saveDisabled={saving || loading}
              onDiscard={handleDiscard}
              onSave={submitDraft}
              labels={{
                unsaved: t("settings.saveBar.unsaved"),
                discard: t("settings.saveBar.discard"),
                save: t("settings.saveBar.save"),
                saving: t("settings.saveBar.saving"),
              }}
            />
          )}
        </form>
      )}
    </SettingsSection>
  );
}

export default FinanceSettingsForm;
