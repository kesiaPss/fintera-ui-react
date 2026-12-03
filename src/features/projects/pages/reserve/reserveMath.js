import { addDays, addMonths } from "date-fns";

export const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

export const clampValue = (value, min, max) => {
  const number = Number(value);
  const floor = Number.isFinite(Number(min)) ? Number(min) : 0;
  const ceiling = Number.isFinite(Number(max)) ? Number(max) : floor;
  if (!Number.isFinite(number)) return floor;
  if (ceiling < floor) return floor;
  return Math.min(Math.max(number, floor), ceiling);
};

export const percentOf = (amount, price) => {
  const total = toNumber(price);
  if (total <= 0) return 0;
  return Math.round((toNumber(amount) / total) * 100);
};

export const formatCurrency = (value, currency) => {
  if (value === null || value === undefined) return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toLocaleString(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const toLocalDate = (value) => {
  if (value instanceof Date) return value;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`);
  }
  return new Date(value);
};

export const formatDate = (value) => {
  if (!value) return "—";
  const date = toLocalDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const buildPaymentPlan = ({
  price,
  prima,
  reserve,
  term,
  downPaymentDueDays,
  today = new Date(),
}) => {
  const totalTerm = Math.max(Math.trunc(toNumber(term)), 0);
  const financed = Math.max(toNumber(price) - toNumber(prima), 0);
  const monthly = totalTerm > 0 ? financed / totalTerm : 0;
  const primaBalance = Math.max(toNumber(prima) - toNumber(reserve), 0);
  const firstDate = addMonths(today, 1);
  const secondDate = addMonths(today, 2);
  const primaDate = addDays(today, Math.max(toNumber(downPaymentDueDays), 0));

  return {
    term: totalTerm,
    financed,
    monthly,
    primaBalance,
    firstDate,
    secondDate,
    primaDate,
    dueDay: firstDate.getDate(),
    remainingCount: Math.max(totalTerm - 2, 0),
    remainingAmount: monthly * Math.max(totalTerm - 2, 0),
    paymentCount: totalTerm > 0 ? totalTerm + 1 + (primaBalance > 0 ? 1 : 0) : 0,
  };
};
