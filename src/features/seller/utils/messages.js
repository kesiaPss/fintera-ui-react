import { formatDate, money } from "./format";

const accountLine = (account) => {
  const parts = [
    account?.bank_name,
    account?.account_number,
    account?.beneficiary_name,
  ].filter(Boolean);
  return parts.length ? `• ${parts.join(" · ")}` : "";
};

export const formatAccountsForMessage = (accounts) =>
  (Array.isArray(accounts) ? accounts : [])
    .map(accountLine)
    .filter(Boolean)
    .join("\n");

export const composeReminderMessage = ({ t, row, accounts }) => {
  const installment = row?.installmentLabel || t("seller.installment");
  const lot = [row?.lotName, row?.projectName].filter(Boolean).join(" · ");
  const amount = money(row?.amount);
  const mora = Number(row?.lateFee || 0);
  const base = Number(row?.amount || 0) - mora;
  const accountText =
    formatAccountsForMessage(accounts) || t("sellerHome.whatsappNoAccounts");

  if (row?.status === "overdue") {
    return t("sellerHome.whatsappReminderOverdue", {
      name: row?.clientName || "",
      installment,
      lot,
      due: formatDate(row?.dueDate),
      amount,
      moraDetail:
        mora > 0
          ? t("sellerHome.whatsappMoraDetail", {
              installment: money(base),
              mora: money(mora),
            })
          : "",
      accounts: accountText,
    });
  }

  return t("sellerHome.whatsappReminder", {
    name: row?.clientName || "",
    installment,
    lot,
    amount,
    accounts: accountText,
  });
};

export const composeShareMessage = ({ t, sellerName, url, appName }) =>
  t("sellerHome.whatsappShare", {
    seller: sellerName || "",
    url: url || "",
    appName: appName || "",
  });
