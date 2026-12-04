import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import debounce from "lodash.debounce";

export const reserveDraftKey = (projectId, lotId) => {
  if (projectId === null || projectId === undefined || projectId === "") {
    return null;
  }
  if (lotId === null || lotId === undefined || lotId === "") return null;
  return `fintera:reserve-draft:${projectId}:${lotId}`;
};

const resolveStorage = (storage) => {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  return window.localStorage;
};

export const readReserveDraft = (key, storage) => {
  const target = resolveStorage(storage);
  if (!key || !target) return null;
  try {
    const raw = target.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const writeReserveDraft = (key, draft, storage) => {
  const target = resolveStorage(storage);
  if (!key || !target) return false;
  try {
    target.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
};

export const removeReserveDraft = (key, storage) => {
  const target = resolveStorage(storage);
  if (!key || !target) return false;
  try {
    target.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

export const clearReserveDraft = (projectId, lotId, storage) =>
  removeReserveDraft(reserveDraftKey(projectId, lotId), storage);

export function useReserveDraft({
  projectId,
  lotId,
  draft,
  onRestore,
  clampDraft,
  enabled = true,
  debounceMs = 400,
  storage,
}) {
  const key = reserveDraftKey(projectId, lotId);
  const [restored, setRestored] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const storageRef = useRef(resolveStorage(storage));
  const onRestoreRef = useRef(onRestore);
  const clampDraftRef = useRef(clampDraft);
  const restoredKeyRef = useRef(null);

  useEffect(() => {
    storageRef.current = resolveStorage(storage);
  }, [storage]);

  useEffect(() => {
    onRestoreRef.current = onRestore;
  }, [onRestore]);

  useEffect(() => {
    clampDraftRef.current = clampDraft;
  }, [clampDraft]);

  useEffect(() => {
    if (!key) {
      setRestored(true);
      return;
    }
    if (restoredKeyRef.current === key) return;
    restoredKeyRef.current = key;

    const saved = readReserveDraft(key, storageRef.current);
    if (saved) {
      const next = clampDraftRef.current
        ? clampDraftRef.current(saved)
        : saved;
      onRestoreRef.current?.(next);
    }
    setRestored(true);
  }, [key]);

  const write = useCallback(
    (value) => {
      const saved = writeReserveDraft(key, value, storageRef.current);
      if (saved) setSavedAt(Date.now());
      return saved;
    },
    [key]
  );

  const debouncedSave = useMemo(
    () => debounce((value) => write(value), debounceMs),
    [write, debounceMs]
  );

  useEffect(() => () => debouncedSave.cancel(), [debouncedSave]);

  useEffect(() => {
    if (!enabled || !key || !restored) return undefined;
    debouncedSave(draft);
    return () => debouncedSave.cancel();
  }, [draft, enabled, key, restored, debouncedSave]);

  const saveNow = useCallback(() => {
    debouncedSave.cancel();
    return write(draft);
  }, [debouncedSave, draft, write]);

  const clear = useCallback(() => {
    debouncedSave.cancel();
    const cleared = removeReserveDraft(key, storageRef.current);
    setSavedAt(null);
    return cleared;
  }, [debouncedSave, key]);

  return { restored, savedAt, saveNow, clear };
}
