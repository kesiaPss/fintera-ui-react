import { useMemo } from "react";
import PropTypes from "prop-types";
import { useLocale } from "../../contexts/LocaleContext";
import { useGeneralSettings } from "../../contexts/generalSettings";
import { useBranding } from "../../contexts/branding";
import { formatDate } from "../utils/formatters";
import { containsHtml } from "../utils/sanitizeHtml";
import {
  replaceAppName,
  replaceAppNameInHtml,
} from "../utils/brandTokens";
import RichTextContent from "../editor/RichTextContent";
import { Button, Dialog } from "../ui";
import enTranslations from "../../locales/en.json";
import esTranslations from "../../locales/es.json";

function LoginTermsModal({ isActive, onClose }) {
  const { t, locale } = useLocale();
  const { settings } = useGeneralSettings();
  const { branding } = useBranding();
  const appName = branding.app_name;
  const tTerms = (key) => t(key, { appName });
  const currentDate = useMemo(
    () =>
      new Date().toLocaleDateString(locale === "es" ? "es" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    [locale]
  );
  const effectiveDate = settings.terms_effective_date
    ? formatDate(settings.terms_effective_date)
    : currentDate;

  const getTranslationArray = (key) => {
    const keys = key.split(".");
    const translations = locale === "es" ? esTranslations : enTranslations;
    const value = keys.reduce((current, k) => current?.[k], translations);
    return Array.isArray(value)
      ? value.map((point) => replaceAppName(point, appName))
      : [];
  };

  const rawCustomContent =
    locale === "en"
      ? String(settings.terms_content_en || "").trim()
      : String(settings.terms_content_es || "").trim();
  const hasCustomContent = rawCustomContent.length > 0;
  const hasCustomHtml = containsHtml(rawCustomContent);
  const customContent = hasCustomHtml
    ? replaceAppNameInHtml(rawCustomContent, appName)
    : replaceAppName(rawCustomContent, appName);
  const customParagraphs = hasCustomContent && !hasCustomHtml
    ? customContent
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
    : [];

  const sections = [
    {
      title: tTerms("termsAndConditions.sections.acceptanceTitle"),
      body: tTerms("termsAndConditions.sections.acceptance"),
    },
    {
      title: tTerms("termsAndConditions.sections.descriptionTitle"),
      body: tTerms("termsAndConditions.sections.description"),
    },
    {
      title: tTerms("termsAndConditions.sections.accountRegistrationTitle"),
      points: getTranslationArray(
        "termsAndConditions.sections.accountRegistration.points"
      ),
    },
    {
      title: tTerms("termsAndConditions.sections.useOfPlatformTitle"),
      body: tTerms("termsAndConditions.sections.useOfPlatform"),
    },
    {
      title: tTerms("termsAndConditions.sections.feesAndPaymentsTitle"),
      body: tTerms("termsAndConditions.sections.feesAndPayments"),
    },
    {
      title: tTerms("termsAndConditions.sections.notificationsTitle"),
      body: tTerms("termsAndConditions.sections.notifications.intro"),
      points: getTranslationArray("termsAndConditions.sections.notifications.points"),
    },
    {
      title: tTerms("termsAndConditions.sections.privacyPolicyTitle"),
      body: tTerms("termsAndConditions.sections.privacyPolicy"),
    },
    {
      title: tTerms("termsAndConditions.sections.limitationOfLiabilityTitle"),
      body: tTerms("termsAndConditions.sections.limitationOfLiability"),
    },
    {
      title: tTerms("termsAndConditions.sections.accountSuspensionTitle"),
      body: tTerms("termsAndConditions.sections.accountSuspension"),
    },
    {
      title: tTerms("termsAndConditions.sections.amendmentsTitle"),
      body: tTerms("termsAndConditions.sections.amendments"),
    },
  ];

  const contactRows = [
    ["legalName", settings.legal_name],
    ["email", settings.support_email],
    ["phone", settings.support_whatsapp],
    ["address", settings.legal_address],
  ].filter(([, value]) => Boolean(value));

  return (
    <Dialog
      open={Boolean(isActive)}
      onClose={onClose}
      title={tTerms("termsAndConditions.title")}
      description={`${tTerms("termsAndConditions.lastUpdated")}: ${effectiveDate}`}
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t("common.close")}
        </Button>
      }
      className="max-h-[90vh]"
    >
      <div
        className="max-h-[60vh] space-y-4 overflow-y-auto pr-1 text-body text-ink-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        tabIndex={0}
      >
        <p>{tTerms("termsAndConditions.sections.welcome")}</p>

        {hasCustomContent ? (
          hasCustomHtml ? (
            <RichTextContent html={customContent} className="text-body text-ink-2" />
          ) : (
            <div className="space-y-3">
              {customParagraphs.map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          )
        ) : (
          sections.map((section, index) => (
            <section key={index}>
              <h3 className="mb-1 text-body font-semibold text-ink">
                {index + 1}. {section.title}
              </h3>
              {section.body && (
                <p className="text-body leading-relaxed">{section.body}</p>
              )}
              {section.points && section.points.length > 0 && (
                <ul className="mt-1 space-y-1">
                  {section.points.map((point, pointIndex) => (
                    <li key={pointIndex} className="flex items-start gap-2">
                      <span className="mt-0.5 text-brand-strong">•</span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))
        )}

        <section>
          <h3 className="mb-1 text-body font-semibold text-ink">
            {hasCustomContent
              ? t("termsAndConditions.sections.contactInformationTitle")
              : `11. ${t("termsAndConditions.sections.contactInformationTitle")}`}
          </h3>
          <p className="text-body leading-relaxed">
            {t("termsAndConditions.sections.contactInformation.content")}
          </p>
          <div className="mt-1 space-y-1">
            {contactRows.map(([key, value]) => (
              <p key={key}>
                <span className="font-semibold text-ink">
                  {t(`termsAndConditions.sections.contactInformation.${key}`)}:{" "}
                </span>
                {value}
              </p>
            ))}
            {settings.website && (
              <p>
                <span className="font-semibold text-ink">
                  {t("termsAndConditions.sections.contactInformation.website")}:{" "}
                </span>
                <a
                  href={settings.website}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-brand-strong hover:underline"
                >
                  {settings.website}
                </a>
              </p>
            )}
          </div>
        </section>

        <p className="border-t border-line pt-3 text-micro text-ink-3">
          {tTerms("termsAndConditions.footerNote")}
        </p>
      </div>
    </Dialog>
  );
}

LoginTermsModal.propTypes = {
  isActive: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default LoginTermsModal;
