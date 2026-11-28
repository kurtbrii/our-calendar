/**
 * Our Calendar: header, labels sidebar, the active view (Month or Year) and the Notes panel.
 * All state lives here, so both views read the same entries and switching views loses nothing.
 *
 * Called from: app/page.tsx → Calendar (client-only) → CalendarApp
 */
import { useEffect, useState } from "react";
import * as actions from "@/app/actions";
import { dayKey } from "@/lib/dates";
import { LABELS, type CalendarData, type Entry, type Note } from "@/lib/labels";
import { clearLegacy, readLegacy, useStored } from "@/lib/storage";
import DayDialog from "./DayDialog";
import { Icon } from "./Icon";
import LabelList from "./LabelList";
import MonthView from "./MonthView";
import NotesPanel from "./NotesPanel";
import YearView from "./YearView";

type View = "month" | "year";

/** Replaces the entry with the same id, or adds it. ex: upsert([a1], a1Edited) → [a1Edited] */
const upsert = (all: Entry[], entry: Entry) =>
  all.some((e) => e.id === entry.id) ? all.map((e) => (e.id === entry.id ? entry : e)) : [...all, entry];

/**
 * @param initial What the database holds when the page loads. ex: { entries: [entry], notes: [note], colors: { food: "#B0643F" } }
 */
export default function CalendarApp({ initial }: { initial: CalendarData }) {
  // View settings are per device, so they stay in localStorage; the calendar's data lives in the database.
  const [view, setView] = useStored<View>("our-calendar.view", "month");
  const [notesOpen, setNotesOpen] = useStored("our-calendar.notesOpen", false);
  const [shown, setShown] = useStored<Record<string, boolean>>("our-calendar.visible", {});
  const [entries, setEntries] = useState(initial.entries);
  const [notes, setNotes] = useState(initial.notes);
  const [colors, setColors] = useState(initial.colors);
  const [cursor, setCursor] = useState(() => new Date());
  const [open, setOpen] = useState<{ date: Date; anchor?: DOMRect } | null>(null);
  const [error, setError] = useState("");

  // One time per browser: move what the localStorage version saved here into the database.
  useEffect(() => {
    const legacy = readLegacy();
    if (!legacy) return;
    actions.importLocal(legacy).then(
      (data) => {
        clearLegacy();
        setEntries(data.entries);
        setNotes(data.notes);
        setColors(data.colors);
      },
      () => setError("Entries saved in this browser could not be moved online yet. They are still here; reload to try again."),
    );
  }, []);

  const labels = LABELS.map((l) => ({ ...l, color: colors[l.id] ?? l.color, visible: shown[l.id] ?? true }));
  const rank = (e: Entry) => LABELS.findIndex((l) => l.id === e.labelId);
  const sorted = entries.toSorted((a, b) => rank(a) - rank(b)); // Food, then Stroll, then General, in every cell and list
  const visible = labels.filter((l) => l.visible).map((l) => l.id);
  const byDay = Map.groupBy(sorted.filter((e) => visible.includes(e.labelId)), (e) => e.date);

  const step = (n: number) =>
    setCursor((c) => view === "month" ? new Date(c.getFullYear(), c.getMonth() + n, 1) : new Date(c.getFullYear() + n, c.getMonth(), 1));
  const onOpen = (date: Date, anchor?: DOMRect) => {
    if (view === "year") setCursor(date); // so switching to Month lands on the month just edited
    setOpen({ date, anchor });
  };
  // Every change shows at once; if the server rejects it, only that change is undone and a message says so.
  const failed = () => setError("That change was not saved. Check your connection and try again.");
  const saveEntry = (entry: Entry) => {
    const old = entries.find((e) => e.id === entry.id);
    setEntries((all) => upsert(all, entry));
    actions.saveEntry(entry).catch(() => {
      setEntries((all) => (old ? upsert(all, old) : all.filter((e) => e.id !== entry.id)));
      failed();
    });
  };
  const deleteEntry = (id: string) => {
    const old = entries.find((e) => e.id === id)!;
    setEntries((all) => all.filter((e) => e.id !== id));
    actions.deleteEntry(id).catch(() => {
      setEntries((all) => [...all, old]);
      failed();
    });
  };
  const addNote = (note: Note) => {
    setNotes((all) => [note, ...all]);
    actions.addNote(note).catch(() => {
      setNotes((all) => all.filter((n) => n.id !== note.id));
      failed();
    });
  };
  const deleteNote = (id: string) => {
    const old = notes.find((n) => n.id === id)!;
    setNotes((all) => all.filter((n) => n.id !== id));
    actions.deleteNote(id).catch(() => {
      setNotes((all) => [...all, old].toSorted((a, b) => b.created.localeCompare(a.created)));
      failed();
    });
  };
  const saveColor = (labelId: string, color: string) => {
    const old = colors[labelId];
    setColors((c) => ({ ...c, [labelId]: color }));
    actions.saveLabelColor(labelId, color).catch(() => {
      setColors((c) => ({ ...c, [labelId]: old }));
      failed();
    });
  };
  const viewProps = { byDay, labels, onOpen };

  return (
    <div className={notesOpen ? "app notes-open" : "app"}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">{new Date().getDate()}</span>
          <span className="brand-name">Our Calendar</span>
        </div>
        <button className="btn" onClick={() => setCursor(new Date())}>Today</button>
        <div className="nav">
          <button className="icon-btn" aria-label={`Previous ${view}`} onClick={() => step(-1)}><Icon name="left" /></button>
          <button className="icon-btn" aria-label={`Next ${view}`} onClick={() => step(1)}><Icon name="right" /></button>
        </div>
        <h1 className="title" key={`${view}${cursor.getFullYear()}${cursor.getMonth()}`}>
          {view === "month" ? cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" }) : cursor.getFullYear()}
        </h1>
        <div className="segmented" role="group" aria-label="View" data-view={view}>
          <button aria-pressed={view === "month"} onClick={() => setView("month")}>Month</button>
          <button aria-pressed={view === "year"} onClick={() => setView("year")}>Year</button>
        </div>
        <button className="icon-btn" aria-label="Notes" aria-expanded={notesOpen} onClick={() => setNotesOpen(!notesOpen)}>
          <Icon name="menu" />
        </button>
      </header>

      <aside className="sidebar">
        <button className="create" onClick={() => onOpen(new Date())}><Icon name="plus" size={22} />New entry</button>
        <LabelList labels={labels} onToggle={(id) => setShown((s) => ({ ...s, [id]: !(s[id] ?? true) }))} onColor={saveColor} />
        <p className="hint">Saved to your calendar online</p>
      </aside>

      <main className="main">
        <div className="surface" key={view}>
          {view === "month"
            ? <MonthView month={cursor} {...viewProps} />
            : <YearView year={cursor.getFullYear()} {...viewProps} />}
        </div>
      </main>

      <NotesPanel open={notesOpen} notes={notes} onAdd={addNote} onDelete={deleteNote} />

      {open && (
        <DayDialog date={open.date} anchor={open.anchor} labels={labels}
          entries={sorted.filter((e) => e.date === dayKey(open.date))}
          onSave={saveEntry}
          onDelete={deleteEntry}
          onClose={() => setOpen(null)} />
      )}

      {error && (
        <div className="toast" role="alert">
          {error}
          <button className="icon-btn" aria-label="Dismiss" onClick={() => setError("")}><Icon name="close" size={16} /></button>
        </div>
      )}
    </div>
  );
}
