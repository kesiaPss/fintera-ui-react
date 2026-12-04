import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Banner, Button, Dialog, FileUpload, Input } from "@/shared/ui";
import { useLocale } from "@/contexts/LocaleContext";
import { money, paymentLateFee, paymentTypeLabel } from "../utils/format";
function FieldLabel({ children, htmlFor }) {
  return (
    <label
      htmlFor={htmlFor}
      className="text-micro font-semibold uppercase tracking-wide text-ink-3"
    >
      {children}
    </label>
  );
}

FieldLabel.propTypes = {
  children: PropTypes.node,
  htmlFor: PropTypes.string,
};

const todayInputValue = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

function RegisterCollectionPanel({
  open,
  target,
  uploading,
  onClose,
  onSubmit,
  onWhatsApp,
}) {
  const { t } = useLocale();
  const contract = target?.contract;
  const row = target?.row;
  const payment = target?.payment;

  const [receipt, setReceipt] = useState(null);
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayInputValue);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const expected = Number(payment?.amount || 0);
  const lateFee = paymentLateFee(payment);
  const total = expected + lateFee;

  useEffect(() => {
    if (!open) return;
    setReceipt(null);
    setAmount(total > 0 ? String(total) : "");
    setPaymentDate(todayInputValue());
    setReference("");
    setNote("");
    // Reset only when the panel opens or the payment changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, payment?.id]);

  const received = Number(amount || 0);
  const balanceAfter = Math.abs(Number(contract?.balance || 0)) - received;

  const clientName =
    contract?.applicant_name || row?.applicant_name || t("seller.unnamedClient");
  const installmentIndex =
    payment?.installment_number ?? payment?.number ?? null;
  const installmentCount =
    contract?.installments_count ??
    contract?.total_installments ??
    contract?.payment_schedule?.length ??
    null;

  const contextLine = useMemo(() => {
    const concept = payment ? paymentTypeLabel(payment, t) : "";
    if (installmentIndex && installmentCount) {
      return `${t("seller.installmentOf", {
        index: installmentIndex,
        total: installmentCount,
      })} · ${concept}`;
    }
    return concept;
  }, [installmentCount, installmentIndex, payment, t]);

  const canSubmit = Boolean(
    payment?.id && receipt && Number.isFinite(received) && received > 0
  );

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!uploading) onClose?.();
      }}
      side="right"
      title={t("seller.registerCollection")}
      description={
        contract?.id ? `#${contract.id} · ${clientName}` : clientName
      }
      footer={
        <div className="flex w-full flex-col gap-2">
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={uploading} onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button
              loading={uploading}
              disabled={!canSubmit}
              onClick={() =>
                onSubmit?.({
                  receipt,
                  amount: received,
                  method: "transfer",
                  paymentDate,
                  reference: reference.trim(),
                  note: note.trim(),
                })
              }
            >
              {t("seller.registerCollection")}
            </Button>
          </div>
          {payment && (
            <button
              type="button"
              onClick={() => onWhatsApp?.(target)}
              className="self-center text-label font-semibold text-brand hover:underline"
            >
              {t("seller.sendReminder")}
            </button>
          )}
        </div>
      }
    >
      {target && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface-2 p-3">
            <div>
              <p className="text-label font-semibold text-ink">
                {clientName}
              </p>
              <p className="mt-0.5 text-micro text-ink-3">
                {[contextLine, row?.project_name, row?.lot_name]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {row?.status === "overdue" || payment?.status === "overdue" ? (
              <span className="rounded-md bg-danger-soft px-1.5 py-0.5 text-micro font-bold text-danger">
                {t("seller.overduePayment")}
              </span>
            ) : null}
          </div>

          <section className="rounded-control border border-line bg-surface-2 p-3">
            <h3 className="text-micro font-bold uppercase tracking-wide text-ink-3">
              {t("seller.expectedAmounts")}
            </h3>
            <dl className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-label text-ink-2">
                  {t("seller.installmentAmount")}
                </dt>
                <dd className="text-label font-semibold tabular-nums text-ink">
                  {money(expected)}
                </dd>
              </div>
              {lateFee > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-label text-ink-2">
                    {t("seller.lateInterest", {
                      days: payment?.overdue_days ?? "",
                    })}
                  </dt>
                  <dd className="text-label font-semibold tabular-nums text-warning">
                    + {money(lateFee)}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 border-t border-line pt-1.5">
                <dt className="text-label font-semibold text-ink">
                  {t("seller.expectedTotal")}
                </dt>
                <dd className="text-label font-bold tabular-nums text-ink">
                  {money(total)}
                </dd>
              </div>
            </dl>
          </section>

          {!payment && (
            <Banner tone="warning">{t("seller.noPendingInstallment")}</Banner>
          )}

          {payment && (
            <>
              <div>
                <FieldLabel htmlFor="collection-amount">
                  {t("seller.receivedAmount")}
                </FieldLabel>
                <Input
                  id="collection-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="mt-1"
                />
                <p className="mt-1 text-micro text-ink-3">
                  {t("seller.receivedAmountHint")}
                </p>
              </div>

              <div>
                <FieldLabel>{t("seller.method")}</FieldLabel>
                <div className="mt-1 flex items-center justify-between gap-2 rounded-control border border-line bg-surface-2 px-3 py-2">
                  <span className="text-label font-semibold text-ink">
                    {t("seller.methodTransfer")}
                  </span>
                  <span className="text-micro text-ink-3">
                    {t("seller.methodOnlyTransfers")}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="collection-date">
                    {t("seller.paymentDate")}
                  </FieldLabel>
                  <Input
                    id="collection-date"
                    type="date"
                    value={paymentDate}
                    onChange={(event) => setPaymentDate(event.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="collection-reference">
                    {t("seller.reference")}
                  </FieldLabel>
                  <Input
                    id="collection-reference"
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    placeholder={t("seller.referencePlaceholder")}
                    className="mt-1"
                  />
                </div>
              </div>

              <FileUpload
                label={t("seller.receipt")}
                accept="image/*,application/pdf"
                multiple={false}
                files={receipt ? [receipt] : []}
                onChange={(files) => setReceipt(files[0] || null)}
                hint={t("seller.receiptRequired")}
              />

              <div>
                <FieldLabel htmlFor="collection-note">
                  {t("seller.note")}
                </FieldLabel>
                <textarea
                  id="collection-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t("seller.notePlaceholder")}
                  rows={2}
                  className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-body text-ink placeholder:text-ink-3 focus:border-brand focus:outline-none"
                />
              </div>

              <Banner tone="info">{t("seller.collectionNotice")}</Banner>

              <section className="rounded-control border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-micro text-ink-3">
                    {t("seller.appliesTo")}
                  </span>
                  <span className="text-label font-semibold text-ink">
                    {paymentTypeLabel(payment, t)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-micro text-ink-3">
                    {t("seller.balanceAfter")}
                  </span>
                  <span className="text-label font-bold tabular-nums text-ink">
                    {money(balanceAfter)}
                  </span>
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </Dialog>
  );
}

RegisterCollectionPanel.propTypes = {
  open: PropTypes.bool,
  target: PropTypes.shape({
    contract: PropTypes.object,
    row: PropTypes.object,
    payment: PropTypes.object,
  }),
  uploading: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onWhatsApp: PropTypes.func,
};

export default RegisterCollectionPanel;
