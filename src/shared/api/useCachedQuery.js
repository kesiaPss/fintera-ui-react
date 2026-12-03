import { useCallback, useEffect, useRef, useState } from "react";
import { fetchQuery, normalizeKey, readEntry, subscribe } from "./queryCache";

/**
 * Cached GET with { data, error, loading, refetch }.
 * - ttl 0 (default): always fetches, still deduplicates in-flight calls.
 * - staleWhileRevalidate: renders the cached value immediately and swaps in
 *   the background refresh when it arrives.
 * refetch() bypasses the cache for one run.
 */
export const useCachedQuery = (
  url,
  fetcher,
  { ttl = 0, staleWhileRevalidate = false } = {}
) => {
  const key = normalizeKey("GET", url);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const forcedRef = useRef(false);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState(() => {
    const entry = readEntry(key);
    return {
      data: entry?.data,
      error: null,
      loading: !(entry && entry.expiresAt > Date.now()),
    };
  });

  useEffect(() => subscribe(key, () => {
    const entry = readEntry(key);
    if (entry) setState((s) => ({ ...s, data: entry.data, loading: false }));
  }), [key]);

  useEffect(() => {
    let cancelled = false;
    const force = forcedRef.current;
    forcedRef.current = false;
    const entry = readEntry(key);
    const isFresh = !force && entry && entry.expiresAt > Date.now();

    if (isFresh) {
      setState({ data: entry.data, error: null, loading: false });
      return undefined;
    }

    const useSwr = !force && staleWhileRevalidate && Boolean(entry);
    if (useSwr) {
      setState({ data: entry.data, error: null, loading: false });
    } else {
      setState((s) => ({ ...s, error: null, loading: true }));
    }

    const onDone = (data) => {
      if (!cancelled) setState({ data, error: null, loading: false });
    };
    const onErr = (error) => {
      // Keep the last known good data; the error is a non-blocking hint.
      if (!cancelled) setState((s) => ({ ...s, error, loading: false }));
    };

    const promise = fetchQuery(key, () => fetcherRef.current(), {
      ttl,
      staleWhileRevalidate: useSwr,
      onRefreshed: onDone,
      onError: onErr,
      force,
    });
    promise.then(onDone, onErr);
    return () => {
      cancelled = true;
    };
  }, [key, version, ttl, staleWhileRevalidate]);

  const refetch = useCallback(() => {
    forcedRef.current = true;
    setVersion((v) => v + 1);
  }, []);

  return { ...state, refetch };
};
