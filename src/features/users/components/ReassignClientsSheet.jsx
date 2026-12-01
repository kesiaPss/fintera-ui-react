import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserCheck } from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import { Banner, Button, Chip, Dialog, Field, Select } from "@/shared/ui";
import {
  getAvatarColor,
  getInitials,
} from "@/shared/utils/avatarUtils";
import { sellerApi } from "@/features/seller/api";
import { normalizeSellerList, sellerName } from "@/features/seller/utils/assignment";
import { usersApi } from "../api";
import { reassignSummary } from "../pages/clients/portfolioFormat";

const allClientIds = (clients) => clients.map((client) => client.id);

function ReassignClientsSheet({
  open,
  sellerId,
  sellerName: originName,
  clients,
  onClose,
  onReassigned,
}) {
  const { t } = useLocale();
  const { showToast } = useToast();
  const [sellers, setSellers] = useState([]);
  const [sellersError, setSellersError] = useState(false);
  const [targetId, setTargetId] = useState("");
  const [selected, setSelected] = useState(() => new Set(allClientIds(clients)));
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setTargetId("");
    setReason("");
    setError("");
    setSellersError(false);
    setSelected(new Set(allClientIds(clients)));
    sellerApi
      .listSellers()
      .then((data) => {
        if (!active) return;
        setSellers(
          normalizeSellerList(data).filter((seller) => Number(seller.id) !== Number(sellerId))
        );
      })
      .catch(() => {
        if (active) setSellersError(true);
      });
    return () => {
      active = false;
    };
    // The client list is fetched by the page and stays stable while the sheet is
    // open, so only `open` and the origin seller re-run this effect.
  }, [open, sellerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const target = useMemo(
    () => sellers.find((seller) => String(seller.id) === String(targetId)) || null,
    [sellers, targetId]
  );

  const toggleClient = (clientId) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((current) =>
      current.size === clients.length ? new Set() : new Set(allClientIds(clients))
    );
  };

  const selectedCount = clients.filter((client) => selected.has(client.id)).length;
  const submitDisabled = submitting || !targetId || selectedCount === 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitDisabled) return;
    setSubmitting(true);
    setError("");
    try {
      const data = await usersApi.reassignClients(sellerId, {
        target_seller_id: Number(targetId),
        client_ids: clients
          .filter((client) => selected.has(client.id))
          .map((client) => client.id),
        reason: reason.trim() || undefined,
      });
      const moved = Number(data?.reassigned) || 0;
      if (Number(data?.remaining) >= 0 && moved < selectedCount) {
        // A concurrent move took part of the selection: report the real number.
        showToast(t("users.clients.partialReassign", { count: moved }), "warning");
      }
      onReassigned?.(moved);
    } catch (err) {
      setError(err.message || t("users.clients.reassignError"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t("users.clients.reassignTitle")}
      description={t("users.clients.reassignDescription", {
        name: originName,
        count: clients.length,
      })}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <section>
          <h4 className="mb-2 text-micro font-bold uppercase tracking-wide text-ink-3">
            {t("users.clients.currentSeller")}
          </h4>
          <div className="flex items-center gap-3 rounded-card border border-line bg-surface-2 p-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-micro font-bold text-white ${getAvatarColor(
                originName
              )}`}
            >
              {getInitials(originName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label font-semibold text-ink">
                {originName}
              </span>
              <span className="block text-micro text-ink-3">
                {t("userFilter.seller")}
              </span>
            </span>
            <Chip tone="neutral">{t("users.clients.clientCount", { count: clients.length })}</Chip>
          </div>
        </section>

        <section>
          <Field label={t("users.clients.newSeller")}>
            <Select
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
              disabled={sellersError}
            >
              <option value="">{t("users.clients.chooseSeller")}</option>
              {sellers.map((seller) => (
                <option key={seller.id} value={seller.id}>
                  {sellerName(seller)}
                </option>
              ))}
            </Select>
          </Field>
          {sellersError && (
            <p className="mt-2 text-label text-danger">{t("users.clients.sellersError")}</p>
          )}
          {target && (
            <p className="mt-2 text-micro text-ink-3">
              {t("users.clients.targetHint", {
                name: sellerName(target),
                count: Number(target.clients_count) || 0,
              })}
            </p>
          )}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between gap-3">
            <h4 className="text-micro font-bold uppercase tracking-wide text-ink-3">
              {t("users.clients.clientsToReassign")}
            </h4>
            <div className="flex items-center gap-3">
              <span className="text-micro text-ink-3">
                {t("users.clients.selectedOf", {
                  selected: selectedCount,
                  total: clients.length,
                })}
              </span>
              <button
                type="button"
                onClick={toggleAll}
                className="text-micro font-semibold text-brand hover:underline"
              >
                {selectedCount === clients.length
                  ? t("users.clients.selectNone")
                  : t("users.clients.selectAll")}
              </button>
            </div>
          </div>
          <ul className="max-h-64 space-y-1 overflow-y-auto rounded-card border border-line bg-surface p-2">
            {clients.map((client) => (
              <li key={client.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-control px-2 py-1.5 hover:bg-surface-2">
                  <input
                    type="checkbox"
                    checked={selected.has(client.id)}
                    onChange={() => toggleClient(client.id)}
                    className="h-4 w-4 rounded border-line-strong accent-brand"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-label font-semibold text-ink">
                      {client.full_name}
                    </span>
                    <span className="block truncate text-micro text-ink-3">
                      {reassignSummary(client, t)}
                    </span>
                  </span>
                </label>
              </li>
            ))}
            {!clients.length && (
              <li className="px-2 py-3 text-label text-ink-3">
                {t("users.clients.emptyTitle")}
              </li>
            )}
          </ul>
        </section>

        <Banner tone="info">{t("users.clients.reassignNotice")}</Banner>

        {error && <Banner tone="danger">{error}</Banner>}

        <Field label={t("users.clients.reasonLabel")}>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={2}
            placeholder={t("users.clients.reasonPlaceholder")}
            className="w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-body text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-brand"
          />
        </Field>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={submitDisabled}>
            <FontAwesomeIcon icon={faUserCheck} />
            {t("users.clients.reassignSubmit", { count: selectedCount })}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

ReassignClientsSheet.propTypes = {
  open: PropTypes.bool.isRequired,
  sellerId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  sellerName: PropTypes.string,
  clients: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
  onReassigned: PropTypes.func,
};

export default ReassignClientsSheet;
