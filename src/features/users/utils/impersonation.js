import { isHistoricalPlaceholderEmail } from "./historicalEmail";

const isTargetActive = (user) => {
  const raw = user?.status ?? user?.is_active;
  if (typeof raw === "boolean") return raw;
  return String(raw || "").toLowerCase() === "active";
};

/**
 * Gate for the admin "Log in as" action: admins impersonate active sellers
 * only. Single-level by construction (the target must be a seller, and sellers
 * never reach the caller check), plus an explicit impersonating guard so a
 * future admin-target extension cannot chain.
 */
export const canImpersonate = (
  viewer,
  target,
  { impersonating = false } = {}
) => {
  if (impersonating) return false;
  if (viewer?.role !== "admin") return false;
  if (!target?.id || target.id === viewer.id) return false;
  if (String(target.role || "").toLowerCase() !== "seller") return false;
  if (!isTargetActive(target)) return false;
  if (isHistoricalPlaceholderEmail(target)) return false;
  return true;
};
