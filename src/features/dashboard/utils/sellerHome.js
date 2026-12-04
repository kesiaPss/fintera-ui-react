import { nextPaymentOf, paymentLateFee } from "@/features/seller/utils/format";

const firstNumber = (source, keys) => {
  for (const key of keys) {
    const value = source?.[key];
    if (value === undefined || value === null || value === "") continue;
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return numeric;
  }
  return null;
};

const startOfDay = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
};

export const contractsFromPayload = (payload) => {
  const list =
    payload?.contracts ??
    payload?.data?.contracts ??
    (Array.isArray(payload) ? payload : payload?.data) ??
    [];
  return Array.isArray(list) ? list : [];
};

export const initialsFromName = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

const contractProjectId = (contract) =>
  contract?.project_id ??
  contract?.project_guid ??
  contract?.project?.id ??
  contract?.project?.guid ??
  null;

const contractProjectGuid = (contract) =>
  contract?.project_guid ??
  contract?.project?.guid ??
  contract?.lot?.project?.guid ??
  null;

export const dayRowsFromContracts = (contracts, now = new Date()) => {
  const today = startOfDay(now);
  if (!today) return [];
  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999);

  const rows = [];
  for (const contract of contracts) {
    const payment = nextPaymentOf(contract);
    if (!payment) continue;

    const status = String(payment.status || "pending").toLowerCase();
    const inReview = status === "submitted" || payment.has_receipt === true;
    const due = payment.due_date ? new Date(payment.due_date) : null;
    if (due && Number.isNaN(due.getTime())) continue;
    // Due dates are date-only values serialized at 00:00 UTC; compare their
    // UTC calendar day so negative offsets don't mark them overdue early.
    const dueDay = due
      ? new Date(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate())
      : null;
    if (!inReview && (!dueDay || dueDay > endOfToday)) continue;
    if (
      !inReview &&
      !["pending", "overdue", "submitted"].includes(status)
    ) {
      continue;
    }

    const overdue = Boolean(dueDay && dueDay < today);
    const overdueDays = overdue
      ? Math.max(
          1,
          Math.round((today.getTime() - dueDay.getTime()) / 86_400_000)
        )
      : 0;

    const amount = Number(payment.amount || 0);
    const lateFee = paymentLateFee(payment);
    rows.push({
      key: payment.id || `${contract.guid || contract.id}-${payment.due_date}`,
      paymentId: payment.id ?? null,
      contractGuid: contract.guid ?? contract.id ?? null,
      clientName: contract.applicant_name || contract.client_name || "",
      phone:
        contract.applicant_phone ||
        contract.client_phone ||
        contract.phone ||
        "",
      projectName: contract.project_name || "",
      lotName: contract.lot_name || contract.lot_label || "",
      projectId: contractProjectId(contract),
      projectGuid: contractProjectGuid(contract),
      payment,
      contract,
      installmentLabel:
        payment.label || payment.payment_type || payment.type || "",
      baseAmount: amount,
      amount: amount + lateFee,
      lateFee,
      dueDate: payment.due_date || null,
      dueTime: payment.due_time || payment.time || null,
      status: inReview ? "in_review" : overdue ? "overdue" : "today",
      overdueDays,
    });
  }

  const order = { today: 0, overdue: 1, in_review: 2 };
  return rows.sort((a, b) => {
    if (order[a.status] !== order[b.status]) {
      return order[a.status] - order[b.status];
    }
    return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
  });
};

export const sellerMonthSales = (stats) => {
  const explicit = firstNumber(stats, [
    "month_sales",
    "sales_this_month",
    "current_month_sales",
  ]);
  if (explicit !== null) return explicit;
  const values = Array.isArray(stats?.chart_data?.data)
    ? stats.chart_data.data
    : [];
  if (!values.length) return null;
  const last = Number(values[values.length - 1]);
  return Number.isFinite(last) ? last : null;
};

export const sellerPreviousMonthSales = (stats) => {
  const explicit = firstNumber(stats, [
    "previous_month_sales",
    "sales_previous_month",
  ]);
  if (explicit !== null) return explicit;
  const values = Array.isArray(stats?.chart_data?.data)
    ? stats.chart_data.data
    : [];
  if (values.length < 2) return null;
  const previous = Number(values[values.length - 2]);
  return Number.isFinite(previous) ? previous : null;
};

export const salesVariationPercent = (current, previous) => {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
};

const clientKey = (contract) =>
  contract?.applicant_user_id
    ? `user-${contract.applicant_user_id}`
    : contract?.applicant_name
      ? `name-${contract.applicant_name}`
      : contract?.applicant_identity
        ? `identity-${contract.applicant_identity}`
        : null;

// Clients with a contract created in the target month; the KPI caption wants
// "X active this month".
export const newClientsThisMonth = (contracts, now = new Date()) => {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const keys = new Set();
  for (const contract of contracts) {
    const created = contract?.created_at ? new Date(contract.created_at) : null;
    if (!created || Number.isNaN(created.getTime())) continue;
    if (created < monthStart || created >= monthEnd) continue;
    const key = clientKey(contract);
    if (key) keys.add(key);
  }
  return keys.size;
};

export const commissionSummary = (stats) => {
  const pending = firstNumber(stats, ["pending_commission"]) ?? 0;
  const paid =
    firstNumber(stats, [
      "paid_commission",
      "approved_commission",
      "month_paid_commission",
      "paid_this_month",
    ]) ?? 0;
  const explicitMonth = firstNumber(stats, [
    "month_commission",
    "commission_this_month",
  ]);
  const accumulated = firstNumber(stats, [
    "accumulated_commission",
    "total_commission_year",
    "year_commission",
  ]);
  const pendingCount = firstNumber(stats, [
    "pending_commission_count",
    "commission_approvals_pending",
  ]);
  const month = explicitMonth ?? pending + paid;
  const progress =
    month > 0 ? Math.min(100, Math.max(0, (paid / month) * 100)) : 0;
  return { pending, paid, month, accumulated, pendingCount, progress };
};

export const todayCollectionsTotal = (rows) =>
  (rows || [])
    .filter((row) => row.status !== "in_review")
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);
