/**
 * Phone Month view, lower half: the month's plans as a list, one row per day, like Google Calendar's mobile
 * agenda. The selected day is always listed (so an empty day can be tapped to add) and scrolls into view.
 * Long-press a card, then drag it onto a day in the grid above to move it.
 *
 * Called from: app/page.tsx → Calendar → CalendarApp (phone, Month view) → Agenda
 */
import { useEffect, type CSSProperties, type HTMLAttributes } from "react";
import { dayKey, fromKey } from "@/lib/dates";
import type { Entry, Label } from "@/lib/labels";

type Props = {
  /** Any day in the shown month. ex: new Date(2026, 10, 1) */
  month: Date;
  /** The tapped day. ex: "2026-11-26" */
  selected: string;
  /** Visible entries by day key, in label order. ex: Map { "2026-11-26" => [entry] } */
  byDay: Map<string, Entry[]>;
  labels: Label[];
  /** Opens the day sheet to add or edit. */
  onOpen: (date: Date) => void;
  /** Long-press handlers that let a card be dragged onto a day in the grid above. */
  touchDrag: (entry: Entry) => HTMLAttributes<HTMLElement>;
  /** Id of the entry being dragged, shown faded. ex: "mwxr09cnokdbz7" */
  dragging?: string;
};

export default function Agenda({ month, selected, byDay, labels, onOpen, touchDrag, dragging }: Props) {
  const prefix = dayKey(month).slice(0, 7); // "2026-11"
  const days = [...new Set([...byDay.keys(), selected])].filter((k) => k.startsWith(prefix)).sort();
  const today = dayKey(new Date());

  useEffect(() => {
    document.getElementById(`agenda-${selected}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [selected]);

  if (!days.length) return <p className="agenda agenda-none">Nothing planned this month. Tap + to add.</p>;
  return (
    <div className="agenda">
      {days.map((key) => {
        const date = fromKey(key);
        const entries = byDay.get(key) ?? [];
        return (
          <section key={key} id={`agenda-${key}`} className={key === selected ? "agenda-day selected" : "agenda-day"}>
            <div className={key === today ? "agenda-date today" : "agenda-date"}>
              <span className="agenda-num">{date.getDate()}</span>
              <span className="agenda-dow">{date.toLocaleDateString("en-US", { weekday: "short" })}</span>
            </div>
            <div className="agenda-items">
              {entries.map((entry) => {
                const label = labels.find((l) => l.id === entry.labelId)!; // byDay holds only visible, known labels
                const filled = label.fields.filter((f) => entry.values[f.key]);
                // Food reads best with its meal names; other labels lead with their first field (title, place)
                const lead = label.once ? undefined : filled[0];
                const rest = label.once ? filled : filled.slice(1);
                return (
                  <button key={entry.id} className="agenda-card" style={{ "--c": label.color } as CSSProperties} onClick={() => onOpen(date)}
                    data-dragging={dragging === entry.id || undefined} {...touchDrag(entry)}>
                    <small>{label.name}</small>
                    {lead && <strong>{entry.values[lead.key]}</strong>}
                    {rest.map((f) => (
                      <span key={f.key}>{label.once && <em>{f.name}</em>}{entry.values[f.key]}</span>
                    ))}
                  </button>
                );
              })}
              {!entries.length && <button className="agenda-empty" onClick={() => onOpen(date)}>Nothing planned · Tap to add</button>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
