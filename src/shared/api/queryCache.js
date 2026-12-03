// Module-level in-memory cache for API reads: TTL freshness, in-flight
// deduplication and prefix invalidation driven by successful mutations.
// Disabled by default (ttl: 0); every call site opts in explicitly.

const MAX_ENTRIES = 64;

// key -> { data, fetchedAt, expiresAt } (Map order = LRU)
const entries = new Map();
// key -> { promise, startedEpoch }
const inflight = new Map();
// key -> epoch of the last invalidation while a request was in flight
const invalidatedEpoch = new Map();
// key -> Set<listener>
const listeners = new Map();

// Monotonic counter: a response only populates the cache when no
// invalidation happened after its request started (Date.now() alone is
// ambiguous within the same millisecond).
let epoch = 0;

export const normalizeKey = (method, url) => {
  const [path, query] = String(url).split("?");
  const params = new URLSearchParams(query || "");
  params.sort();
  const normalized = params.toString();
  return `${String(method).toUpperCase()} ${normalized ? `${path}?${normalized}` : path}`;
};

const keyUrl = (key) => key.slice(key.indexOf(" ") + 1);

const touch = (key, entry) => {
  entries.delete(key);
  entries.set(key, entry);
};

const emit = (key) => {
  listeners.get(key)?.forEach((listener) => listener());
};

export const readEntry = (key) => {
  const entry = entries.get(key);
  if (!entry) return undefined;
  touch(key, entry);
  return entry;
};

const writeEntry = (key, data, ttl, now) => {
  entries.set(key, { data, fetchedAt: now, expiresAt: now + ttl });
  while (entries.size > MAX_ENTRIES) {
    entries.delete(entries.keys().next().value);
  }
};

/**
 * Drop every cached GET whose URL starts with the given path prefix, e.g.
 * "/api/v1/projects" also clears "/api/v1/projects/1/lots?page=2".
 */
export const invalidatePrefix = (prefix) => {
  epoch += 1;
  for (const key of [...entries.keys(), ...inflight.keys()]) {
    if (!keyUrl(key).startsWith(prefix)) continue;
    entries.delete(key);
    invalidatedEpoch.set(key, epoch);
  }
};

const startFetch = (key, fetcher, ttl) => {
  const running = inflight.get(key);
  if (running) return running.promise;
  const startedEpoch = epoch;
  const promise = Promise.resolve()
    .then(fetcher)
    .then((data) => {
      const staleWrite = (invalidatedEpoch.get(key) ?? 0) > startedEpoch;
      invalidatedEpoch.delete(key);
      if (!staleWrite) {
        writeEntry(key, data, ttl, Date.now());
        emit(key);
      }
      return data;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, { promise, startedEpoch });
  return promise;
};

/**
 * Resolve API data through the cache.
 * - Fresh entry: resolves from cache without a request.
 * - Expired entry + staleWhileRevalidate: resolves with the cached value now
 *   and delivers the network result through onRefreshed/onError.
 * - Otherwise: deduplicated network promise (ttl 0 keeps it unfresh after).
 * force: bypass the cache read, still deduplicate and store.
 */
export const fetchQuery = (
  key,
  fetcher,
  {
    ttl = 0,
    staleWhileRevalidate = false,
    onRefreshed,
    onError,
    force = false,
  } = {}
) => {
  const entry = readEntry(key);
  const now = Date.now();
  if (!force && entry && entry.expiresAt > now) return Promise.resolve(entry.data);
  if (!force && entry && staleWhileRevalidate) {
    startFetch(key, fetcher, ttl).then(
      (data) => onRefreshed?.(data),
      (error) => onError?.(error)
    );
    return Promise.resolve(entry.data);
  }
  return startFetch(key, fetcher, ttl);
};

export const subscribe = (key, listener) => {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(listener);
  return () => {
    listeners.get(key)?.delete(listener);
  };
};

export const clearQueryCache = () => {
  entries.clear();
  inflight.clear();
  invalidatedEpoch.clear();
  listeners.clear();
};
