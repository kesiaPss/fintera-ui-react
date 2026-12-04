import { API_URL } from "@config";
import { purgeApiCache } from "./apiCache";
import { invalidatePrefix } from "@/shared/api/queryCache";

const HEADERS_DEFAULT = {
    "Content-Type": "application/json",
};

let authToken = null;

export const setAuthToken = (token) => {
    authToken = token;
};

/**
 * First path segments of an endpoint, e.g. "/api/v1/projects/7/lots" ->
 * "/api/v1/projects". Used to invalidate in-memory reads for the mutated
 * resource when no explicit prefixes are given.
 */
export const deriveResourcePrefix = (endpoint) => {
    const path = String(endpoint).split("?")[0].split("#")[0];
    const segments = path.split("/").filter(Boolean);
    return `/${segments.slice(0, 3).join("/")}`;
};

/**
 * Generic API client wrapper
 * @param {string} endpoint - Relative API endpoint (e.g., '/api/v1/projects')
 * @param {object} options - Fetch options (method, body, etc.) plus an
 *   optional `invalidate: string[]` of query-cache path prefixes for writes
 *   that touch resources other than the endpoint's own.
 * @returns {Promise<any>} - Parsed JSON response
 */
export async function request(endpoint, { body, invalidate, ...customConfig } = {}) {
    if (customConfig.params) {
        const query = new URLSearchParams(
            Object.entries(customConfig.params).filter(
                ([, value]) => value !== undefined && value !== null && value !== ""
            )
        ).toString();
        if (query) {
            endpoint += `${endpoint.includes("?") ? "&" : "?"}${query}`;
        }
        delete customConfig.params;
    }

    // The AuthContext hydrates the in-memory token in an effect. Requests that
    // fire during the first paint (for example the notifications bell) can run
    // before that effect, so fall back to the persisted token instead of
    // sending an unauthenticated request that returns a spurious 401.
    let token = authToken;
    if (!token && typeof window !== "undefined") {
        token = window.localStorage.getItem("token");
    }
    const headers = { ...HEADERS_DEFAULT };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const config = {
        method: body ? "POST" : "GET",
        ...customConfig,
        headers: {
            ...headers,
            ...customConfig.headers,
        },
    };

    if (body) {
        if (body instanceof FormData) {
            // Let the browser set the Content-Type header with the boundary
            delete config.headers["Content-Type"];
            config.body = body;
        } else {
            config.body = JSON.stringify(body);
        }
    }

    let response, data;
    try {
        response = await fetch(`${API_URL}${endpoint}`, config);
    } catch (error) {
        if (error.name === 'AbortError' || error.code === 20 || error.message?.includes('aborted')) {
            throw error;
        }
        console.error("API Network Error:", error);
        throw new Error("Network error", { cause: error });
    }

    // Handle 401 Unauthorized globally. Only broadcast when the request
    // actually carried a token; an anonymous 401 is not a session expiry.
    if (response.status === 401) {
        if (token) {
            console.warn("Unauthorized access - dispatching auth:unauthorized event");
            window.dispatchEvent(new CustomEvent("auth:unauthorized"));
        }
        return Promise.reject({ message: "Unauthorized", status: 401 });
    }

    // A successful write makes cached reads stale. Clear the in-memory query
    // cache for the affected resource(s) and purge the service worker's
    // NetworkFirst API cache so neither layer can serve pre-mutation data.
    if (response.ok && config.method !== "GET") {
        purgeApiCache();
        const prefixes = invalidate ?? [deriveResourcePrefix(endpoint)];
        for (const prefix of prefixes) {
            invalidatePrefix(prefix);
        }
    }

    if (customConfig.responseType === 'response') {
        // Raw mode: the caller inspects status/headers/body itself (e.g. to
        // distinguish a binary file from a JSON envelope or a 404).
        return response;
    }

    if (customConfig.responseType === 'blob') {
        if (response.ok) {
            return response.blob();
        }
        // If blob request fails, still try to parse error as json if possible, or text
        try {
            const text = await response.text();
            data = text ? JSON.parse(text) : {};
        } catch {
            data = {};
        }
    } else {
        try {
            const text = await response.text();
            data = text ? JSON.parse(text) : {};
        } catch {
            data = {};
        }
    }

    if (response.ok) {
        return data;
    } else {
        const error = {
            message: data.message || data.error || "Something went wrong",
            status: response.status,
            // Machine-readable error code from the API body (e.g. SELLER_INACTIVE),
            // so callers can branch without matching on message text.
            code: data.code ?? null,
            errors: data.errors,
            // Raw body, so callers can read detail fields (e.g. pricing
            // min/max, missing document kinds) without enumerating them here.
            body: data,
        };
        return Promise.reject(error);
    }
}

export const apiClient = {
    get: (endpoint, options = {}) => request(endpoint, { ...options, method: "GET" }),
    post: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "POST", body }),
    put: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PUT", body }),
    patch: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PATCH", body }),
    delete: (endpoint, options = {}) => request(endpoint, { ...options, method: "DELETE" }),
};
