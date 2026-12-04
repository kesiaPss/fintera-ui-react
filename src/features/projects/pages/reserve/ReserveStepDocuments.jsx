import PropTypes from "prop-types";
import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { Button, Card, Chip } from "@/shared/ui";
import { formatBytes } from "../../components/media/mediaFiles";
import ReserveStepFooter from "./ReserveStepFooter";
import {
  CheckIcon,
  FileCheckIcon,
  FileTextIcon,
  InfoIcon,
  PenLineIcon,
  UploadIcon,
} from "./ReserveIcons";
import { formatCurrency } from "./reserveMath";

const ACCEPT =
  "application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif";
const RECEIPT_ACCEPT = "application/pdf,image/jpeg,image/png";

const TYPE_KEYS = {
  savings: "paymentInstructions.typeSavings",
  checking: "paymentInstructions.typeChecking",
};

function UploadAction({
  id,
  label,
  ariaLabel,
  multiple = false,
  accept = ACCEPT,
  onFiles,
}) {
  return (
    <label
      htmlFor={id}
      className="inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-control border border-line-strong bg-surface px-2.5 text-micro font-semibold text-ink-2 transition-colors hover:bg-surface-2"
    >
      <UploadIcon />
      {label}
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        aria-label={ariaLabel}
        className="sr-only"
        onChange={onFiles}
      />
    </label>
  );
}

UploadAction.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.node.isRequired,
  ariaLabel: PropTypes.string,
  multiple: PropTypes.bool,
  accept: PropTypes.string,
  onFiles: PropTypes.func.isRequired,
};

function RequirementBadge({ required }) {
  const { t } = useLocale();
  return required ? (
    <Chip tone="info">{t("reservations.sellerWizard.requiredBadge")}</Chip>
  ) : (
    <Chip tone="neutral">{t("reservations.sellerWizard.optionalBadge")}</Chip>
  );
}

RequirementBadge.propTypes = {
  required: PropTypes.bool.isRequired,
};

function DocumentError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-micro font-medium text-danger">
      {message}
    </p>
  );
}

DocumentError.propTypes = {
  message: PropTypes.string,
};

function ReserveStepDocuments({
  dniDocument,
  onIdentityFileChange,
  onRemoveIdentity,
  rtnDocument,
  onRtnFileChange,
  onRemoveRtn,
  reservationReceipt,
  onReceiptFileChange,
  onRemoveReceipt,
  paymentAccounts = [],
  requirements = {},
  errors = {},
  reserve,
  currency,
  clientName,
  holdHours,
}) {
  const { t } = useLocale();
  const { showToast } = useToast();
  // Only required documents count toward the progress, so optional uploads
  // never block the reservation.
  const requiredTotal = [requirements.identity, requirements.tax].filter(
    Boolean
  ).length;
  const completedRequired =
    (requirements.identity && dniDocument ? 1 : 0) +
    (requirements.tax && rtnDocument ? 1 : 0);

  const buildShareText = (account) =>
    [
      `${t("paymentInstructions.bankName")}: ${account.bank_name || "—"}`,
      account.beneficiary_name
        ? `${t("paymentInstructions.holder")}: ${account.beneficiary_name}`
        : "",
      `${t("paymentInstructions.number")}: ${account.account_number || "—"}`,
      `${t("paymentInstructions.accountType")}: ${
        t(TYPE_KEYS[account.account_type] || "paymentInstructions.typeSavings")
      }`,
      `${t("projects.currency")}: ${account.currency || currency}`,
      Number(reserve) > 0
        ? `${t("reservations.sellerWizard.reserveDocTitle")}: ${formatCurrency(
            reserve,
            currency
          )}`
        : "",
      account.notes || "",
    ]
      .filter(Boolean)
      .join("\n");

  const handleCopyAccount = async (account) => {
    try {
      await navigator.clipboard.writeText(buildShareText(account));
      showToast(t("common.copiedToClipboard"), "success");
    } catch {
      showToast(t("reservations.sellerWizard.copyAccountError"), "error");
    }
  };

  return (
    <Card bodyClassName="flex flex-col gap-[18px] p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-section font-bold text-ink">
          {t("reservations.sellerWizard.documentsTitle")}
        </h2>
        <p className="text-body font-medium text-ink-3">
          {t("reservations.sellerWizard.documentsSubtitle")}
        </p>
      </div>

      <section className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-label font-bold text-ink-2">
            {t("reservations.sellerWizard.documentsSection")}
          </p>
          {requiredTotal > 0 && (
            <p className="text-micro font-medium text-ink-3">
              {t("reservations.sellerWizard.documentsProgress", {
                completed: completedRequired,
                total: requiredTotal,
              })}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface px-3.5 py-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand-strong">
            <FileCheckIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-label font-semibold text-ink">
              {t("reservations.sellerWizard.identityDocTitle")}
              <RequirementBadge required={Boolean(requirements.identity)} />
            </p>
            <p className="text-micro font-medium text-ink-3">
              {t("reservations.sellerWizard.identityDocDescription")}
            </p>
            {dniDocument && (
              <p className="truncate text-micro font-medium text-ink-3">
                {dniDocument.name} · {formatBytes(dniDocument.size)}
              </p>
            )}
            <DocumentError message={errors.dniDocument} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {dniDocument ? (
              <>
                <Chip tone="success" className="gap-1">
                  <CheckIcon className="h-3 w-3" />
                  {t("reservations.sellerWizard.ready")}
                </Chip>
                <button
                  type="button"
                  onClick={onRemoveIdentity}
                  aria-label={t("common.remove")}
                  title={t("common.remove")}
                  className="text-micro font-semibold text-ink-3 underline hover:text-danger"
                >
                  {t("common.remove")}
                </button>
              </>
            ) : (
              <UploadAction
                id="reservation-identity-upload"
                label={t("reservations.sellerWizard.upload")}
                ariaLabel={t("reservations.sellerWizard.identityDocTitle")}
                onFiles={onIdentityFileChange}
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface px-3.5 py-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-surface-2 text-ink-3">
            <FileTextIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-label font-semibold text-ink">
              {t("reservations.sellerWizard.rtnDocTitle")}
              <RequirementBadge required={Boolean(requirements.tax)} />
            </p>
            <p className="text-micro font-medium text-ink-3">
              {t("reservations.sellerWizard.rtnDocDescription")}
            </p>
            {rtnDocument && (
              <p className="truncate text-micro font-medium text-ink-3">
                {rtnDocument.name} · {formatBytes(rtnDocument.size)}
              </p>
            )}
            <DocumentError message={errors.rtnDocument} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {rtnDocument ? (
              <>
                <Chip tone="success" className="gap-1">
                  <CheckIcon className="h-3 w-3" />
                  {t("reservations.sellerWizard.ready")}
                </Chip>
                <button
                  type="button"
                  onClick={onRemoveRtn}
                  aria-label={t("common.remove")}
                  title={t("common.remove")}
                  className="text-micro font-semibold text-ink-3 underline hover:text-danger"
                >
                  {t("common.remove")}
                </button>
              </>
            ) : (
              <UploadAction
                id="reservation-rtn-upload"
                label={t("reservations.sellerWizard.uploadRtn")}
                ariaLabel={t("reservations.sellerWizard.rtnDocTitle")}
                onFiles={onRtnFileChange}
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface px-3.5 py-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-surface-2 text-ink-3">
            {reservationReceipt ? <FileCheckIcon /> : <FileTextIcon />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-label font-semibold text-ink">
              {t("reservations.sellerWizard.reserveDocTitle")}
              <RequirementBadge required={false} />
            </p>
            <p className="text-micro font-medium text-ink-3">
              {t("reservations.sellerWizard.reserveDocDescription", {
                currency,
                amount: formatCurrency(reserve, currency),
              })}
            </p>
            {reservationReceipt && (
              <p className="truncate text-micro font-medium text-ink-3">
                {reservationReceipt.name} ·{" "}
                {formatBytes(reservationReceipt.size)}
              </p>
            )}
            <p className="mt-1 flex items-start gap-1.5 text-micro font-medium text-ink-3">
              <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {t("reservations.sellerWizard.reserveDocNote")}
            </p>
            <DocumentError message={errors.reservationReceipt} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {reservationReceipt ? (
              <>
                <Chip tone="success" className="gap-1">
                  <CheckIcon className="h-3 w-3" />
                  {t("reservations.sellerWizard.ready")}
                </Chip>
                <button
                  type="button"
                  onClick={onRemoveReceipt}
                  aria-label={t("common.remove")}
                  title={t("common.remove")}
                  className="text-micro font-semibold text-ink-3 underline hover:text-danger"
                >
                  {t("common.remove")}
                </button>
              </>
            ) : (
              <UploadAction
                id="reservation-receipt-upload"
                label={t("reservations.sellerWizard.uploadReceipt")}
                ariaLabel={t("reservations.sellerWizard.reserveDocTitle")}
                accept={RECEIPT_ACCEPT}
                onFiles={onReceiptFileChange}
              />
            )}
          </div>
        </div>

        <p className="text-micro font-medium text-ink-3">
          {t("reservations.sellerWizard.documentsHint")}
        </p>
      </section>

      <section className="flex flex-col gap-2.5 border-t border-line pt-5">
        <p className="text-label font-bold text-ink-2">
          {t("reservations.sellerWizard.paymentAccountsTitle")}
        </p>
        <p className="text-micro font-medium text-ink-3">
          {t("reservations.sellerWizard.paymentAccountsSubtitle")}
        </p>
        {paymentAccounts.length === 0 ? (
          <p className="text-micro text-ink-3">
            {t("reservations.sellerWizard.noPaymentAccounts")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {paymentAccounts.map((account) => (
              <li
                key={account.id}
                className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-surface px-3.5 py-3"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-info-soft text-info">
                  <FileTextIcon />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-label font-semibold text-ink">
                    {account.bank_name || "—"}
                    {account.is_default && (
                      <Chip tone="success">
                        {t("paymentInstructions.defaultAccount")}
                      </Chip>
                    )}
                  </p>
                  <p className="truncate text-micro font-medium text-ink-3">
                    {[
                      t(
                        TYPE_KEYS[account.account_type] ||
                          "paymentInstructions.typeSavings"
                      ),
                      account.account_number || "—",
                      account.currency || currency,
                    ].join(" · ")}
                  </p>
                  {account.beneficiary_name && (
                    <p className="truncate text-micro text-ink-3">
                      {account.beneficiary_name}
                    </p>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopyAccount(account)}
                >
                  {t("reservations.sellerWizard.copyAccount")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2 border-t border-line pt-4">
        <p className="text-label font-bold text-ink-2">
          {t("reservations.sellerWizard.signatureTitle")}
        </p>
        <div className="flex items-start gap-2.5 rounded-control bg-surface-2 p-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand-strong">
            <PenLineIcon />
          </span>
          <p className="text-label font-medium text-ink-2">
            {t("reservations.sellerWizard.signatureNote", {
              client: clientName,
              hours: holdHours,
            })}
          </p>
        </div>
      </section>

      <ReserveStepFooter
        note={t("reservations.sellerWizard.signatureLater")}
        holdHours={holdHours}
      />
    </Card>
  );
}

ReserveStepDocuments.propTypes = {
  dniDocument: PropTypes.object,
  onIdentityFileChange: PropTypes.func.isRequired,
  onRemoveIdentity: PropTypes.func.isRequired,
  rtnDocument: PropTypes.object,
  onRtnFileChange: PropTypes.func.isRequired,
  onRemoveRtn: PropTypes.func.isRequired,
  reservationReceipt: PropTypes.object,
  onReceiptFileChange: PropTypes.func.isRequired,
  onRemoveReceipt: PropTypes.func.isRequired,
  paymentAccounts: PropTypes.array,
  requirements: PropTypes.shape({
    identity: PropTypes.bool,
    tax: PropTypes.bool,
  }),
  errors: PropTypes.object,
  reserve: PropTypes.number,
  currency: PropTypes.string,
  clientName: PropTypes.string,
  holdHours: PropTypes.number.isRequired,
};

export default ReserveStepDocuments;
