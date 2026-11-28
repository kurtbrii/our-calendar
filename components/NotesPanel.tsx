/**
 * The right-hand Notes panel: write a reminder with a title, text or both, save it, delete it later.
 * The panel stays mounted so it can slide; `inert` keeps it out of Tab order while closed.
 * A saved note slides in on top while the older notes move down.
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
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [fresh, setFresh] = useState<string | null>(null); // only the note just saved slides in, not notes that load with the page
  const empty = !title.trim() && !text.trim();
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (empty) return; // Cmd+Enter submits even while the button is disabled
    const note = { id: newId(), title: title.trim(), text: text.trim(), created: new Date().toISOString() };
    onAdd(note);
    setFresh(note.id);
    setTitle("");
    setText("");
  };

  return (
    <aside className="notes" inert={!open} aria-label="Notes">
      <div className="notes-inner">
        <h2>Notes</h2>
        <form className="note-compose" onSubmit={add}>
          <input className="note-title-input" placeholder="Title" aria-label="Note title" maxLength={120}
            value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea rows={4} placeholder="A reminder, an idea, anything…" aria-label="Note text" maxLength={5000}
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && e.currentTarget.form?.requestSubmit()} />
          <button className="btn primary" disabled={empty}>Save note</button>
        </form>
        {notes.length === 0 ? (
          <p className="empty">No notes yet.</p>
        ) : (
          <ul className="note-list">
            {notes.map((n) => (
              <li key={n.id} className={n.id === fresh ? "note-in" : undefined}>
                <div className="note-card">
                  {n.title && <h3>{n.title}</h3>}
                  {n.text && <p>{n.text}</p>}
                  <div className="note-meta">
                    <time dateTime={n.created}>
                      {new Date(n.created).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </time>
                    <button className="icon-btn" aria-label={`Delete note ${n.title || ""}`.trim()} onClick={() => onDelete(n.id)}>
                      <Icon name="close" size={16} />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
