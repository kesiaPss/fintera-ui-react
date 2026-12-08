import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useLocale } from "@/contexts/LocaleContext";
import { useBranding } from "@/contexts/branding";
import { useToast } from "@/contexts/ToastContext";
import { Button, Dialog, Skeleton } from "@/shared/ui";
import { formatCurrency, formatLargeNumber } from "@/shared/utils/formatters";
import { openWhatsApp } from "@/shared/utils/whatsapp";
import {
  copyToClipboard,
  displayReferralUrl,
  referralMetrics,
  referralQrUrl,
  referralUrl,
  shareOrPrint,
} from "../utils/referral";
import { composeShareMessage } from "../utils/messages";

function Icon({ path, className = "h-4 w-4" }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d={path}
      />
    </svg>
  );
}

Icon.propTypes = {
  path: PropTypes.string.isRequired,
  className: PropTypes.string,
};

const ICONS = {
  copy: "M8 7V5a2 2 0 012-2h9a2 2 0 012 2v9a2 2 0 01-2 2h-2M5 8h9a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9a2 2 0 012-2z",
  whatsapp:
    "M8 10h.01M12 10h.01M16 10h.01M21 12a9 9 0 01-13.1 8L3 21l1-4.9A9 9 0 1121 12z",
  qr: "M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 3h3v3h-3v-3zm3-3h3v3h-3v-3z",
  download: "M12 4v10m0 0l4-4m-4 4l-4-4M5 19h14",
  share:
    "M8.6 13.5l6.8 3.8M15.4 6.7L8.6 10.5M18 3a3 3 0 110 6 3 3 0 010-6zM6 9a3 3 0 110 6 3 3 0 010-6zm12 6a3 3 0 110 6 3 3 0 010-6z",
};

const downloadImage = async (src, filename) => {
  try {
    const response = await fetch(src);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
    return true;
  } catch {
    return false;
  }
};

function SellerLinkRow({ referral, sellerName, loading = false, error = false, onRetry }) {
  const { t } = useLocale();
  const { branding } = useBranding();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [materialsOpen, setMaterialsOpen] = useState(false);

  const url = useMemo(() => referralUrl(referral), [referral]);
  const displayUrl = useMemo(() => displayReferralUrl(url), [url]);
  const qrSrc = useMemo(() => referralQrUrl(referral, url), [referral, url]);
  const metrics = useMemo(() => referralMetrics(referral), [referral]);
  const shareText = useMemo(
    () =>
      composeShareMessage({
        t,
        sellerName,
        url,
        appName: branding?.app_name,
      }),
    [t, sellerName, url, branding?.app_name]
  );

  const uniquesPercent =
    metrics.visits > 0
      ? Math.round((metrics.uniques / metrics.visits) * 100)
      : 0;

  const items = [
    {
      key: "visits",
      label: t("sellerHome.metricsVisits"),
      value: formatLargeNumber(metrics.visits),
      caption:
        metrics.visitsThisMonth !== null
          ? t("sellerHome.captionVisits", { count: metrics.visitsThisMonth })
          : "",
    },
    {
      key: "uniques",
      label: t("sellerHome.metricsUniques"),
      value: formatLargeNumber(metrics.uniques),
      caption:
        metrics.visits > 0
          ? t("sellerHome.captionUniques", { percent: uniquesPercent })
          : "",
    },
    {
      key: "reservations",
      label: t("sellerHome.metricsReservations"),
      value: formatLargeNumber(metrics.reservations),
      caption:
        metrics.reservationsThisMonth !== null
          ? t("sellerHome.captionReservations", {
              count: metrics.reservationsThisMonth,
            })
          : "",
    },
    {
      key: "conversion",
      label: t("sellerHome.metricsConversion"),
      value: `${Math.round(metrics.conversion)}%`,
      caption:
        metrics.uniques > 0
          ? t("sellerHome.captionConversion", {
              reservations: metrics.reservations,
              uniques: metrics.uniques,
            })
          : "",
    },
    {
      key: "commission",
      label: t("sellerHome.metricsCommission"),
      value: formatCurrency(metrics.commission),
      caption:
        metrics.pendingCommission > 0
          ? t("sellerHome.captionCommissionPending", {
              amount: formatCurrency(metrics.pendingCommission),
            })
          : "",
      tone: "brand",
    },
  ];

  const handleCopy = async (value = url) => {
    const success = await copyToClipboard(value);
    if (!success) {
      showToast(t("common.copyError"), "error");
      return false;
    }
    if (value === url) setCopied(true);
    showToast(t("common.copiedToClipboard"));
    return true;
  };

  const handleWhatsApp = () => {
    openWhatsApp({ text: shareText });
  };

  const handleDownloadQr = async () => {
    const success = qrSrc
      ? await downloadImage(qrSrc, "qr-enlace.png")
      : false;
    if (!success) showToast(t("common.loadError"), "error");
  };

  const handleShare = async () => {
    const result = await shareOrPrint({
      title: t("sellerHome.qrTitle"),
      url,
    });
    if (result === "unavailable") showToast(t("common.copyError"), "error");
  };

  return (
    <section
      aria-labelledby="seller-link-title"
      className="motion-fade-up rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="seller-link-title"
          className="text-micro font-bold uppercase tracking-wide text-ink-3"
        >
          {t("sellerHome.linkTitle")}
        </h2>
        <button
          type="button"
          onClick={() => setMaterialsOpen(true)}
          className="text-label font-semibold text-brand hover:underline"
        >
          {t("sellerHome.linkMaterials")}
        </button>
      </div>

      {loading ? (
        <div className="mt-3">
          <Skeleton rows={4} />
        </div>
      ) : error ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-control bg-surface-2 px-3 py-2">
          <p className="text-label text-ink-2">
            {t("sellerHome.linkUnavailable")}
          </p>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-col gap-2 rounded-control bg-surface-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="truncate text-label font-semibold text-ink">
              {displayUrl || t("sellerHome.linkUnavailable")}
            </p>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleCopy()}
                disabled={!url}
              >
                <Icon path={ICONS.copy} />
                {copied ? t("sellerHome.linkCopied") : t("sellerHome.linkCopy")}
              </Button>
              <Button size="sm" onClick={handleWhatsApp} disabled={!url}>
                <Icon path={ICONS.whatsapp} />
                {t("sellerHome.linkWhatsApp")}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setQrOpen(true)}
                disabled={!qrSrc}
                aria-label={t("sellerHome.linkQr")}
              >
                <Icon path={ICONS.qr} />
                {t("sellerHome.linkQr")}
              </Button>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
            {items.map((item) => (
              <div key={item.key}>
                <dt className="text-micro font-bold uppercase tracking-wide text-ink-3">
                  {item.label}
                </dt>
                <dd
                  className={`mt-1 text-[22px] font-bold leading-tight tabular-nums ${
                    item.tone === "brand" ? "text-brand-strong" : "text-ink"
                  }`}
                >
                  {item.value}
                </dd>
                {item.caption && (
                  <p className="mt-0.5 text-micro text-ink-3">{item.caption}</p>
                )}
              </div>
            ))}
          </dl>
        </>
      )}

      <Dialog
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title={t("sellerHome.qrTitle")}
        description={t("sellerHome.qrSubtitle")}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={handleDownloadQr}>
              <Icon path={ICONS.download} />
              {t("sellerHome.qrDownload")}
            </Button>
            <Button onClick={handleShare}>
              <Icon path={ICONS.share} />
              {t("sellerHome.qrShare")}
            </Button>
          </>
        }
      >
        {qrSrc ? (
          <div className="flex flex-col items-center gap-2">
            <img
              src={qrSrc}
              alt={t("sellerHome.qrTitle")}
              width={220}
              height={220}
              className="h-[220px] w-[220px] rounded-control border border-line bg-white p-2"
            />
            <p className="text-micro text-ink-3">
              {t("sellerHome.qrCaption")}
            </p>
          </div>
        ) : (
          <p className="text-label text-ink-3">
            {t("sellerHome.linkUnavailable")}
          </p>
        )}
      </Dialog>

      <Dialog
        open={materialsOpen}
        onClose={() => setMaterialsOpen(false)}
        title={t("sellerHome.materialsTitle")}
        description={t("sellerHome.materialsDescription")}
        size="md"
      >
        <div className="space-y-4">
          <section className="rounded-control border border-line bg-surface-2 p-4">
            <h3 className="text-label font-bold text-ink">
              {t("sellerHome.materialsTemplate")}
            </h3>
            <p className="mt-0.5 text-micro text-ink-3">
              {t("sellerHome.materialsTemplateDescription")}
            </p>
            <p className="mt-3 whitespace-pre-line rounded-control bg-brand-soft p-3 text-label text-brand-strong">
              {shareText}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleCopy(shareText)}
              >
                <Icon path={ICONS.copy} />
                {t("sellerHome.materialsCopy")}
              </Button>
              <Button size="sm" onClick={handleWhatsApp} disabled={!url}>
                <Icon path={ICONS.whatsapp} />
                {t("sellerHome.materialsOpen")}
              </Button>
            </div>
          </section>

          <section className="flex items-center gap-4 rounded-control border border-line bg-surface-2 p-4">
            {qrSrc && (
              <img
                src={qrSrc}
                alt={t("sellerHome.qrTitle")}
                width={96}
                height={96}
                className="h-24 w-24 rounded-control border border-line bg-white p-1"
              />
            )}
            <div className="min-w-0">
              <h3 className="text-label font-bold text-ink">
                {t("sellerHome.materialsQr")}
              </h3>
              <p className="mt-0.5 text-micro text-ink-3">
                {t("sellerHome.qrCaption")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleDownloadQr}
                >
                  <Icon path={ICONS.download} />
                  {t("sellerHome.qrDownload")}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleShare}>
                  <Icon path={ICONS.share} />
                  {t("sellerHome.qrShare")}
                </Button>
              </div>
            </div>
          </section>
        </div>
      </Dialog>
    </section>
  );
}

SellerLinkRow.propTypes = {
  referral: PropTypes.object,
  sellerName: PropTypes.string,
  loading: PropTypes.bool,
  error: PropTypes.bool,
  onRetry: PropTypes.func,
};

export default SellerLinkRow;
