/**
 * Option B: the whole year as one sheet. Days 1–31 down the frozen left column, months across the frozen top row.
 * Weekends get the walnut tint. Days a month does not have (Feb 29 outside leap years, Feb 30–31, Apr 31, …) are black.
 * Chips can be dragged to another day, across months too.
 *
 * Called from: app/page.tsx → Calendar → CalendarApp → YearView
 */
import { dayKey, daysInMonth, isWeekend } from "@/lib/dates";
import type { Entry, Label } from "@/lib/labels";
import type { CellProps, ChipProps } from "./CalendarApp";
import Chips from "./Chips";

const MONTHS = Array.from({ length: 12 }, (_, m) => new Date(2000, m, 1).toLocaleDateString("en-US", { month: "long" }));
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

type Props = {
  /** ex: 2027 */
  year: number;
  /** Visible entries by day key. ex: Map { "2027-01-16" => [entry] } */
  byDay: Map<string, Entry[]>;
  labels: Label[];
  /** Click/keyboard to open the day, and drop target for a dragged chip. */
  cellProps: CellProps;
  chipProps: ChipProps;
};

export default function YearView({ year, byDay, labels, cellProps, chipProps }: Props) {
  const today = dayKey(new Date());
  return (
    <div className="year-scroll">
      <table className="year" key={year}>
        <thead>
          <tr>
            <th className="corner" aria-label="Day" />
            {MONTHS.map((m) => <th key={m} scope="col">{m}</th>)}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day) => (
            <tr key={day}>
              <th scope="row">{day}</th>
              {MONTHS.map((_, month) => {
                if (day > daysInMonth(year, month)) return <td key={month} className="void" />;
                const date = new Date(year, month, day);
                const key = dayKey(date);
                return (
                  <td key={month} className={isWeekend(date) ? "weekend" : undefined}>
                    <div className={key === today ? "cell today" : "cell"} {...cellProps(date)}>
                      <span className="sr-only">{date.toDateString()}</span>
                      <Chips entries={byDay.get(key) ?? []} labels={labels} max={2} chipProps={chipProps} />
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
