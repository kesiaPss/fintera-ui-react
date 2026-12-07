import { useEffect, useRef, useState } from "react";
import { financingPreviewAPI } from "../../api";

export const FINANCING_PREVIEW_DEBOUNCE_MS = 350;

// Pricing codes the preview endpoint answers with 400 when the inputs violate
// the finance policy. They are surfaced as field errors in the wizard.
export const PRICING_ERROR_CODES = [
  "DOWN_PAYMENT_BELOW_MINIMUM",
  "RESERVE_BELOW_MINIMUM_PERCENT",
  "RESERVE_ABOVE_DOWN_PAYMENT",
  "DOWN_PAYMENT_ABOVE_MAXIMUM",
  "PAYMENT_TERM_OUT_OF_RANGE",
];

/**
 * Debounced GET /api/v1/public/financing/preview for the reservation wizard.
 *
 * - Every input change cancels the pending request (AbortController) and a
 *   monotonic request id guards against out-of-order responses.
 * - While pending, after a failure, or when the endpoint is unavailable the
 *   hook reports `preview: null` so consumers fall back to the local plan.
 * - `error` is only set for known pricing codes; transport/500 failures are
 *   silent on purpose (the local plan already covers them).
 */
export function useFinancingPreview({
  price,
  reserve,
  downPayment,
  paymentTerm,
  financingType,
  maxPaymentDate,
  enabled = false,
  debounceMs = FINANCING_PREVIEW_DEBOUNCE_MS,
}) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (!enabled) {
      setPreview(null);
      setError(null);
      setLoading(false);
      return undefined;
    }

    setPreview(null);
    setError(null);
    setLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => {
      const params = {
        price,
        reserve,
        down_payment: downPayment,
        payment_term: paymentTerm,
        financing_type: financingType,
      };
      // Only cash collects a payment date inside the wizard; the bank sets
      // its own later, so its preview never carries one.
      if (maxPaymentDate) params.max_payment_date = maxPaymentDate;
      financingPreviewAPI
        .preview(params, { signal: controller.signal })
        .then((data) => {
          if (requestIdRef.current !== requestId) return;
          setPreview(data ?? null);
          setError(null);
          setLoading(false);
        })
        .catch((requestError) => {
          if (requestIdRef.current !== requestId) return;
          if (requestError?.name === "AbortError") return;
          setPreview(null);
          setError(
            PRICING_ERROR_CODES.includes(requestError?.code)
              ? requestError
              : null
          );
          setLoading(false);
        });
    }, debounceMs);

    return () => {
      // Invalidate this request so a late resolve (e.g. after unmount) is
      // ignored even when no new effect run replaces the id.
      requestIdRef.current += 1;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    enabled,
    price,
    reserve,
    downPayment,
    paymentTerm,
    financingType,
    maxPaymentDate,
    debounceMs,
  ]);

  return { preview, error, loading };
}

export default useFinancingPreview;
