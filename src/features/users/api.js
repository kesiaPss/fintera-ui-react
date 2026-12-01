import { apiClient } from "../../lib/apiClient";

export const usersApi = {
    getStats: () => apiClient.get("/api/v1/users/stats"),
    list: (params) => {
        const query = new URLSearchParams(params).toString();
        return apiClient.get(`/api/v1/users?${query}`);
    },
    get: (id) => apiClient.get(`/api/v1/users/${id}`),
    create: (data) => apiClient.post("/api/v1/users", data),
    update: (id, data) => apiClient.put(`/api/v1/users/${id}`, data),
    delete: (id) => apiClient.delete(`/api/v1/users/${id}`),
    uploadPicture: (id, formData) => apiClient.post(`/api/v1/users/${id}/picture`, formData),
    toggleStatus: (id) => apiClient.put(`/api/v1/users/${id}/toggle_status`),
    resendConfirmation: (id) => apiClient.post(`/api/v1/users/${id}/resend_confirmation`),
    getSummary: (id) => apiClient.get(`/api/v1/users/${id}/summary`),
    getContracts: (id) => apiClient.get(`/api/v1/users/${id}/contracts`),
    // Portfolio listing. Without sellerId it asks for every seller's clients.
    listClients: ({ sellerId, ...params } = {}) => {
        const query = new URLSearchParams(
            Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
        ).toString();
        const path = sellerId
            ? `/api/v1/users/${sellerId}/clients`
            : "/api/v1/users/clients";
        return apiClient.get(`${path}${query ? `?${query}` : ""}`);
    },
    getClients: (id, params = {}) => {
        const query = new URLSearchParams(params).toString();
        return apiClient.get(
            `/api/v1/users/${id}/clients${query ? `?${query}` : ""}`
        );
    },
    reassignClients: (id, data) =>
        apiClient.post(`/api/v1/users/${id}/clients/reassign`, data),
    getPayments: (id) => apiClient.get(`/api/v1/users/${id}/payments`),
    changePassword: (id, data) => apiClient.patch(`/api/v1/users/${id}/change_password`, data),
    sendRecoveryCode: (email) => apiClient.post("/api/v1/users/send_recovery_code", { email }),
    verifyRecoveryCode: (email, code) => apiClient.post("/api/v1/users/verify_recovery_code", { email, code }),
    updatePasswordWithCode: (data) => apiClient.post("/api/v1/users/update_password_with_code", data),
};
