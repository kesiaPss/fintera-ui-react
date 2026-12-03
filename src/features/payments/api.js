import { apiClient } from "../../lib/apiClient";
import { fetchQuery } from "../../shared/api/queryCache";

export const paymentsApi = {
    list: (params) => apiClient.get('/api/v1/payments', { params }),
    getStats: () => apiClient.get('/api/v1/payments/stats'),
    // Payment writes invalidate /api/v1/payments; the TTL bounds stats drift
    // from scheduled status changes.
    getStatsCached: () =>
        fetchQuery("GET /api/v1/payments/stats", paymentsApi.getStats, {
            ttl: 60_000,
        }),
    // Approvals and receipts move contract schedule/payment state, so both
    // resource prefixes are cleared.
    approve: (id, body) => apiClient.post(`/api/v1/payments/${id}/approve`, body, {
        invalidate: ["/api/v1/payments", "/api/v1/contracts"],
    }),
    reject: (id, body) => apiClient.post(`/api/v1/payments/${id}/reject`, body, {
        invalidate: ["/api/v1/payments", "/api/v1/contracts"],
    }),
    downloadReceipt: (id) => apiClient.get(`/api/v1/payments/${id}/download_receipt`, { responseType: 'blob' }),
    uploadReceipt: (id, formData) => apiClient.post(`/api/v1/payments/${id}/upload_receipt`, formData, {
        invalidate: ["/api/v1/payments", "/api/v1/contracts"],
    }),
};
