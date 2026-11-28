/**
 * Our Calendar: header, labels sidebar, the active view (Month or Year) and the Notes panel.
 * All state lives here, so both views read the same entries and switching views loses nothing.
 *
 * Called from: app/page.tsx (client-only render) → CalendarApp
 */
import { useState } from "react";
import { dayKey } from "@/lib/dates";
import { LABELS, type Entry, type Label } from "@/lib/labels";
import { useStored } from "@/lib/storage";
import DayDialog from "./DayDialog";
import { Icon } from "./Icon";
import LabelList from "./LabelList";
import MonthView from "./MonthView";
import NotesPanel, { type Note } from "./NotesPanel";
import YearView from "./YearView";

type View = "month" | "year";

export default function CalendarApp() {
  const [view, setView] = useStored<View>("our-calendar.view", "month");
  const [notesOpen, setNotesOpen] = useStored("our-calendar.notesOpen", false);
  const [entries, setEntries] = useStored<Entry[]>("our-calendar.entries", []);
  const [prefs, setPrefs] = useStored<Record<string, Partial<Label>>>("our-calendar.labels", {});
  const [notes, setNotes] = useStored<Note[]>("our-calendar.notes", []);
  const [cursor, setCursor] = useState(() => new Date());
  const [open, setOpen] = useState<{ date: Date; anchor?: DOMRect } | null>(null);

  const labels = LABELS.map((l) => ({ ...l, ...prefs[l.id] }));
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
  const saveEntry = (entry: Entry) =>
    setEntries((all) => all.some((e) => e.id === entry.id) ? all.map((e) => e.id === entry.id ? entry : e) : [...all, entry]);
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
        <LabelList labels={labels} onChange={(id, pref) => setPrefs((p) => ({ ...p, [id]: { ...p[id], ...pref } }))} />
        <p className="hint">Saved in this browser</p>
      </aside>

      <main className="main">
        <div className="surface" key={view}>
          {view === "month"
            ? <MonthView month={cursor} {...viewProps} />
            : <YearView year={cursor.getFullYear()} {...viewProps} />}
        </div>
      </main>

      <NotesPanel open={notesOpen} notes={notes} setNotes={setNotes} />

      {open && (
        <DayDialog date={open.date} anchor={open.anchor} labels={labels}
          entries={sorted.filter((e) => e.date === dayKey(open.date))}
          onSave={saveEntry}
          onDelete={(id) => setEntries((all) => all.filter((e) => e.id !== id))}
          onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
