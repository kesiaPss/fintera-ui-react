/**
 * Reservation payments follow a strict review order: the contract must be
 * approved before its reservation payment can be accepted.
 */
export function reservationApprovalBlocked(payment) {
  const isReservation =
    String(payment?.payment_type || "").toLowerCase() === "reservation";
  if (!isReservation) return false;

  // The payments list returns the contract state as a flat `contract_status`
  // field; other payloads may nest the contract, so accept both shapes.
  const contractStatus = String(
    payment?.contract_status || payment?.contract?.status || ""
  ).toLowerCase();
  return contractStatus !== "approved";
}

/**
 * Defaults for the approval confirmation. A submitted collection carries the
 * amount the seller declared with the receipt, which is the total received and
 * already includes the late interest, so it is not added again. Other payments
 * keep the scheduled installment plus interest.
 */
export function approvalDefaults(payment) {
  const status = String(payment?.status || "").toLowerCase();
  const declared = Number(payment?.declared_amount ?? 0);

  if (status === "submitted" && declared > 0) {
    return { amount: declared, interest: 0 };
  }

  return {
    amount: payment?.amount ?? "",
    interest: payment?.interest_amount || 0,
  };
}
