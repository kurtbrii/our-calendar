/** Checks the input rules every Server Function relies on. Run with `npm test`. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanColor, cleanDate, cleanEntry, cleanId, cleanImport, cleanNote } from "./validate.ts";

const food = { id: "a1", date: "2026-11-27", labelId: "food", values: { breakfast: " Pancakes ", lunch: "", extra: "dropped" } };

test("entry keeps only the label's filled fields, trimmed", () => {
  assert.deepEqual(cleanEntry(food), { id: "a1", date: "2026-11-27", labelId: "food", values: { breakfast: "Pancakes" } });
});

test("entry rejects bad input", () => {
  assert.throws(() => cleanEntry(null));
  assert.throws(() => cleanEntry({ ...food, labelId: "party" }), /label/);
  assert.throws(() => cleanEntry({ ...food, date: "27/11/2026" }), /date/);
  assert.throws(() => cleanEntry({ ...food, id: "a b; drop table" }), /id/);
  assert.throws(() => cleanEntry({ ...food, values: ["Pancakes"] }), /entry/);
  assert.throws(() => cleanEntry({ ...food, values: { breakfast: 42 } }), /breakfast/);
  assert.throws(() => cleanEntry({ ...food, values: { breakfast: "a".repeat(1001) } }), /breakfast/);
  assert.throws(() => cleanEntry({ ...food, values: { breakfast: "   " } }), /empty/);
});

test("date must be a YYYY-MM-DD day key", () => {
  assert.equal(cleanDate("2026-11-27"), "2026-11-27");
  assert.throws(() => cleanDate("2026-11-27T00:00:00Z"), /date/);
  assert.throws(() => cleanDate(null), /date/);
});

test("id must be short and plain", () => {
  assert.equal(cleanId("mwxr09cnokdbz7"), "mwxr09cnokdbz7");
  assert.throws(() => cleanId(""), /id/);
  assert.throws(() => cleanId("x".repeat(65)), /id/);
  assert.throws(() => cleanId(7), /id/);
});

test("note is trimmed and capped", () => {
  assert.deepEqual(cleanNote({ id: "n1", title: " Flowers ", text: " Buy flowers ", created: "2026-11-27T09:00:00.000Z" }), {
    id: "n1", title: "Flowers", text: "Buy flowers", created: "2026-11-27T09:00:00.000Z",
  });
  assert.throws(() => cleanNote({ id: "n1", text: "a".repeat(5001) }), /note text/);
  assert.throws(() => cleanNote({ id: "n1", title: "a".repeat(121), text: "x" }), /note title/);
  assert.throws(() => cleanNote({ id: "n1", title: 7, text: "x" }), /note/);
});

test("note needs a title, text, or both", () => {
  assert.equal(cleanNote({ id: "n1", title: "Flowers", text: "" }).title, "Flowers");
  assert.equal(cleanNote({ id: "n1", text: "Old note without a title" }).title, ""); // notes from before titles
  assert.throws(() => cleanNote({ id: "n1", title: " ", text: "  " }), /empty/);
});

test("color must be a known swatch on a known label", () => {
  assert.deepEqual(cleanColor("stroll", "#7A4E63"), { labelId: "stroll", color: "#7A4E63" });
  assert.throws(() => cleanColor("stroll", "red"), /color/);
  assert.throws(() => cleanColor("party", "#7A4E63"), /label/);
});

test("import keeps valid items and skips the rest", () => {
  const result = cleanImport({
    entries: [food, { junk: true }],
    notes: [{ id: "n1", text: "Hi", created: "not a date" }, { id: "bad id", text: "x" }],
    colors: { stroll: "#7A4E63", food: "red" },
  });
  assert.equal(result.entries.length, 1);
  assert.equal(result.notes.length, 1);
  assert.ok(!Number.isNaN(Date.parse(result.notes[0].created))); // a bad timestamp becomes "now"
  assert.deepEqual(result.colors, { stroll: "#7A4E63" });
  assert.throws(() => cleanImport({ entries: "x", notes: [], colors: {} }), /import/);
  assert.throws(() => cleanImport({ entries: Array(5001).fill(food), notes: [], colors: {} }), /too many/);
});
