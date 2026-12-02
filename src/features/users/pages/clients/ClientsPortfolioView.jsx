import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import PropTypes from "prop-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCircleInfo,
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
  Pagination,
  Select,
  Skeleton,
  Table,
} from "@/shared/ui";
import { formatDate } from "@/shared/utils/formatters";
import {
  getAvatarColor,
  getFullImageUrl,
  getInitials,
} from "@/shared/utils/avatarUtils";
import { sellerApi } from "@/features/seller/api";
import { normalizeSellerList, sellerName } from "@/features/seller/utils/assignment";
import { usersApi } from "../../api";
import ReassignClientsSheet from "../../components/ReassignClientsSheet";
import SellerFilterChip from "../../components/SellerFilterChip";
import {
  clientStateLabel,
  clientStateTone,
  contractLines,
  normalizeClientsResponse,
  portfolioSubtitle,
} from "./portfolioFormat";

const MAX_STACKED_CONTRACTS = 3;
const PER_PAGE = 20;
// The API caps per_page at 200. The reassignment sheet needs the whole book, so
// it pages through this size instead of receiving the visible table page.
const REASSIGN_PER_PAGE = 200;

// One implementation for both portfolio routes: /users/:id/clients (one seller)
// and /users/clients (every seller). `sellerId` selects the mode; in the
// unfiltered mode the admin can still narrow to one seller from the toolbar.
function ClientsPortfolioView({ sellerId }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLocale();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sellers, setSellers] = useState([]);
  // In the unfiltered mode the seller may arrive from the URL, which keeps a
  // filtered book shareable.
  const [searchParams] = useSearchParams();
  const [selectedSellerId, setSelectedSellerId] = useState(() =>
    sellerId ? "" : searchParams.get("seller_id") || ""
  );
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignClients, setReassignClients] = useState([]);
  const [reassignLoading, setReassignLoading] = useState(false);

  // The seller in context: the route param, or the toolbar selection when the
  // admin is browsing every book.
  const activeSellerId = sellerId ?? (selectedSellerId ? Number(selectedSellerId) : null);
  const isFilteredByRoute = Boolean(sellerId);

  const clients = data?.clients ?? [];
  const summary = data?.summary ?? null;
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const apiSellerName = data?.seller?.full_name || "";
  const selectedSeller = sellers.find(
    (seller) => String(seller.id) === String(selectedSellerId)
  );
  const sellerNameLabel = (
    apiSellerName ||
    location.state?.sellerName ||
    (selectedSeller ? sellerName(selectedSeller) : "")
  ).trim();
  const displayName = sellerNameLabel || t("users.seller");

  useEffect(() => {
    if (sellerId) return undefined;
    let active = true;
    sellerApi
      .listSellers()
      .then((result) => {
        if (active) setSellers(normalizeSellerList(result));
      })
      .catch(() => {
        if (active) setSellers([]);
      });
    return () => {
      active = false;
    };
  }, [sellerId]);

  const fetchClients = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, per_page: PER_PAGE };
      if (searchTerm) params.search_term = searchTerm;
      const response = await usersApi.listClients({
        sellerId: activeSellerId,
        ...params,
      });
      setData(normalizeClientsResponse(response, PER_PAGE));
    } catch (err) {
      setError(err.message || t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [activeSellerId, page, searchTerm, t]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients, refreshTrigger]);

  // Moving a client out of the last page can leave the current page empty.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearchTerm(searchInput.trim());
  };

  const clearSearch = () => {
    setPage(1);
    setSearchInput("");
    setSearchTerm("");
  };

  // Removing the filter means leaving the seller's book. From a seller route
  // that is a navigation; from the all-sellers route it clears the selection.
  const removeSellerFilter = () => {
    if (isFilteredByRoute) {
      const query = searchTerm ? `?search_term=${encodeURIComponent(searchTerm)}` : "";
      navigate(`/users/clients${query}`);
      return;
    }
    setPage(1);
    setSelectedSellerId("");
  };

  const handleSellerSelect = (value) => {
    setPage(1);
    setSelectedSellerId(value);
  };

  const handlePageChange = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReassigned = useCallback(
    (moved) => {
      setReassignOpen(false);
      setReassignClients([]);
      showToast(t("users.clients.reassignSuccess", { count: moved }), "success");
      setPage(1);
      setRefreshTrigger((value) => value + 1);
    },
    [showToast, t]
  );

  // The sheet must list the seller's whole book, not the visible page. The API
  // caps per_page at 200, so walk its pages and concatenate the rows.
  const loadFullPortfolio = useCallback(async () => {
    const collected = [];
    let currentPage = 1;
    for (;;) {
      const response = await usersApi.listClients({
        sellerId: activeSellerId,
        page: currentPage,
        per_page: REASSIGN_PER_PAGE,
        ...(searchTerm ? { search_term: searchTerm } : {}),
      });
      const normalized = normalizeClientsResponse(response, REASSIGN_PER_PAGE);
      collected.push(...normalized.clients);
      if (
        !normalized.clients.length ||
        currentPage >= normalized.totalPages ||
        collected.length >= normalized.total
      ) {
        break;
      }
      currentPage += 1;
    }
    return collected;
  }, [activeSellerId, searchTerm]);

  const openReassign = useCallback(async () => {
    if (reassignLoading) return;
    setReassignLoading(true);
    try {
      const portfolio = await loadFullPortfolio();
      setReassignClients(portfolio);
      setReassignOpen(true);
    } catch (err) {
      showToast(err.message || t("common.error"), "error");
    } finally {
      setReassignLoading(false);
    }
  }, [loadFullPortfolio, reassignLoading, showToast, t]);

  const openCreate = () => {
    navigate("/users/create", {
      state: activeSellerId ? { sellerId: activeSellerId } : { from: "clients" },
    });
  };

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
      <Chip tone={clientStateTone(client.state)}>
        {clientStateLabel(client.state, t)}
      </Chip>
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
      {
        key: "contracts",
        header: t("users.contractsTitle"),
        render: renderContracts,
      },
      { key: "state", header: t("common.status"), render: renderState },
      { key: "creator", header: t("users.createdBy"), render: renderCreator },
    ],
    [renderClient, renderContracts, renderCreator, renderState, t]
  );

  const hasSearch = Boolean(searchTerm);
  const showChip = Boolean(sellerNameLabel);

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
              {showChip
                ? t("users.clients.title", { name: displayName })
                : t("users.clients.allTitle")}
            </h1>
            <p className="mt-1 text-body text-ink-3">
              {summary ? portfolioSubtitle(summary, t) : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeSellerId && (
              <Button
                variant="secondary"
                onClick={openReassign}
                loading={reassignLoading}
                disabled={total === 0 || loading}
              >
                <FontAwesomeIcon icon={faShuffle} />
                {t("users.clients.reassignTitle")}
              </Button>
            )}
            <Button onClick={openCreate}>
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
          {showChip ? (
            <SellerFilterChip name={displayName} onRemove={removeSellerFilter} />
          ) : (
            <label className="flex h-10 items-center gap-2 rounded-control border border-line bg-surface px-3 text-label text-ink-3">
              <span className="whitespace-nowrap">{t("users.clients.sellerLabel")}</span>
              <Select
                value={selectedSellerId}
                onChange={(event) => handleSellerSelect(event.target.value)}
                className="h-9 border-0 bg-transparent px-0 text-label"
                aria-label={t("users.clients.sellerLabel")}
              >
                <option value="">{t("users.clients.allSellers")}</option>
                {sellers.map((seller) => (
                  <option key={seller.id} value={seller.id}>
                    {sellerName(seller)}
                  </option>
                ))}
              </Select>
            </label>
          )}
          {hasSearch && (
            <button
              type="button"
              onClick={clearSearch}
              className="text-label font-semibold text-ink-3 hover:text-ink hover:underline"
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
                      variant={hasSearch ? "no-results" : "empty"}
                      title={
                        hasSearch
                          ? t("users.clients.noResults")
                          : t("users.clients.emptyTitle")
                      }
                      description={
                        hasSearch
                          ? t("common.tryAdjustingFilters")
                          : t("users.clients.emptyDescription")
                      }
                      action={
                        hasSearch ? (
                          <Button size="sm" variant="secondary" onClick={clearSearch}>
                            {t("users.clients.clearFilter")}
                          </Button>
                        ) : (
                          <Button size="sm" onClick={openCreate}>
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
              {total > 0 && (
                <div className="px-5">
                  <Pagination
                    page={page}
                    pageCount={totalPages}
                    total={total}
                    perPage={PER_PAGE}
                    onPageChange={handlePageChange}
                  />
                </div>
              )}
              {/* The label already ends in an arrow; no icon is added. */}
              {activeSellerId && (
                <div className="flex justify-end px-5 pb-3">
                  <Link
                    to={`/contracts?seller_id=${activeSellerId}`}
                    className="text-label font-semibold text-brand hover:underline"
                  >
                    {t("users.clients.viewSellerContracts")}
                  </Link>
                </div>
              )}
            </>
          )}
        </Card>

        {/* Positive notice, per frame 06e: it guides, it does not warn. */}
        {activeSellerId && (
          <div className="flex items-start gap-2.5 rounded-control border border-brand-faint-border bg-brand-faint px-3.5 py-3">
            <FontAwesomeIcon
              icon={faCircleInfo}
              className="mt-0.5 h-4 w-4 shrink-0 text-brand"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-label leading-snug text-brand-strong">
                {t("users.clients.assignmentNote", {
                  name: displayName,
                  count: summary?.clients ?? 0,
                })}
              </p>
              <button
                type="button"
                onClick={openReassign}
                disabled={reassignLoading || total === 0}
                className="mt-1 text-label font-semibold text-brand hover:underline disabled:opacity-60"
              >
                {reassignLoading
                  ? t("common.loading")
                  : t("users.clients.reassignLink")}
              </button>
            </div>
          </div>
        )}
      </div>

      {activeSellerId && (
        <ReassignClientsSheet
          open={reassignOpen}
          sellerId={activeSellerId}
          sellerName={displayName}
          clients={reassignClients}
          onClose={() => {
            setReassignOpen(false);
            setReassignClients([]);
          }}
          onReassigned={handleReassigned}
        />
      )}
    </motion.main>
  );
}

ClientsPortfolioView.propTypes = {
  sellerId: PropTypes.number,
};

export default ClientsPortfolioView;
