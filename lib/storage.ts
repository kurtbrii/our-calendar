/**
 * Browser-side storage: per-device view settings in localStorage, and reading the data the
 * localStorage version of the app left behind so it can move to the database once.
 *
 * Called from: CalendarApp (view, notes panel, label visibility, legacy import)
 */
import { useEffect, useState } from "react";
import type { CalendarData } from "./labels";

/** Keys the localStorage version of the app saved its data under. */
const LEGACY = ["our-calendar.entries", "our-calendar.notes", "our-calendar.labels"];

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

/**
 * What the localStorage version of the app saved in this browser, or null when there is nothing to move.
 * The server checks every item again; this only gathers it.
 *
 * @returns ex: { entries: [entry], notes: [note], colors: { stroll: "#7A4E63" } }
 */
export function readLegacy(): CalendarData | null {
  const read = (key: string) => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null; // corrupt JSON cannot be imported; skip it rather than break the page
    }
  };
  const [entries, notes, prefs] = LEGACY.map(read);
  if (!entries && !notes && !prefs) return null;
  const colors = Object.fromEntries(
    Object.entries((prefs ?? {}) as Record<string, { color?: string }>).flatMap(([id, p]) => (p?.color ? [[id, p.color]] : [])),
  );
  return { entries: Array.isArray(entries) ? entries : [], notes: Array.isArray(notes) ? notes : [], colors };
}

/** Removes the old keys. Call only after the server confirmed the import, so nothing is lost on failure. */
export const clearLegacy = () => LEGACY.forEach((key) => localStorage.removeItem(key));
