/** Self-check for the date math both views depend on. Run with `npm test`. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { dayKey, daysInMonth, fromKey, isWeekend, monthGrid } from "./dates.ts";

test("fromKey reverses dayKey at local midnight", () => {
  const d = fromKey("2026-03-08");
  assert.equal(dayKey(d), "2026-03-08");
  assert.equal(d.getHours(), 0);
});

test("month grid starts on Sunday and pads to whole weeks", () => {
  const nov2026 = monthGrid(2026, 10); // Nov 1 2026 is a Sunday
  assert.equal(nov2026.length, 35);
  assert.equal(dayKey(nov2026[0]), "2026-11-01");

  const jan2027 = monthGrid(2027, 0); // Jan 1 2027 is a Friday
  assert.equal(jan2027.length, 42);
  assert.equal(dayKey(jan2027[0]), "2026-12-27");
  assert.equal(dayKey(jan2027[41]), "2027-02-06");
});

test("February has 29 days only in leap years", () => {
  assert.equal(daysInMonth(2027, 1), 28);
  assert.equal(daysInMonth(2028, 1), 29);
  assert.equal(daysInMonth(2100, 1), 28); // divisible by 100, not by 400
  assert.equal(daysInMonth(2027, 3), 30);
});

test("weekends are Saturday and Sunday", () => {
  assert.equal(isWeekend(new Date(2027, 0, 2)), true);
  assert.equal(isWeekend(new Date(2027, 0, 3)), true);
  assert.equal(isWeekend(new Date(2027, 0, 4)), false);
});
