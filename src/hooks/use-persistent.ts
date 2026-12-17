"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** localStorage-backed string state, hydration-safe (server renders the fallback). */
export function usePersistentString<T extends string>(key: string, fallback: T, isValid: (v: string) => v is T = (v): v is T => !!v) {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = raw !== null && isValid(raw) ? raw : fallback;
  const set = useCallback(
    (v: T) => {
      try { localStorage.setItem(key, v); } catch {}
      emit();
    },
    [key]
  );
  return [value, set] as const;
}

/** Current time rounded to the minute; null during SSR/prerender. */
const minuteNow = () => Math.floor(Date.now() / 60_000) * 60_000;
function subscribeMinute(cb: () => void) {
  const id = setInterval(cb, 15_000);
  return () => clearInterval(id);
}
export function useMinuteClock() {
  return useSyncExternalStore<number | null>(subscribeMinute, minuteNow, () => null);
}
