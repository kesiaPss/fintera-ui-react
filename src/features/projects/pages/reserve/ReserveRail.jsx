import PropTypes from "prop-types";
import { useLocale } from "@/contexts/LocaleContext";
import { Button, Card, Chip } from "@/shared/ui";
import ReserveSellerCard from "./ReserveSellerCard";
import { CheckIcon } from "./ReserveIcons";
import { formatCurrency, formatDate, percentOf } from "./reserveMath";

function ReserveRail({
  step,
  price,
  reserve,
  prima,
  term,
  monthly,
  financingType,
  maxPaymentDate,
  currency,
  lot,
  projectName,
  lotMeta,
  lotStatusTone,
  lotStatusLabel,
  assignedSeller,
  isSeller,
  submitting,
  onPrimary,
  onSaveDraft,
  savedAt,
}) {
  const { t } = useLocale();
  const isDirect = financingType === "direct";
  const isBank = financingType === "bank";
  const isCash = financingType === "cash";
  // Bank and cash both declare a prima: the balance is always price − prima.
  const balance = Math.max(Number(price) - Number(prima), 0);
  const primaPercent = percentOf(prima, price);
  const primaryLabel =
    step === 0
      ? t("reservations.sellerWizard.continueFinancing")
      : step === 1
        ? t("reservations.sellerWizard.continueDocuments")
        : t("reservations.sellerWizard.createReservation");
  const lotTitle = lot?.name || t("reservations.lot");

  return (
    <aside className="flex min-w-0 flex-col gap-3.5 lg:sticky lg:top-[88px] lg:self-start">
      <Card
        title={t("reservations.sellerWizard.summary")}
        bodyClassName="flex flex-col gap-3 p-5"
      >
        <div className="flex items-center justify-between gap-3 text-body">
          <span className="text-ink-2">
            {t("reservations.sellerWizard.price")}
          </span>
          <span className="font-semibold tabular-nums text-ink">
            {formatCurrency(price, currency)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-body">
          <span className="text-ink-2">
            {t("reservations.sellerWizard.reserveCreditable")}
          </span>
          <span className="font-semibold tabular-nums text-ink">
            {formatCurrency(reserve, currency)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-body">
          <span className="text-ink-2">
            {t("reservations.sellerWizard.primaLabel", {
              percent: primaPercent,
            })}
          </span>
          <span className="font-bold tabular-nums text-ink">
            {formatCurrency(prima, currency)}
          </span>
        </div>

        <div className="h-px w-full bg-line" />

        <div>
          <p className="text-label font-semibold text-ink-3">
            {t("reservations.sellerWizard.balanceToFinance")}
          </p>
          <p className="mt-0.5 text-[22px] font-bold leading-7 tabular-nums tracking-tight text-ink">
            {formatCurrency(balance, currency)}
          </p>
          {isDirect ? (
            term > 0 && monthly ? (
              <p className="text-label text-ink-2">
                {t("reservations.sellerWizard.installmentsOf", {
                  count: term,
                  amount: formatCurrency(monthly, currency),
                })}
              </p>
            ) : null
          ) : isBank ? (
            <p className="text-label text-ink-2">
              {t("reservations.sellerWizard.balanceCoordinatedWithBank")}
            </p>
          ) : (
            <p className="text-label text-ink-2">
              {t("reservations.sellerWizard.balanceDueBy")}{" "}
              <span className="font-semibold text-ink">
                {maxPaymentDate ? formatDate(maxPaymentDate) : "—"}
              </span>
            </p>
          )}
          <p className="mt-1 text-micro font-medium text-ink-3">
            {t("reservations.sellerWizard.rateNote")}
          </p>
        </div>

        <div className="mt-1 flex flex-col gap-2">
          <Button
            type="button"
            onClick={onPrimary}
            loading={step === 2 && submitting}
            disabled={submitting}
            className="w-full"
          >
            {primaryLabel}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onSaveDraft}
            disabled={submitting}
            className="w-full"
          >
            {t("reservations.sellerWizard.saveDraft")}
          </Button>
          {savedAt && (
            <p className="flex items-center justify-center gap-1.5 text-micro font-semibold text-brand-strong">
              <CheckIcon className="h-3.5 w-3.5" />
              {t("reservations.sellerWizard.saved")}
            </p>
          )}
        </div>
      </Card>

      <Card bodyClassName="flex flex-col gap-1.5 p-[18px]">
        <p className="text-[11px] font-bold uppercase tracking-[0.6px] text-ink-3">
          {t("reservations.sellerWizard.selectedLot")}
        </p>
        <p className="truncate text-body font-bold text-ink">
          {lotTitle}
          {projectName ? ` · ${projectName}` : ""}
        </p>
        {lotMeta && (
          <p className="truncate text-label font-medium text-ink-3">{lotMeta}</p>
        )}
        <div className="mt-1 flex items-center justify-between gap-3">
          <span className="text-label font-bold tabular-nums text-ink">
            {formatCurrency(price, currency)}
          </span>
          {lotStatusLabel && (
            <Chip tone={lotStatusTone}>{lotStatusLabel}</Chip>
          )}
        </div>
      </Card>

      <Card bodyClassName="p-[18px]">
        <ReserveSellerCard seller={assignedSeller} isSeller={isSeller} />
      </Card>
    </aside>
  );
}

ReserveRail.propTypes = {
  step: PropTypes.number.isRequired,
  price: PropTypes.number,
  reserve: PropTypes.number,
  prima: PropTypes.number,
  term: PropTypes.number,
  monthly: PropTypes.number,
  financingType: PropTypes.string,
  maxPaymentDate: PropTypes.string,
  currency: PropTypes.string,
  lot: PropTypes.object,
  projectName: PropTypes.string,
  lotMeta: PropTypes.string,
  lotStatusTone: PropTypes.string,
  lotStatusLabel: PropTypes.node,
  assignedSeller: PropTypes.object,
  isSeller: PropTypes.bool,
  submitting: PropTypes.bool,
  onPrimary: PropTypes.func.isRequired,
  onSaveDraft: PropTypes.func.isRequired,
  savedAt: PropTypes.number,
};

export default ReserveRail;
