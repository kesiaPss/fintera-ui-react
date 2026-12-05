import { useMemo } from "react";
import PropTypes from "prop-types";
import { addMonths } from "date-fns";
import { useLocale } from "@/contexts/LocaleContext";
import { Card, SegmentedControl, Slider } from "@/shared/ui";
import ReserveStepFooter from "./ReserveStepFooter";
import { CheckIcon } from "./ReserveIcons";
import {
  buildBalancePlan,
  buildPaymentPlan,
  buildPreviewPlan,
  formatCurrency,
  formatDate,
  percentOf,
} from "./reserveMath";

function ScheduleRow({ label, when, amount, strong = false }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_96px_90px] items-center gap-2 text-label">
      <span
        className={
          strong ? "truncate font-bold text-ink" : "truncate text-ink-2"
        }
      >
        {label}
      </span>
      <span className="truncate text-right text-micro font-medium text-ink-3">
        {when}
      </span>
      <span className="truncate text-right font-bold tabular-nums text-ink">
        {amount}
      </span>
    </div>
  );
}

ScheduleRow.propTypes = {
  label: PropTypes.node.isRequired,
  when: PropTypes.node,
  amount: PropTypes.node,
  strong: PropTypes.bool,
};

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-micro font-medium text-danger">
      {message}
    </p>
  );
}

FieldError.propTypes = {
  message: PropTypes.node,
};

// The reserve slider is shared by every modality: direct and bank bound it
// with the (chosen) prima, and cash now does the same with its declared
// prima passed through minReserve/safeReserveMax.
function ReserveAmountSlider({
  reserve,
  safeReserveMin,
  safeReserveMax,
  reservationMinPercent,
  currency,
  error,
  onChange,
  t,
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Slider
        label={t("reservations.sellerWizard.reserveSlider.label")}
        description={t("reservations.sellerWizard.reserveSlider.description")}
        value={Number(reserve) || 0}
        min={safeReserveMin}
        max={safeReserveMax}
        step={1000}
        onChange={(value) => onChange(String(value))}
        formatValue={(value) => formatCurrency(value, currency)}
        minLabel={t("reservations.sellerWizard.reserveSlider.min", {
          amount: formatCurrency(safeReserveMin, currency),
          percent: reservationMinPercent,
        })}
        maxLabel={t("reservations.sellerWizard.reserveSlider.max", {
          amount: formatCurrency(safeReserveMax, currency),
        })}
        notice={t("reservations.sellerWizard.reserveSlider.notice")}
        invalid={!!error}
        ariaLabel={t("reservations.sellerWizard.reserveSlider.label")}
      />
      <FieldError message={error} />
    </div>
  );
}

ReserveAmountSlider.propTypes = {
  reserve: PropTypes.number,
  safeReserveMin: PropTypes.number,
  safeReserveMax: PropTypes.number,
  reservationMinPercent: PropTypes.number,
  currency: PropTypes.string,
  error: PropTypes.node,
  onChange: PropTypes.func.isRequired,
  t: PropTypes.func.isRequired,
};

function PrimaSlider({
  prima,
  price,
  safePrimaMin,
  safePrimaMax,
  downPaymentMinPercent,
  downPaymentMaxPercent,
  currency,
  error,
  onChange,
  t,
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Slider
        label={t("reservations.sellerWizard.primaSlider.label")}
        description={t("reservations.sellerWizard.primaSlider.description")}
        value={Number(prima) || safePrimaMin}
        min={safePrimaMin}
        max={safePrimaMax}
        step={1000}
        onChange={(value) => onChange(String(value))}
        formatValue={(value) => formatCurrency(value, currency)}
        valueBadge={`${percentOf(Number(prima) || safePrimaMin, price)}%`}
        minLabel={t("reservations.sellerWizard.primaSlider.min", {
          percent: downPaymentMinPercent,
          amount: formatCurrency(safePrimaMin, currency),
        })}
        maxLabel={t("reservations.sellerWizard.primaSlider.max", {
          percent: downPaymentMaxPercent,
          amount: formatCurrency(safePrimaMax, currency),
        })}
        invalid={!!error}
        ariaLabel={t("reservations.sellerWizard.primaSlider.label")}
      />
      <FieldError message={error} />
    </div>
  );
}

PrimaSlider.propTypes = {
  prima: PropTypes.number,
  price: PropTypes.number,
  safePrimaMin: PropTypes.number,
  safePrimaMax: PropTypes.number,
  downPaymentMinPercent: PropTypes.number,
  downPaymentMaxPercent: PropTypes.number,
  currency: PropTypes.string,
  error: PropTypes.node,
  onChange: PropTypes.func.isRequired,
  t: PropTypes.func.isRequired,
};

function ReserveStepFinancing({
  financingType,
  onFinancingTypeChange,
  onPaymentTermChange,
  onReserveAmountChange,
  onDownPaymentChange,
  maxPaymentDate,
  errors,
  currency,
  price,
  reserve,
  prima,
  term,
  minPrimaAmount,
  maxPrimaAmount,
  minReserve,
  reservationMinPercent,
  downPaymentMinPercent,
  downPaymentMaxPercent,
  paymentTermMin,
  paymentTermMax,
  holdHours,
  downPaymentDueDays,
  bankPaymentDueMonths = 4,
  preview = null,
}) {
  const { t } = useLocale();
  const isDirect = financingType === "direct";
  const isBank = financingType === "bank";
  const isCash = financingType === "cash";
  const localPlan = useMemo(() => {
    if (isDirect) {
      return buildPaymentPlan({
        price,
        prima,
        reserve,
        term,
        downPaymentDueDays,
      });
    }
    return buildBalancePlan({
      price,
      reserve,
      prima,
      maxPaymentDate,
      financingType,
      downPaymentDueDays,
    });
  }, [
    isDirect,
    price,
    prima,
    reserve,
    term,
    downPaymentDueDays,
    maxPaymentDate,
    financingType,
  ]);
  // While the preview is pending, failed, or unavailable the table keeps
  // rendering the local plan, so the section never goes blank.
  const plan = useMemo(() => buildPreviewPlan(preview) || localPlan, [
    preview,
    localPlan,
  ]);

  // Bank and cash bound the reserve with the declared prima; direct bounds it
  // with the minimum (unchanged prima at that point).
  const safePrimaMin = Math.max(Number(minPrimaAmount) || 0, 0);
  const safePrimaMax = Math.max(Number(maxPrimaAmount) || 0, safePrimaMin);
  const effectivePrima = Number(prima) || safePrimaMin;
  const safeReserveMax = Math.max(effectivePrima, 0);
  const safeReserveMin = Math.min(
    Math.max(Number(minReserve) || 0, 0),
    safeReserveMax
  );
  const safeTermMin = Math.max(Number(paymentTermMin) || 1, 1);
  const safeTermMax = Math.max(Number(paymentTermMax) || safeTermMin, safeTermMin);
  const safeBankPaymentDueMonths = Math.max(Math.trunc(Number(bankPaymentDueMonths) || 0), 0);
  const bankBalanceEstimateDate = useMemo(
    () => addMonths(new Date(), safeBankPaymentDueMonths),
    [safeBankPaymentDueMonths]
  );

  return (
    <Card bodyClassName="flex flex-col gap-[18px] p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-section font-bold text-ink">
          {t("reservations.sellerWizard.financingTitle")}
        </h2>
        <p className="text-body font-medium text-ink-3">
          {t("reservations.sellerWizard.financingSubtitle")}
        </p>
      </div>

      <SegmentedControl
        value={financingType}
        onChange={onFinancingTypeChange}
        options={[
          { value: "direct", label: t("reservations.direct") },
          { value: "bank", label: t("reservations.bank") },
          { value: "cash", label: t("reservations.cash") },
        ]}
      />

      {isDirect ? (
        <div className="flex flex-col gap-5">
          <ReserveAmountSlider
            reserve={reserve}
            safeReserveMin={safeReserveMin}
            safeReserveMax={safeReserveMax}
            reservationMinPercent={reservationMinPercent}
            currency={currency}
            error={errors.reserveAmount}
            onChange={onReserveAmountChange}
            t={t}
          />

          <div className="flex flex-col gap-1.5">
            <Slider
              label={t("reservations.sellerWizard.termSlider.label")}
              description={t("reservations.sellerWizard.termSlider.description", {
                min: safeTermMin,
                max: safeTermMax,
              })}
              value={Number(term) || safeTermMin}
              min={safeTermMin}
              max={safeTermMax}
              step={1}
              onChange={(value) => onPaymentTermChange(String(value))}
              formatValue={(value) =>
                t("reservations.sellerWizard.termSlider.value", { count: value })
              }
              minLabel={t("reservations.sellerWizard.termSlider.min", {
                min: safeTermMin,
              })}
              maxLabel={t("reservations.sellerWizard.termSlider.max", {
                max: safeTermMax,
              })}
              invalid={!!errors.paymentTerm}
              ariaLabel={t("reservations.sellerWizard.termSlider.label")}
            />
            <FieldError message={errors.paymentTerm} />
          </div>

          <PrimaSlider
            prima={prima}
            price={price}
            safePrimaMin={safePrimaMin}
            safePrimaMax={safePrimaMax}
            downPaymentMinPercent={downPaymentMinPercent}
            downPaymentMaxPercent={downPaymentMaxPercent}
            currency={currency}
            error={errors.downPayment}
            onChange={onDownPaymentChange}
            t={t}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <ReserveAmountSlider
            reserve={reserve}
            safeReserveMin={safeReserveMin}
            safeReserveMax={safeReserveMax}
            reservationMinPercent={reservationMinPercent}
            currency={currency}
            error={errors.reserveAmount}
            onChange={onReserveAmountChange}
            t={t}
          />

          <PrimaSlider
            prima={prima}
            price={price}
            safePrimaMin={safePrimaMin}
            safePrimaMax={safePrimaMax}
            downPaymentMinPercent={downPaymentMinPercent}
            downPaymentMaxPercent={downPaymentMaxPercent}
            currency={currency}
            error={errors.downPayment}
            onChange={onDownPaymentChange}
            t={t}
          />

          {isCash && (
            <p className="text-micro font-medium text-ink-3">
              {t("reservations.sellerWizard.cashMonthsDueDate", {
                date: maxPaymentDate ? formatDate(maxPaymentDate) : "—",
              })}
            </p>
          )}
        </div>
      )}

      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-label font-bold text-ink-2">
            {t("reservations.sellerWizard.paymentPlan")}
          </p>
          <p className="text-micro font-medium text-ink-3">
            {t("reservations.sellerWizard.paymentCount", {
              count: plan.paymentCount,
            })}
          </p>
        </div>

        <div className="flex flex-col gap-1.5 rounded-control bg-surface-2 p-3">
          <ScheduleRow
            label={t("reservations.sellerWizard.reserveRow")}
            when={
              plan.reserveDate
                ? formatDate(plan.reserveDate)
                : t("reservations.sellerWizard.today")
            }
            amount={formatCurrency(plan.reserveAmount, currency)}
            strong
          />

          {plan.primaBalance > 0 && (
            <ScheduleRow
              label={t("reservations.sellerWizard.primaComplement")}
              when={
                plan.primaDate
                  ? formatDate(plan.primaDate)
                  : t("reservations.sellerWizard.today")
              }
              amount={formatCurrency(plan.primaBalance, currency)}
            />
          )}

          {isDirect && plan.term >= 1 && (
            <ScheduleRow
              label={t("reservations.sellerWizard.installmentRow", {
                index: 1,
                total: plan.term,
              })}
              when={formatDate(plan.firstDate)}
              amount={formatCurrency(plan.firstAmount, currency)}
            />
          )}

          {isDirect && plan.term >= 2 && (
            <ScheduleRow
              label={t("reservations.sellerWizard.installmentRow", {
                index: 2,
                total: plan.term,
              })}
              when={formatDate(plan.secondDate)}
              amount={formatCurrency(plan.secondAmount, currency)}
            />
          )}

          {isDirect && plan.term >= 3 && (
            <ScheduleRow
              label={
                plan.remainingCount === 1
                  ? t("reservations.sellerWizard.installmentRow", {
                      index: 3,
                      total: plan.term,
                    })
                  : t("reservations.sellerWizard.remainingInstallments", {
                      total: plan.term,
                    })
              }
              when={t(
                plan.remainingCount === 1
                  ? "reservations.sellerWizard.remainingCountOne"
                  : "reservations.sellerWizard.remainingCount",
                { count: plan.remainingCount }
              )}
              amount={formatCurrency(plan.remainingAmount, currency)}
            />
          )}

          {!isDirect && (
            <ScheduleRow
              label={t("reservations.sellerWizard.balanceRow")}
              when={
                isBank
                  ? t("reservations.sellerWizard.balanceCoordinatedWithBank")
                  : plan.balanceDate
                    ? formatDate(plan.balanceDate)
                    : t("reservations.sellerWizard.today")
              }
              amount={formatCurrency(plan.balance, currency)}
            />
          )}
        </div>

        {isDirect && plan.term > 0 && (
          <p className="text-micro font-medium text-ink-3">
            {t("reservations.sellerWizard.paymentHint", {
              count: plan.term,
              day: plan.dueDay,
            })}
          </p>
        )}

        {isBank && (
          <p className="text-micro font-medium text-ink-3">
            {t("reservations.sellerWizard.bankBalanceEstimate", {
              date: formatDate(bankBalanceEstimateDate),
              months: safeBankPaymentDueMonths,
            })}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-1.5">
        <p className="text-label font-bold text-ink-2">
          {t("reservations.sellerWizard.conditions")}
        </p>
        <ul className="flex flex-col gap-1.5">
          {[
            t("reservations.sellerWizard.conditionRate"),
            t("reservations.sellerWizard.conditionHold", { hours: holdHours }),
            t("reservations.sellerWizard.conditionAdjust"),
          ].map((condition) => (
            <li
              key={condition}
              className="flex items-center gap-2 text-label text-ink-2"
            >
              <CheckIcon className="h-3.5 w-3.5 shrink-0 text-brand-mid" />
              <span>{condition}</span>
            </li>
          ))}
        </ul>
      </section>

      <ReserveStepFooter
        note={t("reservations.sellerWizard.documentsNextStep")}
        holdHours={holdHours}
      />
    </Card>
  );
}

ReserveStepFinancing.propTypes = {
  financingType: PropTypes.string.isRequired,
  onFinancingTypeChange: PropTypes.func.isRequired,
  onPaymentTermChange: PropTypes.func.isRequired,
  onReserveAmountChange: PropTypes.func.isRequired,
  onDownPaymentChange: PropTypes.func.isRequired,
  maxPaymentDate: PropTypes.string,
  errors: PropTypes.object.isRequired,
  currency: PropTypes.string,
  price: PropTypes.number,
  reserve: PropTypes.number,
  prima: PropTypes.number,
  term: PropTypes.number,
  minPrimaAmount: PropTypes.number,
  maxPrimaAmount: PropTypes.number,
  minReserve: PropTypes.number,
  reservationMinPercent: PropTypes.number,
  downPaymentMinPercent: PropTypes.number,
  downPaymentMaxPercent: PropTypes.number,
  paymentTermMin: PropTypes.number,
  paymentTermMax: PropTypes.number,
  holdHours: PropTypes.number,
  downPaymentDueDays: PropTypes.number,
  bankPaymentDueMonths: PropTypes.number,
  preview: PropTypes.object,
};

export default ReserveStepFinancing;
