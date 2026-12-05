export const normalizeFinancingType = (value) =>
  String(value || "").toLowerCase();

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
