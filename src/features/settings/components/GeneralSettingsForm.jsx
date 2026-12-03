import { useState } from "react";
import { useLocale } from "../../../contexts/LocaleContext";
import { useToast } from "../../../contexts/ToastContext";
import SettingsSaveBar from "./SettingsSaveBar";
import SettingsSection from "./SettingsSection";
import { useSettingsSaveBarRegistration } from "../hooks/useSettingsSaveBarRegistration";
import { useSettingsDraft } from "../hooks/useSettingsDraft";
import {
  settingsErrorClass,
  settingsGridClass,
  settingsHelperClass,
  settingsInputClass,
  settingsInputDefaultClass,
  settingsInputErrorClass,
  settingsLabelClass,
} from "./settingsFormStyles";

const FIELDS = ["support_whatsapp", "support_email"];

const inputClass = (hasError) =>
  `${settingsInputClass} ${hasError ? settingsInputErrorClass : settingsInputDefaultClass}`;

const isValidWhatsApp = (value) =>
  value === "" || /^\+?[0-9]{8,20}$/.test(value);
const isValidEmail = (value) =>
  value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function GeneralSettingsForm() {
  const { t } = useLocale();
  const { showToast } = useToast();
  const { draft, setField, reset, dirty, save, loading } = useSettingsDraft(FIELDS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleDiscard = () => {
    reset();
    setErrors({});
  };

  const submitDraft = async () => {
    const nextErrors = {};
    const whatsapp = String(draft.support_whatsapp || "").trim();
    const email = String(draft.support_email || "").trim();

    if (!isValidWhatsApp(whatsapp)) {
      nextErrors.support_whatsapp = t("branding.supportReservations.errorWhatsApp");
    }
    if (!isValidEmail(email)) {
      nextErrors.support_email = t("branding.supportReservations.errorEmail");
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await save({
        support_whatsapp: whatsapp,
        support_email: email,
      });
      showToast(t("branding.supportReservations.saved"), "success");
    } catch (requestError) {
      showToast(
        requestError?.message || t("branding.supportReservations.error"),
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitDraft();
  };

  const inShell = useSettingsSaveBarRegistration("general", {
    dirty,
    saving,
    onDiscard: handleDiscard,
    onSubmit: submitDraft,
  });

  return (
    <SettingsSection
      title={t("branding.supportReservations.title")}
      description={t("branding.supportReservations.subtitle")}
    >
      {loading ? (
        <div className="space-y-3" aria-live="polite">
          <div className="h-10 animate-pulse rounded-control bg-surface-2" />
          <div className="h-10 animate-pulse rounded-control bg-surface-2" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className={settingsGridClass}>
            <div>
              <label htmlFor="support-whatsapp" className={settingsLabelClass}>
                {t("branding.supportReservations.whatsApp")}
              </label>
              <input
                id="support-whatsapp"
                className={inputClass(errors.support_whatsapp)}
                placeholder="+50499998888"
                value={draft.support_whatsapp || ""}
                onChange={(event) => {
                  setField("support_whatsapp", event.target.value);
                  if (errors.support_whatsapp) {
                    setErrors((previous) => ({ ...previous, support_whatsapp: "" }));
                  }
                }}
                aria-invalid={Boolean(errors.support_whatsapp)}
                aria-describedby="support-whatsapp-help support-whatsapp-error"
              />
              <p id="support-whatsapp-help" className={settingsHelperClass}>
                {t("branding.supportReservations.whatsAppHint")}
              </p>
              {errors.support_whatsapp && (
                <p id="support-whatsapp-error" role="alert" className={settingsErrorClass}>
                  {errors.support_whatsapp}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="support-email" className={settingsLabelClass}>
                {t("branding.supportReservations.email")}
              </label>
              <input
                id="support-email"
                type="email"
                className={inputClass(errors.support_email)}
                placeholder="soporte@fintera.com"
                value={draft.support_email || ""}
                onChange={(event) => {
                  setField("support_email", event.target.value);
                  if (errors.support_email) {
                    setErrors((previous) => ({ ...previous, support_email: "" }));
                  }
                }}
                aria-invalid={Boolean(errors.support_email)}
                aria-describedby="support-email-error"
              />
              {errors.support_email && (
                <p id="support-email-error" role="alert" className={settingsErrorClass}>
                  {errors.support_email}
                </p>
              )}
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

export default GeneralSettingsForm;
