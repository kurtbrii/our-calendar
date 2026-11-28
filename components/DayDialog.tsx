/**
 * The popover that opens when a day is clicked: lists that day's entries and adds or edits one.
 * Food is once a day, so picking Food on a day that has it edits the existing entry instead of adding a second.
 *
 * Called from: app/page.tsx → CalendarApp → DayDialog
 */
import { useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { dayKey } from "@/lib/dates";
import { summary, type Entry, type Label } from "@/lib/labels";
import { newId } from "@/lib/storage";
import { Icon } from "./Icon";
import { usePhone } from "./usePhone";

type Props = {
  /** ex: new Date(2026, 10, 26) */
  date: Date;
  /** The clicked cell. Without it (the "New entry" button) the dialog centers. */
  anchor?: DOMRect;
  /** Every entry on this day, hidden labels included. ex: [{ …, labelId: "stroll", values: { location: "Rizal Park" } }] */
  entries: Entry[];
  labels: Label[];
  onSave: (entry: Entry) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
};

export default function DayDialog({ date, anchor, entries, labels, onSave, onDelete, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const draftFor = (label: Label): Entry =>
    (label.once && entries.find((e) => e.labelId === label.id)) ||
    { id: newId(), date: dayKey(date), labelId: label.id, values: {} };
  const [draft, setDraft] = useState(() => draftFor(labels[0]));
  const label = labels.find((l) => l.id === draft.labelId)!;
  const phone = usePhone();
  const anchored = anchor && !phone; // phones get a bottom sheet instead (globals.css)
  const editing = entries.some((e) => e.id === draft.id);

  // Open as a modal (focus trap, Esc, backdrop for free), then place it beside the clicked cell inside the viewport.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>("input, textarea")?.focus();
    if (!anchor || !anchored) return;
    const { offsetWidth: width, offsetHeight: height } = dialog; // layout size; the opening animation's scale would shrink a bounding rect
    const right = anchor.right + 8;
    dialog.style.left = `${Math.max(8, right + width < innerWidth ? right : anchor.left - 8 - width)}px`;
    dialog.style.top = `${Math.max(8, Math.min(anchor.top, innerHeight - height - 8))}px`;
  }, [anchor, anchored]);

  const discard = useRef(false);
  const hasContent = Object.values(draft.values).some((v) => v.trim());
  // Every way out of a draft keeps it (Save, ×, Esc, click outside, switching label or entry); only Cancel discards.
  const keep = () => hasContent && onSave(draft);
  const switchTo = (next: Entry) => {
    keep();
    setDraft(next);
  };
  const close = () => ref.current?.close();
  const cancel = () => {
    discard.current = true;
    close();
  };
  const setValue = (key: string, value: string) => setDraft((d) => ({ ...d, values: { ...d.values, [key]: value } }));
  const save = (e: FormEvent) => {
    e.preventDefault();
    close();
  };
  const remove = (id: string) => {
    onDelete(id);
    if (id === draft.id) setDraft({ ...draft, id: newId(), values: {} });
  };

  return (
    <dialog ref={ref} className={anchored ? "day-dialog anchored" : "day-dialog"} aria-labelledby="day-title"
      onClose={() => { if (!discard.current) keep(); onClose(); }} onClick={(e) => e.target === e.currentTarget && close()}>
      <form className="sheet" onSubmit={save}>
        <header className="sheet-head">
          <h2 id="day-title">{date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </header>

        {entries.length > 0 && (
          <ul className="day-entries">
            {entries.map((entry) => {
              const l = labels.find((x) => x.id === entry.labelId);
              if (!l) return null;
              return (
                <li key={entry.id} className={entry.id === draft.id ? "active" : undefined} style={{ "--c": l.color } as CSSProperties}>
                  <button type="button" onClick={() => switchTo(entry)}><b>{l.name}</b>{summary(entry, l)}</button>
                  <button type="button" className="icon-btn" aria-label={`Delete ${l.name} entry`} onClick={() => remove(entry.id)}>
                    <Icon name="close" size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="tabs" role="radiogroup" aria-label="Label">
          {labels.map((l) => (
            <button type="button" key={l.id} role="radio" aria-checked={l.id === draft.labelId}
              style={{ "--c": l.color } as CSSProperties} onClick={() => l.id !== draft.labelId && switchTo(draftFor(l))}>
              {l.name}
            </button>
          ))}
        </div>

        {/* keyed by entry, so switching label or entry swaps the fields with a fade */}
        <div className="fields" key={draft.id}>
          {label.fields.map((f) => (
            <label key={f.key} className="field">
              <span>{f.name}</span>
              {f.type === "textarea"
                ? <textarea rows={3} value={draft.values[f.key] ?? ""} onChange={(e) => setValue(f.key, e.target.value)} />
                : <input type={f.type ?? "text"} value={draft.values[f.key] ?? ""} onChange={(e) => setValue(f.key, e.target.value)} />}
            </label>
          ))}
        </div>

        <footer className="sheet-foot">
          <span className="muted">{label.once && editing ? "Once a day" : ""}</span>
          <button type="button" className="btn" onClick={cancel}>Cancel</button>
          <button className="btn primary" disabled={!hasContent}>
            {editing ? "Save changes" : "Save"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
