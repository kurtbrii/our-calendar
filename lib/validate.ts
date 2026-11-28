/**
 * Checks what the browser sends before it reaches the database, and returns only the parts we keep.
 * Server Functions accept any JSON from anyone with the link, so nothing from the client is trusted as is.
 *
 * Called from: app/actions.ts → clean*
 */
import { LABELS, SWATCHES, type CalendarData, type Entry, type Note } from "./labels.ts";

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/; // the database rejects impossible days like 2026-02-30
const MAX_FIELD = 1000;
const MAX_NOTE = 5000;
const MAX_TITLE = 120;
const MAX_IMPORT = { entries: 5000, notes: 1000 };

const invalid = (what: string): never => {
  throw new Error(`Invalid ${what}`);
};
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * @param id ex: "mwxr09cnokdbz7"
 * @returns The same id. ex: "mwxr09cnokdbz7"
 * @throws Error when it is not 1–64 letters, digits, "_" or "-".
 */
export const cleanId = (id: unknown): string => (typeof id === "string" && ID.test(id) ? id : invalid("id"));

/**
 * @param date ex: "2026-11-27"
 * @returns The same day key. ex: "2026-11-27"
 * @throws Error when it is not "YYYY-MM-DD".
 */
export const cleanDate = (date: unknown): string => (typeof date === "string" && DAY.test(date) ? date : invalid("date"));

/**
 * Keeps only the label's own fields, trimmed, and drops empty ones.
 *
 * @param input ex: { id: "a1", date: "2026-11-27", labelId: "food", values: { breakfast: " Pancakes ", extra: "x" } }
 * @returns ex: { id: "a1", date: "2026-11-27", labelId: "food", values: { breakfast: "Pancakes" } }
 * @throws Error on a bad id, date or label, a field over 1000 characters, or when every field is empty.
 */
export function cleanEntry(input: unknown): Entry {
  if (!isObject(input) || !isObject(input.values)) return invalid("entry");
  const label = LABELS.find((l) => l.id === input.labelId) ?? invalid("label");
  const date = cleanDate(input.date);
  const values: Record<string, string> = {};
  for (const { key } of label.fields) {
    const value = input.values[key];
    if (value === undefined) continue;
    if (typeof value !== "string" || value.length > MAX_FIELD) return invalid(key);
    if (value.trim()) values[key] = value.trim();
  }
  if (!Object.keys(values).length) return invalid("entry: every field is empty");
  return { id: cleanId(input.id), date, labelId: label.id, values };
}

/**
 * A note needs a title, text, or both. Notes saved before titles existed have no title; they get "".
 *
 * @param input ex: { id: "n1", title: " Flowers ", text: " Buy flowers ", created: "2026-11-27T09:00:00.000Z" }
 * @returns ex: { id: "n1", title: "Flowers", text: "Buy flowers", created: "2026-11-27T09:00:00.000Z" }
 * @throws Error on a bad id, a title over 120 or text over 5000 characters, or when both are empty.
 */
export function cleanNote(input: unknown): Note {
  if (!isObject(input) || typeof input.text !== "string" || !["string", "undefined"].includes(typeof input.title)) return invalid("note");
  const title = ((input.title as string | undefined) ?? "").trim();
  const text = input.text.trim();
  if (title.length > MAX_TITLE) return invalid("note title");
  if (text.length > MAX_NOTE) return invalid("note text");
  if (!title && !text) return invalid("note: title and text are empty");
  const created = typeof input.created === "string" && !Number.isNaN(Date.parse(input.created)) ? input.created : new Date().toISOString();
  return { id: cleanId(input.id), title, text, created };
}

/**
 * @param labelId ex: "stroll"
 * @param color ex: "#7A4E63"
 * @returns ex: { labelId: "stroll", color: "#7A4E63" }
 * @throws Error when the label is unknown or the color is not one of SWATCHES.
 */
export function cleanColor(labelId: unknown, color: unknown) {
  const label = LABELS.find((l) => l.id === labelId) ?? invalid("label");
  if (!Object.values(SWATCHES).includes(color as string)) return invalid("color");
  return { labelId: label.id, color: color as string };
}

/**
 * Old localStorage data: keeps every valid item and skips the rest, so one bad item does not block the import.
 *
 * @param input ex: { entries: [entry, { junk: true }], notes: [note], colors: { stroll: "#7A4E63", food: "red" } }
 * @returns ex: { entries: [entry], notes: [note], colors: { stroll: "#7A4E63" } }
 * @throws Error when the shape is wrong or there are more than 5000 entries or 1000 notes.
 */
export function cleanImport(input: unknown): CalendarData {
  if (!isObject(input) || !Array.isArray(input.entries) || !Array.isArray(input.notes) || !isObject(input.colors)) {
    return invalid("import");
  }
  if (input.entries.length > MAX_IMPORT.entries || input.notes.length > MAX_IMPORT.notes) return invalid("import: too many items");
  const keep = <T>(clean: () => T): T[] => {
    try {
      return [clean()];
    } catch {
      return [];
    }
  };
  return {
    entries: input.entries.flatMap((e) => keep(() => cleanEntry(e))),
    notes: input.notes.flatMap((n) => keep(() => cleanNote(n))),
    colors: Object.fromEntries(
      Object.entries(input.colors).flatMap(([id, color]) => keep(() => cleanColor(id, color)).map((c) => [c.labelId, c.color])),
    ),
  };
}
