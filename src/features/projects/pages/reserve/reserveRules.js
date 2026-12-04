export const validateClient = ({ selectedUser, fullName, phone, identity }, t) => {
  if (selectedUser?.id) return "";
  const hasNewClient =
    Boolean(fullName?.trim()) &&
    Boolean(phone?.trim()) &&
    Boolean(identity?.trim());
  if (!hasNewClient) {
    return t("reservations.clientRequired");
  }
  return "";
};

export const minimumReserveAmount = (prima, minPercent) => {
  const primaAmount = Number(prima);
  const percent = Number(minPercent);
  if (!Number.isFinite(primaAmount) || primaAmount <= 0) return 0;
  if (!Number.isFinite(percent) || percent <= 0) return 0;
  return (primaAmount * percent) / 100;
};

// The reservation is an advance applied to the prima: it must cover at least
// reservation_min_percent of it and can never exceed it. Without a prima
// (bank/cash deals) only the required check applies.
export const validateReserveAmount = (value, prima, minPercent, t, currency) => {
  const amount = Number(value);
  if (!value || !Number.isFinite(amount) || amount <= 0) {
    return t("reservations.reserveAmountRequired");
  }
  const primaAmount = Number(prima) || 0;
  if (primaAmount <= 0) return "";
  const minimum = minimumReserveAmount(primaAmount, minPercent);
  if (minimum > 0 && amount < minimum) {
    return t("reservations.minReserveAmount", {
      amount: minimum,
      currency,
      percent: Number(minPercent) || 0,
    });
  }
  if (amount > primaAmount) {
    return t("reservations.reserveExceedsPrima");
  }
  return "";
};

// Maps a financing-preview pricing code to the same field + copy the local
// validation produces. Server-provided min/max details win when present.
export const pricingErrorToFieldError = (error, ctx) => {
  if (!error?.code) return null;
  const details = error.body ?? error;
  const {
    t,
    currency,
    minPrimaAmount,
    maxPrimaAmount,
    minReserve,
    minReservePercent,
    downPaymentMinPercent,
    downPaymentMaxPercent,
    paymentTermMin,
    paymentTermMax,
  } = ctx;

  switch (error.code) {
    case "DOWN_PAYMENT_BELOW_MINIMUM":
      return {
        field: "downPayment",
        message: t("reservations.downPaymentBelowMin", {
          amount: details.min_amount ?? minPrimaAmount,
          percent: details.min_percent ?? downPaymentMinPercent,
          currency,
        }),
      };
    case "DOWN_PAYMENT_ABOVE_MAXIMUM":
      return {
        field: "downPayment",
        message: t("reservations.downPaymentAboveMax", {
          amount: details.max_amount ?? maxPrimaAmount,
          percent: downPaymentMaxPercent,
          currency,
        }),
      };
    case "RESERVE_BELOW_MINIMUM_PERCENT":
      return {
        field: "reserveAmount",
        message: t("reservations.minReserveAmount", {
          amount: details.min_amount ?? minReserve,
          percent: details.min_percent ?? minReservePercent,
          currency,
        }),
      };
    case "RESERVE_ABOVE_DOWN_PAYMENT":
      return {
        field: "reserveAmount",
        message: t("reservations.reserveExceedsPrima"),
      };
    case "PAYMENT_TERM_OUT_OF_RANGE":
      return {
        field: "paymentTerm",
        message: t("reservations.paymentTermRange", {
          min: details.min_amount ?? paymentTermMin,
          max: details.max_amount ?? paymentTermMax,
        }),
      };
    default:
      return null;
  }
};

// Step 3 blocking rules. Only required documents block the reservation, and
// the income requirement is satisfied by any file attached to documents[].
export const validateRequiredDocuments = (
  { requireIdentity, requireTax, requireIncome, dniDocument, rtnDocument, documents },
  t
) => {
  const errors = {};
  if (requireIdentity && !dniDocument) {
    errors.dniDocument = t("reservations.sellerWizard.documentsRequired.identity");
  }
  if (requireTax && !rtnDocument) {
    errors.rtnDocument = t("reservations.sellerWizard.documentsRequired.rtn");
  }
  if (requireIncome && (!Array.isArray(documents) || documents.length === 0)) {
    errors.documents = t("reservations.sellerWizard.documentsRequired.income");
  }
  return errors;
};
