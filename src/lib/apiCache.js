// The service worker in vite.config.js stores cached GET responses under
// API_CACHE_NAME. The names must stay in sync so page-side purges hit the
// same Workbox cache.
export const API_CACHE_NAME = "api-cache";
export const IMAGE_CACHE_NAME = "image-cache";

/**
 * Best-effort emptying of the service worker's API runtime cache. Called
 * after successful writes so the NetworkFirst fallback (offline or slow
 * network) cannot serve pre-mutation GETs.
 * @returns {Promise<void>} Resolves even when Cache Storage is unavailable.
 */
export const purgeApiCache = () => {
  if (typeof caches === "undefined") return Promise.resolve();
  return caches
    .open(API_CACHE_NAME)
    .then(async (cache) => {
      const requests = await cache.keys();
      await Promise.all(requests.map((request) => cache.delete(request)));
    })
    .then(() => undefined)
    .catch(() => undefined);
};
