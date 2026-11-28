/**
 * Label definitions and the calendar's data shapes (shared by the browser and the server).
 * The day dialog and the chips read the fields, so a new label is one more object in LABELS.
 *
 * Called from: CalendarApp → LabelList / DayDialog / Chips; app/actions.ts and db/queries.ts (types, validation)
 */

export type Field = { key: string; name: string; type?: "time" | "textarea" };

export type Label = {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  /** true when a day holds at most one entry of this label (one breakfast, lunch and dinner). */
  once: boolean;
  fields: Field[];
};

/** One thing written on one day. ex: { id: "lq2x9k3", date: "2026-11-26", labelId: "food", values: { lunch: "Adobo" } } */
export type Entry = { id: string; date: string; labelId: string; values: Record<string, string> };

/** A title, text, or both. ex: { id: "mi3k2x9qa7f1", title: "Dinner", text: "Book the table for Saturday", created: "2026-11-26T09:30:00.000Z" } */
export type Note = { id: string; title: string; text: string; created: string };

/**
 * Everything the calendar loads from the database.
 * ex: { entries: [entry], notes: [note], colors: { food: "#B0643F", stroll: "#6F7D5C", general: "#5E4B43" } }
 */
export type CalendarData = { entries: Entry[]; notes: Note[]; colors: Record<string, string> };

export const LABELS: Label[] = [
  {
    id: "food",
    name: "Food",
    color: "#B0643F",
    visible: true,
    once: true,
    fields: [
      { key: "breakfast", name: "Breakfast" },
      { key: "lunch", name: "Lunch" },
      { key: "dinner", name: "Dinner" },
    ],
  },
  {
    id: "stroll",
    name: "Stroll",
    color: "#6F7D5C",
    visible: true,
    once: false,
    fields: [
      { key: "location", name: "Location" },
      { key: "time", name: "Time", type: "time" },
    ],
  },
  {
    id: "general",
    name: "General",
    color: "#5E4B43",
    visible: true,
    once: false,
    fields: [
      { key: "title", name: "Title" },
      { key: "details", name: "Details", type: "textarea" },
    ],
  },
];

/** Label colors on offer, picked to sit well with Walnut Noir (#2E1F1B / #5E4B43). */
export const SWATCHES = {
  Noir: "#2E1F1B",
  Walnut: "#5E4B43",
  Cocoa: "#7A5240",
  Terracotta: "#B0643F",
  Sand: "#C4A27A",
  Olive: "#6F7D5C",
  Slate: "#52677A",
  Plum: "#7A4E63",
  Rust: "#9A3F2F",
};

/**
 * One line of text for a chip.
 *
 * @param entry ex: { …, labelId: "food", values: { breakfast: "Pancakes", dinner: "Sinigang" } }
 * @param label The entry's label. ex: LABELS[0]
 * @returns The filled values in field order. ex: "Pancakes · Sinigang"
 */
export const summary = (entry: Entry, label: Label) =>
  label.fields.map((f) => entry.values[f.key]?.trim()).filter(Boolean).join(" · ");

/**
 * Hover text with field names, so a short chip still shows which meal is which.
 *
 * @param entry ex: { …, values: { breakfast: "Pancakes", dinner: "Sinigang" } }
 * @param label ex: LABELS[0]
 * @returns ex: "Breakfast: Pancakes\nDinner: Sinigang"
 */
export const details = (entry: Entry, label: Label) =>
  label.fields
    .filter((f) => entry.values[f.key]?.trim())
    .map((f) => `${f.name}: ${entry.values[f.key]}`)
    .join("\n");
