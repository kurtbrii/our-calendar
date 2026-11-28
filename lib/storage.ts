/**
 * The app's only storage: React state mirrored to localStorage.
 * This is the proof-of-concept store. When the database lands, replace this file and keep the call sites.
 *
 * Called from: CalendarApp (entries, label colors, notes, view)
 */
import { useEffect, useState } from "react";

/**
 * useState that also lives in localStorage under `key`.
 * It reads localStorage on the first render, so only use it in client-only components (ssr: false).
 *
 * @param key ex: "our-calendar.entries"
 * @param initial Value when nothing is stored yet. ex: []
 * @returns [value, setValue], like useState.
 */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial; // corrupt JSON: start clean instead of crashing the app
    }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue] as const;
}

/**
 * A short unique id. Not crypto.randomUUID: that is missing on plain-http LAN addresses (e.g. testing on a phone).
 *
 * @returns ex: "mi3k2x9qa7f1"
 */
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
