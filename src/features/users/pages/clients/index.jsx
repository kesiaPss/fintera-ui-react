import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faArrowRight,
  faPlus,
  faShuffle,
} from "@fortawesome/free-solid-svg-icons";

import { useLocale } from "@/contexts/LocaleContext";
import { useToast } from "@/contexts/ToastContext";
import {
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  Table,
} from "@/shared/ui";
import { formatDate } from "@/shared/utils/formatters";
import {
  getAvatarColor,
  getFullImageUrl,
  getInitials,
} from "@/shared/utils/avatarUtils";
import { usersApi } from "../../api";
import ReassignClientsSheet from "../../components/ReassignClientsSheet";
import {
  clientStateLabel,
  clientStateTone,
  contractLines,
  normalizeClientsResponse,
  portfolioSubtitle,
} from "./portfolioFormat";

const MAX_STACKED_CONTRACTS = 3;

function SellerClients() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLocale();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [reassignOpen, setReassignOpen] = useState(false);

  const sellerId = Number(id);
  const clients = data?.clients ?? [];
  const summary = data?.summary ?? null;
  const seller = data?.seller ?? null;
  const sellerName =
    seller?.full_name || location.state?.sellerName || t("users.seller");

  const fetchClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: 1, per_page: 100 };
      if (searchTerm) params.search_term = searchTerm;
      const response = await usersApi.getClients(sellerId, params);
      setData(normalizeClientsResponse(response));
    } catch (err) {
      setError(err.message || t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [sellerId, searchTerm, t]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const handleSearch = (event) => {
    event.preventDefault();
    setSearchTerm(searchInput.trim());
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearchTerm("");
  };

  const handleReassigned = useCallback(
    (moved) => {
      setReassignOpen(false);
      showToast(t("users.clients.reassignSuccess", { count: moved }), "success");
      fetchClients();
    },
    [fetchClients, showToast, t]
  );

  const renderClient = useCallback(
    (client) => (
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-micro font-bold text-white ${getAvatarColor(
            client.full_name
          )}`}
        >
          {client.profile_picture_thumb ? (
            <img
              src={getFullImageUrl(client.profile_picture_thumb)}
              alt={client.full_name || ""}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            getInitials(client.full_name)
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-ink">
            {client.full_name || "—"}
          </p>
          <p className="truncate text-micro text-ink-3">{client.email || "—"}</p>
        </div>
      </div>
    ),
    []
  );

  const renderContracts = useCallback(
    (client) => {
      const lines = contractLines(client, t);
      const shown = lines.slice(0, MAX_STACKED_CONTRACTS);
      const hidden = lines.length - shown.length;
      return (
        <div className="space-y-0.5">
          {shown.map((line) =>
            line.contractId ? (
              <Link
                key={`${line.contractId}-${line.text}`}
                to={`/contracts/${line.guid || line.contractId}`}
                className="block truncate text-label text-ink-2 hover:text-brand hover:underline"
              >
                {line.text}
              </Link>
            ) : (
              <p
                key={line.text}
                className={`truncate text-label ${
                  line.muted ? "text-ink-3" : "text-ink-2"
                }`}
              >
                {line.text}
              </p>
            )
          )}
          {hidden > 0 && (
            <p className="truncate text-label text-ink-3">
              {t("users.clients.moreContracts", { count: hidden })}
            </p>
          )}
        </div>
      );
    },
    [t]
  );

  const renderState = useCallback(
    (client) => (
      <Chip tone={clientStateTone(client.state)}>{clientStateLabel(client.state, t)}</Chip>
    ),
    [t]
  );

  const renderCreator = useCallback((client) => {
    const date = client.created_at ? formatDate(client.created_at) : "";
    return (
      <div className="min-w-0">
        <p className="truncate text-label font-semibold text-ink-2">
          {client.creator_name || "—"}
        </p>
        {date && <p className="truncate text-micro text-ink-3">{date}</p>}
      </div>
    );
  }, []);

  const columns = useMemo(
    () => [
      { key: "client", header: t("users.tableUser"), render: renderClient },
      { key: "contracts", header: t("users.contractsTitle"), render: renderContracts },
      { key: "state", header: t("common.status"), render: renderState },
      { key: "creator", header: t("users.createdBy"), render: renderCreator },
    ],
    [renderClient, renderContracts, renderCreator, renderState, t]
  );

  const hasFilters = Boolean(searchTerm);

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="min-h-screen w-full bg-canvas px-6 pb-6 page-shell xl:px-[48px] xl:pb-[48px]"
    >
      <div className="mx-auto max-w-[1600px] space-y-5">
        <div>
          <Link
            to="/users"
            className="inline-flex items-center gap-1.5 text-label font-semibold text-ink-3 hover:text-ink"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            {t("users.title")}
          </Link>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-page font-bold tracking-tight text-ink">
              {t("users.clients.title", { name: sellerName })}
            </h1>
            <p className="mt-1 text-body text-ink-3">
              {summary ? portfolioSubtitle(summary, t) : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setReassignOpen(true)}
              disabled={!clients.length && !loading}
            >
              <FontAwesomeIcon icon={faShuffle} />
              {t("users.clients.reassignTitle")}
            </Button>
            <Button onClick={() => navigate("/users/create", { state: { sellerId } })}>
              <FontAwesomeIcon icon={faPlus} />
              {t("users.clients.newClient")}
            </Button>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-80">
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t("users.clients.searchPlaceholder")}
              aria-label={t("users.clients.searchPlaceholder")}
              className="h-10"
            />
          </div>
          <Chip tone="info">
            {t("users.clients.sellerFilter", { name: sellerName })}
          </Chip>
          {hasFilters && (
            <button
              type="button"
              onClick={clearSearch}
              className="text-label font-semibold text-ink-2 hover:underline"
            >
              {t("users.clients.clearFilter")}
            </button>
          )}
        </form>

        {error && (
          <ErrorState
            title={t("common.error")}
            description={error}
            onRetry={fetchClients}
          />
        )}

        <Card bodyClassName="p-0">
          {loading ? (
            <div className="p-5">
              <Skeleton rows={6} />
            </div>
          ) : (
            <>
              <Table
                columns={columns}
                rows={clients}
                getRowKey={(client) => client.id}
                empty={
                  <div className="p-5">
                    <EmptyState
                      variant={hasFilters ? "no-results" : "empty"}
                      title={
                        hasFilters
                          ? t("users.clients.noResults")
                          : t("users.clients.emptyTitle")
                      }
                      description={
                        hasFilters
                          ? t("common.tryAdjustingFilters")
                          : t("users.clients.emptyDescription")
                      }
                      action={
                        hasFilters ? (
                          <Button size="sm" variant="secondary" onClick={clearSearch}>
                            {t("users.clients.clearFilter")}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => navigate("/users/create", { state: { sellerId } })}
                          >
                            <FontAwesomeIcon icon={faPlus} />
                            {t("users.clients.newClient")}
                          </Button>
                        )
                      }
                    />
                  </div>
                }
                mobileCard={(client) => (
                  <div className="rounded-card border border-line bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      {renderClient(client)}
                      {renderState(client)}
                    </div>
                    <div className="mt-3">{renderContracts(client)}</div>
                    <p className="mt-3 text-micro text-ink-3">
                      {t("users.createdBy")}: {client.creator_name || "—"}
                    </p>
                  </div>
                )}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <p className="text-micro text-ink-3">
                  {t("users.clients.showing", {
                    shown: clients.length,
                    total: data?.total ?? clients.length,
                  })}
                </p>
                <Link
                  to={`/contracts?seller_id=${sellerId}`}
                  className="inline-flex items-center gap-1.5 text-label font-semibold text-brand hover:underline"
                >
                  {t("users.clients.viewSellerContracts")}
                  <FontAwesomeIcon icon={faArrowRight} />
                </Link>
              </div>
            </>
          )}
        </Card>

        <div className="rounded-card border border-line bg-surface p-4">
          <p className="text-label text-ink-2">
            {t("users.clients.assignmentNote", {
              name: sellerName,
              count: summary?.clients ?? 0,
            })}
          </p>
          <button
            type="button"
            onClick={() => setReassignOpen(true)}
            className="mt-2 text-label font-semibold text-brand hover:underline"
          >
            {t("users.clients.reassignLink")}
          </button>
        </div>
      </div>

      <ReassignClientsSheet
        open={reassignOpen}
        sellerId={sellerId}
        sellerName={sellerName}
        clients={clients}
        onClose={() => setReassignOpen(false)}
        onReassigned={handleReassigned}
      />
    </motion.main>
  );
}

export default SellerClients;
