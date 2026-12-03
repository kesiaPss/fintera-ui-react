import { useMemo } from "react";
import PropTypes from "prop-types";
import { useLocale } from "@/contexts/LocaleContext";
import { Card, Field, Input, SegmentedControl, Slider } from "@/shared/ui";
import ReserveStepFooter from "./ReserveStepFooter";
import { CheckIcon } from "./ReserveIcons";
import {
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

function ReserveStepFinancing({
  financingType,
  onFinancingTypeChange,
  onPaymentTermChange,
  reserveAmount,
  onReserveAmountChange,
  onDownPaymentChange,
  maxPaymentDate,
  onMaxPaymentDateChange,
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
  preview = null,
}) {
  const { t } = useLocale();
  const isDirect = financingType === "direct";
  const localPlan = useMemo(
    () =>
      buildPaymentPlan({
        price,
        prima,
        reserve,
        term,
        downPaymentDueDays,
      }),
    [price, prima, reserve, term, downPaymentDueDays]
  );
  // While the preview is pending, failed, or unavailable the table keeps
  // rendering the local plan, so the section never goes blank.
  const plan = useMemo(() => buildPreviewPlan(preview) || localPlan, [
    preview,
    localPlan,
  ]);

  const safeReserveMax = Math.max(Number(prima) || 0, 0);
  const safeReserveMin = Math.min(
    Math.max(Number(minReserve) || 0, 0),
    safeReserveMax
  );
  const safePrimaMin = Math.max(Number(minPrimaAmount) || 0, 0);
  const safePrimaMax = Math.max(Number(maxPrimaAmount) || 0, safePrimaMin);
  const safeTermMin = Math.max(Number(paymentTermMin) || 1, 1);
  const safeTermMax = Math.max(Number(paymentTermMax) || safeTermMin, safeTermMin);
  const todayIso = new Date().toISOString().slice(0, 10);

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
          <div className="flex flex-col gap-1.5">
            <Slider
              label={t("reservations.sellerWizard.reserveSlider.label")}
              description={t(
                "reservations.sellerWizard.reserveSlider.description"
              )}
              value={Number(reserve) || 0}
              min={safeReserveMin}
              max={safeReserveMax}
              step={1000}
              onChange={(value) => onReserveAmountChange(String(value))}
              formatValue={(value) => formatCurrency(value, currency)}
              minLabel={t("reservations.sellerWizard.reserveSlider.min", {
                amount: formatCurrency(safeReserveMin, currency),
                percent: reservationMinPercent,
              })}
              maxLabel={t("reservations.sellerWizard.reserveSlider.max", {
                amount: formatCurrency(safeReserveMax, currency),
              })}
              notice={t("reservations.sellerWizard.reserveSlider.notice")}
              invalid={!!errors.reserveAmount}
              ariaLabel={t("reservations.sellerWizard.reserveSlider.label")}
            />
            {errors.reserveAmount && (
              <p role="alert" className="text-micro font-medium text-danger">
                {errors.reserveAmount}
              </p>
            )}
          </div>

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
            {errors.paymentTerm && (
              <p role="alert" className="text-micro font-medium text-danger">
                {errors.paymentTerm}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Slider
              label={t("reservations.sellerWizard.primaSlider.label")}
              description={t(
                "reservations.sellerWizard.primaSlider.description"
              )}
              value={Number(prima) || safePrimaMin}
              min={safePrimaMin}
              max={safePrimaMax}
              step={1000}
              onChange={(value) => onDownPaymentChange(String(value))}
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
              invalid={!!errors.downPayment}
              ariaLabel={t("reservations.sellerWizard.primaSlider.label")}
            />
            {errors.downPayment && (
              <p role="alert" className="text-micro font-medium text-danger">
                {errors.downPayment}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label={t("reservations.reserveAmount", { currency })}
            required
            error={errors.reserveAmount}
          >
            <Input
              type="number"
              value={reserveAmount}
              onChange={(event) =>
                onReserveAmountChange(event.target.value)
              }
              required
              min={1}
              invalid={!!errors.reserveAmount}
            />
          </Field>

          <Field
            label={t("reservations.maxPaymentDate")}
            required
            error={errors.maxPaymentDate}
            hint={t("reservations.maxPaymentDateDescription")}
          >
            <Input
              type="date"
              value={maxPaymentDate}
              onChange={(event) => onMaxPaymentDateChange(event.target.value)}
              required
              min={todayIso}
              invalid={!!errors.maxPaymentDate}
            />
          </Field>
        </div>
      )}

      {isDirect && (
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
                when={formatDate(plan.primaDate)}
                amount={formatCurrency(plan.primaBalance, currency)}
              />
            )}

            {plan.term >= 1 && (
              <ScheduleRow
                label={t("reservations.sellerWizard.installmentRow", {
                  index: 1,
                  total: plan.term,
                })}
                when={formatDate(plan.firstDate)}
                amount={formatCurrency(plan.firstAmount, currency)}
              />
            )}

            {plan.term >= 2 && (
              <ScheduleRow
                label={t("reservations.sellerWizard.installmentRow", {
                  index: 2,
                  total: plan.term,
                })}
                when={formatDate(plan.secondDate)}
                amount={formatCurrency(plan.secondAmount, currency)}
              />
            )}

            {plan.term >= 3 && (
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
          </div>

          {plan.term > 0 && (
            <p className="text-micro font-medium text-ink-3">
              {t("reservations.sellerWizard.paymentHint", {
                count: plan.term,
                day: plan.dueDay,
              })}
            </p>
          )}
        </section>
      )}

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
  reserveAmount: PropTypes.string,
  onReserveAmountChange: PropTypes.func.isRequired,
  onDownPaymentChange: PropTypes.func.isRequired,
  maxPaymentDate: PropTypes.string,
  onMaxPaymentDateChange: PropTypes.func.isRequired,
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
  preview: PropTypes.object,
};

export default ReserveStepFinancing;
