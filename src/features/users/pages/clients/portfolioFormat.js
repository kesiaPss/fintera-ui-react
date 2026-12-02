// Shared formatting for the seller clients page (06e) and the reassignment
// sheet (06f): both render the same per-client contract summary.

import { readPagination } from "@/shared/utils/pagination";

export const normalizeClientsResponse = (data, perPage = 20) => {
  const root = data?.data ?? data;
  const clients = Array.isArray(root?.clients) ? root.clients : [];
  const pagination = root?.pagination || {};
  const fallbackTotal = Number(root?.summary?.clients) || clients.length;
  const hasPaginationTotal =
    pagination.total !== undefined && pagination.total !== null;
  const meta = readPagination(
    hasPaginationTotal ? pagination : { total: fallbackTotal },
    perPage
  );
  const total = hasPaginationTotal ? meta.total : fallbackTotal;
  return {
    clients,
    total,
    totalPages: meta.totalPages,
    summary: root?.summary
      ? {
          clients: Number(root.summary.clients) || 0,
          contracts: Number(root.summary.contracts) || 0,
          in_reservation: Number(root.summary.in_reservation) || 0,
          prospects: Number(root.summary.prospects) || 0,
        }
      : null,
    seller: root?.seller || null,
  };
};

export const clientStateTone = (state) => {
  const tones = {
    active: "success",
    mora: "danger",
    reservation: "violet",
    prospect: "neutral",
  };
  return tones[state] || "neutral";
};

export const clientStateLabel = (state, t) => {
  const keys = {
    active: "users.clients.stateActive",
    mora: "users.clients.stateMora",
    reservation: "users.clients.stateReservation",
    prospect: "users.clients.stateProspect",
  };
  return t(keys[state] || "users.clients.stateProspect");
};

// contractLines returns one line per contract (#16 · Lote 011 · Mar de Plata),
// or the no-contract copy with the reserved lot. The sheet renders the compact
// variant without the project name.
export const contractLines = (client, t, { withProject = true } = {}) => {
  const contracts = Array.isArray(client?.contracts) ? client.contracts : [];
  if (contracts.length) {
    return contracts.map((contract) => ({
      contractId: contract.id,
      guid: contract.guid || contract.id,
      text: [
        `#${contract.id}`,
        contract.lot_name,
        withProject ? contract.project_name : null,
      ]
        .filter(Boolean)
        .join(" · "),
    }));
  }

  const lines = [{ text: t("users.clients.noContract"), muted: true }];
  if (client?.reserved_lot) {
    lines.push({
      text: [
        client.reserved_lot.lot_name,
        withProject ? client.reserved_lot.project_name : null,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  } else {
    lines.push({ text: t("users.clients.noLot"), muted: true });
  }
  return lines;
};

// reassignSummary renders the checklist line for one client: several contracts
// collapse into "#16, #12 · 2 contratos", one contract keeps its lot, and a
// client without a contract shows its reserved lot.
export const reassignSummary = (client, t) => {
  const contracts = Array.isArray(client?.contracts) ? client.contracts : [];
  if (contracts.length > 1) {
    return `${contracts.map((contract) => `#${contract.id}`).join(", ")} · ${t(
      "users.clients.contractCount",
      { count: contracts.length }
    )}`;
  }
  if (contracts.length === 1) {
    return contractLines(client, t, { withProject: false })[0].text;
  }
  const reserved = client?.reserved_lot;
  if (reserved) {
    return `${t("users.clients.noContract")} · ${reserved.lot_name}`;
  }
  return `${t("users.clients.noContract")} · ${t("users.clients.noLotShort")}`;
};

export const portfolioSubtitle = (summary, t) => {
  const parts = [
    `${summary.clients} ${t(summary.clients === 1 ? "users.clientSingular" : "users.clientPlural")}`,
    `${summary.contracts} ${t(summary.contracts === 1 ? "users.contractSingular" : "users.contractPlural")}`,
    `${summary.in_reservation} ${t("users.clients.stateReservationCount")}`,
    `${summary.prospects} ${t("users.clients.stateProspectCount")}`,
  ];
  return parts.join(" · ");
};
