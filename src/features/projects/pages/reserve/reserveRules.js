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
