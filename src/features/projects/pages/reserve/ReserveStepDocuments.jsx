import PropTypes from "prop-types";
import { useLocale } from "@/contexts/LocaleContext";
import { Card, Chip } from "@/shared/ui";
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
  documents,
  onAddDocuments,
  onRemoveDocument,
  dniDocument,
  onIdentityFileChange,
  onRemoveIdentity,
  rtnDocument,
  onRtnFileChange,
  onRemoveRtn,
  reservationReceipt,
  onReceiptFileChange,
  onRemoveReceipt,
  requirements = {},
  errors = {},
  reserve,
  currency,
  clientName,
  holdHours,
}) {
  const { t } = useLocale();
  // Only required documents count toward the progress, so optional uploads
  // never block the reservation.
  const requiredTotal = [
    requirements.identity,
    requirements.tax,
    requirements.income,
  ].filter(Boolean).length;
  const completedRequired =
    (requirements.identity && dniDocument ? 1 : 0) +
    (requirements.tax && rtnDocument ? 1 : 0) +
    (requirements.income && documents.length > 0 ? 1 : 0);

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
              {t("reservations.sellerWizard.incomeDocTitle")}
              <RequirementBadge required={Boolean(requirements.income)} />
            </p>
            <p className="text-micro font-medium text-ink-3">
              {t("reservations.sellerWizard.incomeDocDescription")}
            </p>
            {documents.length > 0 && (
              <ul className="mt-1 flex flex-col gap-0.5">
                {documents.map((document, index) => (
                  <li
                    key={`${document.name}-${document.size}-${index}`}
                    className="flex items-center gap-2 text-micro text-ink-3"
                  >
                    <span className="min-w-0 truncate">{document.name}</span>
                    <span className="shrink-0">
                      {formatBytes(document.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveDocument(index)}
                      aria-label={t("common.delete")}
                      title={t("common.delete")}
                      className="shrink-0 text-ink-3 hover:text-danger"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <DocumentError message={errors.documents} />
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {rtnDocument ? (
                <span className="flex items-center gap-1.5 text-micro font-medium text-ink-3">
                  <span className="max-w-[150px] truncate">
                    {t("reservations.sellerWizard.rtnFile", {
                      name: rtnDocument.name,
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={onRemoveRtn}
                    aria-label={t("common.delete")}
                    title={t("common.delete")}
                    className="text-ink-3 hover:text-danger"
                  >
                    ×
                  </button>
                </span>
              ) : (
                <UploadAction
                  id="reservation-rtn-upload"
                  label={t("reservations.sellerWizard.uploadRtn")}
                  ariaLabel={t("reservations.sellerWizard.uploadRtn")}
                  onFiles={onRtnFileChange}
                />
              )}
              <RequirementBadge required={Boolean(requirements.tax)} />
            </div>
            <DocumentError message={errors.rtnDocument} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {documents.length > 0 ? (
              <span className="max-w-[150px] truncate text-micro font-semibold text-ink-2">
                {documents.length === 1
                  ? documents[0].name
                  : t("reservations.filesSelected", {
                      count: documents.length,
                    })}
              </span>
            ) : (
              <UploadAction
                id="reservation-income-upload"
                label={t("reservations.sellerWizard.upload")}
                ariaLabel={t("reservations.sellerWizard.incomeDocTitle")}
                multiple
                onFiles={onAddDocuments}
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
  documents: PropTypes.array.isRequired,
  onAddDocuments: PropTypes.func.isRequired,
  onRemoveDocument: PropTypes.func.isRequired,
  dniDocument: PropTypes.object,
  onIdentityFileChange: PropTypes.func.isRequired,
  onRemoveIdentity: PropTypes.func.isRequired,
  rtnDocument: PropTypes.object,
  onRtnFileChange: PropTypes.func.isRequired,
  onRemoveRtn: PropTypes.func.isRequired,
  reservationReceipt: PropTypes.object,
  onReceiptFileChange: PropTypes.func.isRequired,
  onRemoveReceipt: PropTypes.func.isRequired,
  requirements: PropTypes.shape({
    identity: PropTypes.bool,
    tax: PropTypes.bool,
    income: PropTypes.bool,
  }),
  errors: PropTypes.object,
  reserve: PropTypes.number,
  currency: PropTypes.string,
  clientName: PropTypes.string,
  holdHours: PropTypes.number.isRequired,
};

export default ReserveStepDocuments;
