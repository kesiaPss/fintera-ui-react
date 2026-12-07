import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { projectsApi } from "../../api";
import { paymentsApi } from "../../../payments/api";
import { useToast } from "@/contexts/ToastContext";
import { useLocale } from "@/contexts/LocaleContext";
import {
  DEFAULT_GENERAL_SETTINGS,
  resolveSettingsNumber,
  useGeneralSettings,
} from "@/contexts/generalSettings";
import { getDefaultCurrency } from "@/shared/utils/formatSettings";
import {
  areaUnitLabel,
  convertAreaFromM2,
} from "@/shared/utils/units";
import ReserveWizard from "./ReserveWizard";
import { clearReserveDraft } from "./useReserveDraft";

function Reserve() {
  const { t } = useLocale();
  const { settings: generalSettings } = useGeneralSettings();
  const { id, lot_id } = useParams();
  const minReservePercent = resolveSettingsNumber(
    generalSettings.reservation_min_percent,
    DEFAULT_GENERAL_SETTINGS.reservation_min_percent
  );
  const downPaymentMinPercent = resolveSettingsNumber(
    generalSettings.down_payment_min_percent,
    DEFAULT_GENERAL_SETTINGS.down_payment_min_percent
  );
  const downPaymentMaxPercent = resolveSettingsNumber(
    generalSettings.down_payment_max_percent,
    DEFAULT_GENERAL_SETTINGS.down_payment_max_percent
  );
  const paymentTermMin = resolveSettingsNumber(
    generalSettings.payment_term_min,
    DEFAULT_GENERAL_SETTINGS.payment_term_min
  );
  const paymentTermMax = resolveSettingsNumber(
    generalSettings.payment_term_max,
    DEFAULT_GENERAL_SETTINGS.payment_term_max
  );
  const reservationHoldHours = resolveSettingsNumber(
    generalSettings.reservation_hold_hours,
    DEFAULT_GENERAL_SETTINGS.reservation_hold_hours
  );
  const downPaymentDueDays = resolveSettingsNumber(
    generalSettings.down_payment_due_days_with_reservation,
    DEFAULT_GENERAL_SETTINGS.down_payment_due_days_with_reservation
  );
  const bankPaymentDueMonths = resolveSettingsNumber(
    generalSettings.bank_payment_due_months,
    DEFAULT_GENERAL_SETTINGS.bank_payment_due_months
  );
  const cashPaymentDueMonths = resolveSettingsNumber(
    generalSettings.cash_payment_due_months,
    DEFAULT_GENERAL_SETTINGS.cash_payment_due_months
  );
  const defaultCurrency =
    generalSettings.default_currency || getDefaultCurrency();
  const requireIdentityDocument = Boolean(
    generalSettings.require_identity_document
  );
  const requireTaxDocument = Boolean(generalSettings.require_tax_document);

  const [error, setError] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  const { showToast } = useToast();

  const [lotName, setLotName] = useState(null);
  const [lotPrice, setLotPrice] = useState(0);
  const [lotLength, setLotLength] = useState(null);
  const [lotWidth, setLotWidth] = useState(null);
  const [lotArea, setLotArea] = useState(null);
  const [lotStatus, setLotStatus] = useState("");
  const [lotMeasurementUnit, setLotMeasurementUnit] = useState("m2");
  const [lotAddress, setLotAddress] = useState("");

  const [projectName, setProjectName] = useState("");
  const [projectAddress, setProjectAddress] = useState("");
  const [projectCommissionRateDirect, setProjectCommissionRateDirect] = useState(0);
  const [projectCommissionRateBank, setProjectCommissionRateBank] = useState(0);
  const [projectCommissionRateCash, setProjectCommissionRateCash] = useState(0);
  const [paymentAccounts, setPaymentAccounts] = useState([]);
  const [headerLoading, setHeaderLoading] = useState(true);
  const [generatedGuid, setGeneratedGuid] = useState("");

  useEffect(() => {
    setGeneratedGuid(crypto.randomUUID());
  }, []);

  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function fetchHeader() {
      if (!id || !lot_id) {
        setHeaderLoading(false);
        return;
      }
      setHeaderLoading(true);
      try {
        const [lotDataRaw, projDataRaw, instructionsRaw] = await Promise.all([
          projectsApi.getLot(id, lot_id),
          projectsApi.get(id),
          projectsApi
            .listPaymentInstructionsCached(id)
            .catch(() => ({ payment_instructions: [] })),
        ]);

        if (cancelled) return;

        const lotData = lotDataRaw.lot || lotDataRaw.data || lotDataRaw || {};
        const projData = projDataRaw.project || projDataRaw.data || projDataRaw || {};
        const accounts = instructionsRaw?.payment_instructions || [];
        setPaymentAccounts(
          [...accounts].sort(
            (a, b) => Number(b.is_default) - Number(a.is_default)
          )
        );

        setLotName(lotData.name || t("reservations.lotNumber", { id: lot_id }));
        const effective =
          lotData.effective_price && Number(lotData.effective_price) > 0
            ? Number(lotData.effective_price)
            : Number(lotData.price);

        setLotPrice(effective);
        setLotLength(lotData.length);
        setLotWidth(lotData.width);
        setLotArea(lotData.area);
        setLotStatus(lotData.status || "");
        setLotAddress(lotData.address || "");
        setLotMeasurementUnit(
          lotData.measurement_unit ||
            lotData.unit ||
            projData.measurement_unit ||
            "m2"
        );

        setProjectName(projData.name || "");
        setProjectAddress(projData.address || "");
        setProjectCommissionRateDirect(Number(projData.commission_rate_direct) || 0);
        setProjectCommissionRateBank(Number(projData.commission_rate_bank) || 0);
        setProjectCommissionRateCash(Number(projData.commission_rate_cash) || 0);
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setHeaderLoading(false);
      }
    }

    fetchHeader();
    return () => {
      cancelled = true;
    };
  }, [id, lot_id, t]);

  const handleSubmit = async (payload) => {
    setFormSubmitting(true);
    setError(null);

    const formData = new FormData();
    formData.append("contract[payment_term]", payload.paymentTerm);
    formData.append("contract[financing_type]", payload.financingType);
    formData.append("contract[reserve_amount]", payload.reserveAmount);
    formData.append("contract[down_payment]", payload.downPayment || "0");
    formData.append("contract[guid]", generatedGuid);
    // Only cash collects a payment date at reservation time; the bank sets
    // its own after approval.
    if (
      payload.financingType === "cash" &&
      payload.maxPaymentDate &&
      payload.maxPaymentDate.trim()
    ) {
      formData.append("contract[max_payment_date]", payload.maxPaymentDate.trim());
    }
    formData.append("contract[note]", payload.note);
    formData.append("contract[applicant_user_id]", payload.applicantUserId || "");
    if (payload.assignmentOrigin) {
      formData.append("contract[assignment_origin]", payload.assignmentOrigin);
    }
    if (payload.sellerId) {
      formData.append("contract[seller_id]", payload.sellerId);
    }
    const referralSlug = new URLSearchParams(window.location.search).get("ref");
    if (referralSlug) {
      formData.append("contract[referral_slug]", referralSlug);
    }
    formData.append("user[full_name]", payload.user.full_name);
    formData.append("user[phone]", payload.user.phone);
    formData.append("user[identity]", payload.user.identity.replace(/\D/g, ""));
    formData.append("user[rtn]", payload.user.rtn.replace(/\D/g, ""));
    formData.append("user[email]", payload.user.email);

    if (payload.dniDocument) {
      formData.append("identity_document", payload.dniDocument);
    }
    if (payload.rtnDocument) {
      formData.append("rtn_document", payload.rtnDocument);
    }

    try {
      const contract = await projectsApi.createContract(id, lot_id, formData);

      clearReserveDraft(id, lot_id);

      const created = contract?.contract || contract || {};
      const reservationPaymentId =
        created?.reservation_payment?.id ?? contract?.reservation_payment?.id;

      if (payload.reservationReceipt && reservationPaymentId) {
        try {
          const receiptData = new FormData();
          receiptData.append("receipt", payload.reservationReceipt);
          await paymentsApi.uploadReceipt(reservationPaymentId, receiptData);
          showToast(t("reservations.contractCreatedSuccess"), "success");
        } catch {
          // The reservation exists; only the receipt upload failed.
          showToast(t("reservations.receiptUploadWarning"), "warning");
        }
      } else {
        showToast(t("reservations.contractCreatedSuccess"), "success");
      }

      navigate(`/projects/${id}/lots`);
      return true;
    } catch (err) {
      if (err?.code === "NO_ACTIVE_SELLERS") {
        setError(t("reservations.errorNoSellers"));
      } else if (err?.code === "IDENTITY_DOCUMENTS_REQUIRED") {
        const missing = Array.isArray(err?.body?.missing)
          ? err.body.missing
          : Array.isArray(err?.missing)
            ? err.missing
            : [];
        const fieldByDocument = {
          dni: "dniDocument",
          rtn: "rtnDocument",
        };
        const messageByDocument = {
          dni: t("reservations.sellerWizard.documentsRequired.identity"),
          rtn: t("reservations.sellerWizard.documentsRequired.rtn"),
        };
        const documentErrors = {};
        missing.forEach((document) => {
          const field = fieldByDocument[document];
          if (field) documentErrors[field] = messageByDocument[document];
        });
        if (Object.keys(documentErrors).length) {
          return { documentErrors };
        }
        setError(err.message || t("reservations.errorCreatingContract"));
      } else {
        setError(err.message || t("reservations.errorCreatingContract"));
      }
      return false;
    } finally {
      setFormSubmitting(false);
    }
  };

  const headerArea = useMemo(() => {
    if (!lotLength || !lotWidth) return null;
    // Dimensions are meters; convert to the project unit for display.
    return convertAreaFromM2(Number(lotLength) * Number(lotWidth), lotMeasurementUnit);
  }, [lotLength, lotWidth, lotMeasurementUnit]);

  const fmtNum = (value) =>
    value === null || value === undefined || value === ""
      ? "—"
      : Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 });

  const lotDimensions =
    lotLength && lotWidth && lotLength > 0 && lotWidth > 0
      ? `${fmtNum(lotWidth)} × ${fmtNum(lotLength)} m`
      : null;
  const lotAreaLabel =
    lotArea != null
      ? `${fmtNum(lotArea)} ${areaUnitLabel(lotMeasurementUnit)}`
      : headerArea != null
        ? `${fmtNum(headerArea)} ${areaUnitLabel(lotMeasurementUnit)}`
        : null;

  return (
    <main className="page-shell min-h-screen w-full bg-canvas px-6 pb-6 xl:px-[48px] xl:pb-[48px]">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">
        {headerLoading ? (
          <p className="text-body font-medium text-ink-3">
            {t("common.loading")}
          </p>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <ReserveWizard
              lot={{
                name: lotName,
                projectName,
                location: lotAddress || projectAddress,
                status: lotStatus,
                dimensions: lotDimensions,
                area: lotAreaLabel,
                measurementUnit: lotMeasurementUnit,
                price: lotPrice,
                commissionRates: {
                  direct: projectCommissionRateDirect,
                  bank: projectCommissionRateBank,
                  cash: projectCommissionRateCash,
                },
              }}
              projectId={id}
              lotId={lot_id}
              projectName={projectName}
              minReservePercent={minReservePercent}
              downPaymentMinPercent={downPaymentMinPercent}
              downPaymentMaxPercent={downPaymentMaxPercent}
              paymentTermMin={paymentTermMin}
              paymentTermMax={paymentTermMax}
              reservationHoldHours={reservationHoldHours}
              downPaymentDueDays={downPaymentDueDays}
              bankPaymentDueMonths={bankPaymentDueMonths}
              cashPaymentDueMonths={cashPaymentDueMonths}
              requireIdentityDocument={requireIdentityDocument}
              requireTaxDocument={requireTaxDocument}
              currency={defaultCurrency}
              submitting={formSubmitting}
              submitError={error}
              onSubmit={handleSubmit}
              onDraftSaved={() =>
                showToast(t("reservations.sellerWizard.draftSaved"), "success")
              }
              paymentAccounts={paymentAccounts}
            />
          </motion.div>
        )}
      </div>
    </main>
  );
}

export default Reserve;
