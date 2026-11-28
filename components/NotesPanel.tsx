/**
 * The right-hand Notes panel: write a reminder, save it, delete it later.
 * The panel stays mounted so it can slide; `inert` keeps it out of Tab order while closed.
 *
 * Called from: app/page.tsx → Calendar → CalendarApp → NotesPanel
 */
import { useState, type FormEvent } from "react";
import type { Note } from "@/lib/labels";
import { newId } from "@/lib/storage";
import { Icon } from "./Icon";

type Props = {
  open: boolean;
  /** Newest first. ex: [{ id: "n1", text: "Buy flowers", created: "2026-11-27T09:00:00.000Z" }] */
  notes: Note[];
  onAdd: (note: Note) => void;
  onDelete: (id: string) => void;
};

export default function NotesPanel({ open, notes, onAdd, onDelete }: Props) {
  const [text, setText] = useState("");
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return; // Cmd+Enter submits even while the button is disabled
    onAdd({ id: newId(), text: text.trim(), created: new Date().toISOString() });
    setText("");
  };

  return (
    <aside className="notes" inert={!open} aria-label="Notes">
      <div className="notes-inner">
        <h2>Notes</h2>
        <form className="note-compose" onSubmit={add}>
          <textarea rows={4} placeholder="A reminder, an idea, anything…" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && e.currentTarget.form?.requestSubmit()} />
          <button className="btn primary" disabled={!text.trim()}>Save note</button>
        </form>
        {notes.length === 0 ? (
          <p className="empty">No notes yet.</p>
        ) : (
          <ul className="note-list">
            {notes.map((n) => (
              <li key={n.id}>
                <p>{n.text}</p>
                <div className="note-meta">
                  <time dateTime={n.created}>
                    {new Date(n.created).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </time>
                  <button className="icon-btn" aria-label="Delete note" onClick={() => onDelete(n.id)}>
                    <Icon name="close" size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
