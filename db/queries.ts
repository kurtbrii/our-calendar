/**
 * Reads the calendar from the database in the shape the app already uses (Entry, Note, colors).
 * Server-only, so queries and the connection string stay out of the browser bundle.
 *
 * Called from: app/page.tsx → CalendarWithData → loadCalendar; app/actions.ts → importLocal → loadCalendar
 */
import "server-only";
import { desc } from "drizzle-orm";
import type { CalendarData } from "@/lib/labels";
import { db } from "./index";
import { entries, labels, notes } from "./schema";

/**
 * Loads every entry, every note (newest first) and each label's color.
 *
 * @returns ex: { entries: [{ id: "a1", date: "2026-11-27", labelId: "food", values: { breakfast: "Pancakes" } }],
 *                notes: [{ id: "n1", title: "Flowers", text: "Buy flowers", created: "2026-11-27T09:00:00.000Z" }],
 *                colors: { food: "#B0643F", stroll: "#6F7D5C", general: "#5E4B43" } }
 */
export async function loadCalendar(): Promise<CalendarData> {
  const [entryRows, noteRows, labelRows] = await Promise.all([
    // shortcut: loads every entry ever written; load one year at a time if the page gets slow
    db.select({ id: entries.id, date: entries.date, labelId: entries.labelId, values: entries.values }).from(entries),
    db.select().from(notes).orderBy(desc(notes.createdAt)),
    db.select().from(labels),
  ]);
  return {
    entries: entryRows,
    notes: noteRows.map((n) => ({ id: n.id, title: n.title, text: n.body, created: n.createdAt.toISOString() })),
    colors: Object.fromEntries(labelRows.map((l) => [l.id, l.color])),
  };
}
