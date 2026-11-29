/**
 * The right-hand Notes panel: write a reminder with a title, text or both, tap one to edit it, delete it later.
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
  /** Newest first. ex: [{ id: "n1", title: "Flowers", text: "Buy flowers", created: "2026-11-27T09:00:00.000Z" }] */
  notes: Note[];
  /** Adds a new note or replaces the one with the same id. */
  onSave: (note: Note) => void;
  onDelete: (id: string) => void;
};

export default function NotesPanel({ open, notes, onSave, onDelete }: Props) {
  const [fresh, setFresh] = useState<string | null>(null); // only the note just saved slides in, not notes that load with the page
  const [editing, setEditing] = useState<string | null>(null);
  const add = (title: string, text: string) => {
    const note = { id: newId(), title, text, created: new Date().toISOString() };
    onSave(note);
    setFresh(note.id);
  };

  return (
    <aside className="notes" inert={!open} aria-label="Notes">
      <div className="notes-inner">
        <h2>Notes</h2>
        <NoteForm onSave={add} />
        {notes.length === 0 ? (
          <p className="empty">No notes yet.</p>
        ) : (
          <ul className="note-list">
            {notes.map((n) => (
              <li key={n.id} className={n.id === fresh ? "note-in" : undefined}>
                {editing === n.id ? (
                  <NoteForm note={n} onCancel={() => setEditing(null)}
                    onSave={(title, text) => { onSave({ ...n, title, text }); setEditing(null); }} />
                ) : (
                  <div className="note-card">
                    <button className="note-open" aria-label={`Edit note ${n.title}`.trim()} onClick={() => setEditing(n.id)}>
                      {n.title && <span className="note-title">{n.title}</span>}
                      {n.text && <span className="note-text">{n.text}</span>}
                    </button>
                    <div className="note-meta">
                      <time dateTime={n.created}>
                        {new Date(n.created).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </time>
                      <button className="icon-btn" aria-label={`Delete note ${n.title}`.trim()} onClick={() => onDelete(n.id)}>
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

/**
 * Title and text inputs, used for a new note (empty, clears after saving) and for editing one in place.
 *
 * @param note The note being edited; without it the form writes a new one. ex: { id: "n1", title: "Flowers", text: "Buy flowers", … }
 * @param onSave Gets the trimmed title and text. ex: onSave("Flowers", "Buy roses")
 * @param onCancel Shown as a Cancel button and on Esc, only when editing.
 */
function NoteForm({ note, onSave, onCancel }: { note?: Note; onSave: (title: string, text: string) => void; onCancel?: () => void }) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [text, setText] = useState(note?.text ?? "");
  const empty = !title.trim() && !text.trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (empty) return; // Cmd+Enter submits even while the button is disabled
    onSave(title.trim(), text.trim());
    setTitle("");
    setText("");
  };

  return (
    <form className={note ? "note-compose note-card" : "note-compose"} onSubmit={submit}
      onKeyDown={(e) => e.key === "Escape" && onCancel?.()}>
      <input className="note-title-input" placeholder="Title" aria-label="Note title" maxLength={120} autoFocus={!!note}
        value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea rows={4} placeholder="A reminder, an idea, anything…" aria-label="Note text" maxLength={5000}
        value={text} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && e.currentTarget.form?.requestSubmit()} />
      <div className="note-actions">
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
        <button className="btn primary" disabled={empty}>{note ? "Save" : "Save note"}</button>
      </div>
    </form>
  );
}
