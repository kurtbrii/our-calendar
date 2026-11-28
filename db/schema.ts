/**
 * The database tables, all inside the Postgres schema "production".
 * Replaces localStorage as the home of entries, notes and label colors. Checks here are the last line of
 * defense: the app is open to anyone with the link, so bad input must fail even if a server check is missed.
 *
 * Called from: drizzle.config.ts → drizzle-kit (migrations); db/index.ts → queries
 */
import { sql } from "drizzle-orm";
import { check, date, index, jsonb, pgSchema, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const production = pgSchema("production");

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
};

/** One row per label. Names and fields stay in lib/labels.ts; only the color is user data. ex: { id: "food", color: "#B0643F" } */
export const labels = production.table(
  "labels",
  {
    id: text("id").primaryKey(),
    color: text("color").notNull(),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [
    check("labels_id_format", sql`${t.id} ~ '^[a-z][a-z0-9_-]{0,31}$'`),
    check("labels_color_hex", sql`${t.color} ~ '^#[0-9A-Fa-f]{6}$'`),
  ],
);

/**
 * One row per thing written on a day. `values` is jsonb so a new label needs no migration.
 * ex: { id: "mwxr09cnokdbz7", date: "2026-11-27", labelId: "food", values: { breakfast: "Pancakes" } }
 */
export const entries = production.table(
  "entries",
  {
    id: text("id").primaryKey(), // the id the app makes, so importing from localStorage cannot duplicate rows
    date: date("date", { mode: "string" }).notNull(), // a calendar day, so time zones cannot move it
    labelId: text("label_id").notNull().references(() => labels.id, { onDelete: "restrict" }),
    values: jsonb("values").$type<Record<string, string>>().notNull().default({}),
    ...timestamps,
  },
  (t) => [
    index("entries_date_idx").on(t.date),
    uniqueIndex("entries_food_once_per_day").on(t.date).where(sql`${t.labelId} = 'food'`),
    check("entries_id_format", sql`${t.id} ~ '^[A-Za-z0-9_-]{1,64}$'`),
    check("entries_values_object", sql`jsonb_typeof(${t.values}) = 'object'`),
    check("entries_values_size", sql`octet_length(${t.values}::text) <= 4000`),
  ],
);

/** A reminder from the Notes panel: a title, text, or both. ex: { id: "mi3k2x9qa7f1", title: "Dinner", body: "Book the table for Saturday" } */
export const notes = production.table(
  "notes",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull().default(""),
    body: text("body").notNull(),
    ...timestamps,
  },
  (t) => [
    index("notes_created_at_idx").on(t.createdAt), // the panel lists newest first
    check("notes_id_format", sql`${t.id} ~ '^[A-Za-z0-9_-]{1,64}$'`),
    check("notes_title_length", sql`char_length(${t.title}) <= 120`),
    check("notes_body_length", sql`char_length(${t.body}) <= 5000`),
    check("notes_not_empty", sql`char_length(${t.title}) > 0 or char_length(${t.body}) > 0`),
  ],
);
