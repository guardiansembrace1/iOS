import { useSyncExternalStore } from "react";

/**
 * A value kept on this device, for readers who have no account.
 *
 * Components read it with `useValue`, which re-renders them on every change,
 * including changes made in another tab. If storage is blocked (private
 * browsing), the value still works until the app closes.
 */
export interface DeviceStore<T> {
  get: () => T;
  set: (value: T) => void;
  useValue: () => T;
}

export function createDeviceStore<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T
): DeviceStore<T> {
  const listeners = new Set<() => void>();
  // Kept between reads: React needs the same object back until it changes.
  let cached: { value: T } | null = null;

  function read(): T {
    try {
      const raw = localStorage.getItem(key);
      const value: unknown = raw === null ? fallback : JSON.parse(raw);
      return isValid(value) ? value : fallback;
    } catch {
      return fallback;
    }
  }

  function get(): T {
    cached ??= { value: read() };
    return cached.value;
  }

  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== key) return;
    cached = null;
    listeners.forEach((notify) => notify());
  }

  function subscribe(notify: () => void) {
    if (listeners.size === 0) {
      window.addEventListener("storage", onStorage);
    }
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  }

  return {
    get,
    set(value) {
      cached = { value };
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Blocked or full storage: keep the value in memory.
      }
      listeners.forEach((notify) => notify());
    },
    // The server has no storage, so pages are prerendered with the fallback.
    useValue: () => useSyncExternalStore(subscribe, get, () => fallback),
  };
}

/** Builds a check for a stored list whose items have these text fields. */
export function isListOf<T>(...fields: (keyof T & string)[]) {
  return (value: unknown): value is T[] =>
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        fields.every((field) => typeof (item as Record<string, unknown>)[field] === "string")
    );
}
