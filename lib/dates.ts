/**
 * Date helpers for the Month grid and the Year sheet.
 * Every day is a local calendar day, keyed as "YYYY-MM-DD" so stored entries survive reloads and time zones.
 *
 * Called from: CalendarApp → MonthView / YearView / DayDialog
 */

/**
 * Key for one local calendar day.
 *
 * @param d The day. ex: new Date(2026, 10, 26)
 * @returns The storage key. ex: "2026-11-26"
 */
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * The local calendar day a key names (the reverse of dayKey).
 *
 * @param key ex: "2026-11-26"
 * @returns Local midnight of that day. ex: new Date(2026, 10, 26)
 */
export const fromKey = (key: string) => new Date(`${key}T00:00`);

/**
 * Number of days in a month. Leap years come for free from the Date overflow.
 *
 * @param year ex: 2028
 * @param month 0-based. ex: 1 (February)
 * @returns ex: 29
 */
export const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

/**
 * Every day shown in a Sunday-first month grid, padded with the neighbor months' days to whole weeks.
 *
 * @param year ex: 2027
 * @param month 0-based. ex: 0 (January)
 * @returns 28, 35 or 42 days. ex: [Dec 27 2026, Dec 28 2026, …, Feb 6 2027]
 */
export function monthGrid(year: number, month: number): Date[] {
  const lead = new Date(year, month, 1).getDay(); // Sunday = 0, so this many days come from the previous month
  const weeks = Math.ceil((lead + daysInMonth(year, month)) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => new Date(year, month, 1 - lead + i));
}

/**
 * @param d ex: new Date(2027, 0, 2)
 * @returns true on Saturday and Sunday. ex: true
 */
export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
