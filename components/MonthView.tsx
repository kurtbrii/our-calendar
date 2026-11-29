/**
 * Option A: a Google Calendar style month, weeks starting on Sunday. Chips can be dragged to another day.
 *
 * Called from: app/page.tsx → Calendar → CalendarApp → MonthView
 */
import { dayKey, monthGrid } from "@/lib/dates";
import type { Entry, Label } from "@/lib/labels";
import type { HTMLAttributes } from "react";
import type { CellProps, ChipProps } from "./CalendarApp";
import Chips from "./Chips";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Props = {
  /** Any day in the month to show. ex: new Date(2026, 10, 1) */
  month: Date;
  /** Visible entries by day key. ex: Map { "2026-11-26" => [entry] } */
  byDay: Map<string, Entry[]>;
  labels: Label[];
  /** Click/keyboard to open the day, and drop target for a dragged chip. */
  cellProps: CellProps;
  chipProps: ChipProps;
  /** Phone only: touch handlers that turn the month on a sideways swipe. */
  swipe?: HTMLAttributes<HTMLDivElement>;
};

export default function MonthView({ month, byDay, labels, cellProps, chipProps, swipe }: Props) {
  const today = dayKey(new Date());
  const days = monthGrid(month.getFullYear(), month.getMonth());
  return (
    <div className="month">
      <div className="weekdays">
        {WEEKDAYS.map((d) => <div key={d}>{d}</div>)}
      </div>
      {/* the key remounts the grid on every month change, which replays the fade-in */}
      <div className="weeks" key={dayKey(days[0])} {...swipe}>
        {days.map((date) => {
          const key = dayKey(date);
          return (
            <div key={key} className={date.getMonth() === month.getMonth() ? "day" : "day outside"} {...cellProps(date)}>
              <span className={key === today ? "day-num today" : "day-num"}>
                {date.getDate() === 1 ? date.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : date.getDate()}
              </span>
              <Chips entries={byDay.get(key) ?? []} labels={labels} max={3} chipProps={chipProps} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
