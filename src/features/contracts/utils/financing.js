export const normalizeFinancingType = (value) =>
  String(value || "").toLowerCase();

// Whole calendar months between the contract creation date and its balance due
// date, floored, never below one. Both inputs are sliced to YYYY-MM-DD so the
// calendar comparison ignores time zones: the API stores the due date as a
// date-only column.
export const calendarMonthsBetween = (from, to) => {
  const start = String(from || "").slice(0, 10);
  const end = String(to || "").slice(0, 10);
  const parse = (value) => {
    const parts = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
    return parts
      ? { y: Number(parts[1]), m: Number(parts[2]), d: Number(parts[3]) }
      : null;
  };
  const a = parse(start);
  const b = parse(end);
  if (!a || !b) return 0;
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  if (b.d < a.d) months -= 1;
  return Math.max(months, 1);
};

// The term the contract screens show, mirroring the API's PDF rule: direct
// keeps its stored installment term, while bank and cash derive the months
// from the real payment date — or the deployment's configured window when the
// contract has no date yet (a pending bank contract) — because older wizards
// stored the direct-financing term on every modality.
export const displayPaymentTerm = (contract, policy = {}) => {
  const stored = Number(contract?.payment_term || 0);
  const type = normalizeFinancingType(contract?.financing_type);
  if (type === "bank" || type === "cash") {
    if (contract?.max_payment_date && contract?.created_at) {
      return calendarMonthsBetween(contract.created_at, contract.max_payment_date);
    }
    const fallback = Number(
      type === "bank"
        ? policy.bank_payment_due_months
        : policy.cash_payment_due_months
    );
    return fallback > 0 ? fallback : type === "bank" ? 4 : 6;
  }
  return stored;
};

// Prima-bearing modalities: direct and bank both pay a prima whose balance
// (prima − reserve) is scheduled separately. Cash keeps the reserve-only
// breakdown, and zero-prima legacy bank contracts render without a prima row.
export const hasPrima = (financingType) =>
  ["direct", "bank"].includes(normalizeFinancingType(financingType));

// Shared breakdown for the contract detail and the payment schedule summary:
// down_payment stores the total prima and reserve_amount is an advance
// applied to it, so financed = total − prima for prima-bearing contracts and
// total − reserve for cash.
export const contractFinancingSummary = (contract) => {
  const price = Number(contract?.amount || 0);
  const reserve = Number(contract?.reserve_amount || 0);
  const prima = hasPrima(contract?.financing_type)
    ? Number(contract?.down_payment || 0)
    : 0;
  return {
    price,
    reserve,
    prima,
    hasPrima: prima > 0,
    primaBalance: Math.max(prima - reserve, 0),
    financed: Math.max(price - (prima || reserve), 0),
  };
};
