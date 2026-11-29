"use server";

/**
 * Every write the calendar makes: entries, notes, label colors, and the one-time import from localStorage.
 * Server Functions are public HTTP endpoints, so each one checks its input before it touches the database.
 * shortcut: no login and no rate limit yet; anyone with the link can write (the DB checks cap each row's size).
 *
 * Called from: CalendarApp (and DayDialog / NotesPanel / LabelList through it) → these functions
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { loadCalendar } from "@/db/queries";
import { entries, labels, notes } from "@/db/schema";
import type { CalendarData, Entry, Note } from "@/lib/labels";
import { cleanColor, cleanDate, cleanEntry, cleanId, cleanImport, cleanNote } from "@/lib/validate";

/**
 * Adds an entry, or updates its fields when the id exists. Date and label never change on update.
 *
 * @param input ex: { id: "mwxr09cnokdbz7", date: "2026-11-27", labelId: "food", values: { breakfast: "Pancakes" } }
 * @throws Error when the input is invalid, or a second Food is added to a day (database unique index).
 */
export async function saveEntry(input: Entry) {
  const entry = cleanEntry(input);
  await db.insert(entries).values(entry).onConflictDoUpdate({
    target: entries.id,
    set: { values: entry.values, updatedAt: new Date() },
    setWhere: and(eq(entries.date, entry.date), eq(entries.labelId, entry.labelId)), // an id cannot move to another day or label
  });
}

/**
 * Moves an entry to another day (drag and drop in either view).
 *
 * @param id ex: "mwxr09cnokdbz7"
 * @param date The day it was dropped on. ex: "2026-11-30"
 * @throws Error when the input is invalid, or a Food lands on a day that has one (database unique index).
 */
export async function moveEntry(id: string, date: string) {
  await db.update(entries).set({ date: cleanDate(date), updatedAt: new Date() }).where(eq(entries.id, cleanId(id)));
}

/** @param id ex: "mwxr09cnokdbz7" */
export async function deleteEntry(id: string) {
  await db.delete(entries).where(eq(entries.id, cleanId(id)));
}

/**
 * Adds a note, or updates its title and text when the id exists. The created date never changes.
 *
 * @param note ex: { id: "mi3k2x9qa7f1", title: "Flowers", text: "Buy flowers", created: "2026-11-27T09:00:00.000Z" } (created is set by the database)
 */
export async function saveNote(note: Note) {
  const { id, title, text } = cleanNote(note);
  await db.insert(notes).values({ id, title, body: text }).onConflictDoUpdate({
    target: notes.id,
    set: { title, body: text, updatedAt: new Date() },
  });
}

/** @param id ex: "mi3k2x9qa7f1" */
export async function deleteNote(id: string) {
  await db.delete(notes).where(eq(notes.id, cleanId(id)));
}

/**
 * @param labelId ex: "stroll"
 * @param color One of SWATCHES. ex: "#7A4E63"
 */
export async function saveLabelColor(labelId: string, color: string) {
  const clean = cleanColor(labelId, color);
  await db.update(labels).set({ color: clean.color, updatedAt: new Date() }).where(eq(labels.id, clean.labelId));
}

/**
 * Copies what one browser had in localStorage into the database. Safe to run twice: rows that already exist,
 * and a second Food on a day that has one, are skipped.
 *
 * @param input ex: { entries: [entry], notes: [note], colors: { stroll: "#7A4E63" } }
 * @returns The whole calendar after the import, so the browser shows exactly what the database holds.
 */
export async function importLocal(input: CalendarData): Promise<CalendarData> {
  const data = cleanImport(input);
  if (data.entries.length) await db.insert(entries).values(data.entries).onConflictDoNothing();
  if (data.notes.length) {
    await db.insert(notes)
      .values(data.notes.map((n) => ({ id: n.id, title: n.title, body: n.text, createdAt: new Date(n.created) })))
      .onConflictDoNothing();
  }
  for (const [labelId, color] of Object.entries(data.colors)) await saveLabelColor(labelId, color);
  return loadCalendar();
}
