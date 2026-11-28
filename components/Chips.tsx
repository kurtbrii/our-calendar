/**
 * The colored entry lines inside a calendar cell, shared by both views.
 *
 * Called from: CalendarApp → MonthView / YearView → Chips
 */
import type { CSSProperties } from "react";
import { details, summary, type Entry, type Label } from "@/lib/labels";
import type { ChipProps } from "./CalendarApp";

type Props = {
  /** One day's visible entries, already in label order. ex: [{ …, labelId: "food", values: { lunch: "Adobo" } }] */
  entries: Entry[];
  /** All labels with their current colors. ex: LABELS */
  labels: Label[];
  /** How many chips fit before "+N more". ex: 3 */
  max: number;
  /** Makes each chip draggable to another day. */
  chipProps: ChipProps;
};

export default function Chips({ entries, labels, max, chipProps }: Props) {
  return (
    <>
      {entries.slice(0, max).map((entry) => {
        const label = labels.find((l) => l.id === entry.labelId)!; // callers pass only entries of known, visible labels
        return (
          <span key={entry.id} className="chip" style={{ "--c": label.color } as CSSProperties} title={details(entry, label)}
            {...chipProps(entry)}>
            {summary(entry, label) || label.name}
          </span>
        );
      })}
      {entries.length > max && <span className="more">+{entries.length - max} more</span>}
    </>
  );
}
