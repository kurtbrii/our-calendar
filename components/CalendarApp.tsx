/**
 * Our Calendar: header, labels sidebar, the active view (Month or Year) and the Notes panel.
 * All state lives here, so both views read the same entries and switching views loses nothing.
 *
 * Called from: app/page.tsx → Calendar (client-only) → CalendarApp
 */
import { useEffect, useState, type CSSProperties, type HTMLAttributes } from "react";
import * as actions from "@/app/actions";
import { dayKey, fromKey } from "@/lib/dates";
import { LABELS, type CalendarData, type Entry, type Note } from "@/lib/labels";
import { clearLegacy, readLegacy, useStored } from "@/lib/storage";
import Agenda from "./Agenda";
import DayDialog from "./DayDialog";
import { Icon } from "./Icon";
import LabelList from "./LabelList";
import MonthView from "./MonthView";
import NotesPanel from "./NotesPanel";
import { useSwipe, useTouchDrag } from "./touch";
import { usePhone } from "./usePhone";
import YearView from "./YearView";

type View = "month" | "year";

/** Props for one day cell: open on click or Enter/Space, and accept a dropped chip. ex: <div {...cellProps(date)}> */
export type CellProps = (date: Date) => HTMLAttributes<HTMLDivElement> & { "data-day": string; "data-over"?: boolean; "data-selected"?: boolean };
/** Props that make one chip draggable. ex: <span {...chipProps(entry)}> */
export type ChipProps = (entry: Entry) => HTMLAttributes<HTMLSpanElement> & { "data-dragging"?: boolean };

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
  const [menuOpen, setMenuOpen] = useState(false); // labels drawer on tablet and phone; desktop always shows the sidebar
  const [selected, setSelected] = useState(() => dayKey(new Date())); // phone Month view: the day the agenda shows
  const agenda = usePhone() && view === "month"; // phone Month view: dot grid + agenda list, like Google Calendar mobile
  const [dragged, setDragged] = useState<Entry | null>(null);
  const [over, setOver] = useState<string | null>(null); // day key under the dragged chip, for the drop highlight
  const [dir, setDir] = useState(1); // 1 after going forward, -1 back: the phone grid slides in from that side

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

  const step = (n: number) => {
    setDir(n);
    setCursor((c) => view === "month" ? new Date(c.getFullYear(), c.getMonth() + n, 1) : new Date(c.getFullYear() + n, c.getMonth(), 1));
  };
  const swipe = useSwipe(step);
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
  const saveNote = (note: Note) => {
    const old = notes.find((n) => n.id === note.id);
    const put = (all: Note[], n: Note) => (old ? all.map((x) => (x.id === n.id ? n : x)) : [n, ...all]); // a new note goes on top
    setNotes((all) => put(all, note));
    actions.saveNote(note).catch(() => {
      setNotes((all) => (old ? put(all, old) : all.filter((n) => n.id !== note.id)));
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
  /** A day that has a Food refuses a second one. ex: fits(foodEntry, "2026-11-30") → false when Nov 30 has Food */
  const fits = (entry: Entry, key: string) =>
    !(LABELS.find((l) => l.id === entry.labelId)?.once && entries.some((e) => e.labelId === entry.labelId && e.date === key && e.id !== entry.id));

  // Drag a chip onto another day to move it, like Google Calendar.
  const canDrop = (key: string) => !!dragged && key !== dragged.date && fits(dragged, key);
  const endDrag = () => {
    setDragged(null);
    setOver(null);
  };
  const cellProps: CellProps = (date) => {
    const key = dayKey(date);
    // Phone Month view: a tap selects the day and the agenda below shows it; elsewhere it opens the day.
    const activate = (cell: HTMLElement) => {
      if (!agenda) return onOpen(date, cell.getBoundingClientRect());
      setSelected(key);
      if (date.getMonth() !== cursor.getMonth()) setCursor(date); // a grey neighbor-month day turns the page
    };
    return {
      role: "button",
      tabIndex: 0,
      onClick: (e) => activate(e.currentTarget),
      onKeyDown: (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault(); // Space would scroll the page
        activate(e.currentTarget);
      },
      onDragOver: (e) => {
        if (!canDrop(key)) return; // not calling preventDefault shows the "not allowed" cursor
        e.preventDefault();
        if (over !== key) setOver(key);
      },
      onDrop: (e) => {
        e.preventDefault();
        if (dragged && canDrop(key)) saveEntry({ ...dragged, date: key });
        endDrag();
      },
      "data-day": key, // lets a finger drag find the cell under it
      "data-over": over === key || undefined,
      "data-selected": (agenda && key === selected) || undefined,
    };
  };
  const chipProps: ChipProps = (entry) => ({
    draggable: true,
    onDragStart: (e) => {
      e.stopPropagation();
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", entry.id); // Firefox starts a drag only when data is set
      setDragged(entry);
    },
    onDragEnd: endDrag,
    "data-dragging": dragged?.id === entry.id || undefined,
  });
  // Phone: HTML drag does not start from a finger, so the agenda's cards drag by long-press instead.
  const touchDrag = useTouchDrag<Entry>({
    start: setDragged,
    over: (key) => setOver(key && canDrop(key) ? key : null),
    drop: (entry, key) => {
      if (key && key !== entry.date && fits(entry, key)) saveEntry({ ...entry, date: key });
      endDrag();
    },
  });
  const viewProps = { byDay, labels, cellProps, chipProps };

  return (
    <div className={["app", notesOpen && "notes-open", menuOpen && "sidebar-open"].filter(Boolean).join(" ")}>
      <header className="topbar">
        {/* Tablet and phone only: the labels sidebar becomes a drawer */}
        <button className="icon-btn menu-btn" aria-label="Labels" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <Icon name="sidebar" />
        </button>
        <div className="brand">
          <span className="brand-mark">{new Date().getDate()}</span>
          <span className="brand-name">Our Calendar</span>
        </div>
        <button className="btn" onClick={() => { setCursor(new Date()); setSelected(dayKey(new Date())); }}>Today</button>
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
        <button className="icon-btn notes-toggle" aria-label="Notes" aria-expanded={notesOpen} onClick={() => setNotesOpen(!notesOpen)}>
          <Icon name="menu" />
        </button>
        <span className="topbar-break" aria-hidden /> {/* phone: starts the top bar's second row */}
      </header>

      <aside className="sidebar">
        <button className="create" onClick={() => { setMenuOpen(false); onOpen(new Date()); }}>
          <Icon name="plus" size={22} />New entry
        </button>
        <LabelList labels={labels} onToggle={(id) => setShown((s) => ({ ...s, [id]: !(s[id] ?? true) }))} onColor={saveColor} />
        <p className="hint">Saved to your calendar online</p>
      </aside>

      <main className="main">
        <div className={agenda ? "surface has-agenda" : "surface"} key={view} style={{ "--dir": dir } as CSSProperties}>
          {view === "month"
            ? <MonthView month={cursor} {...viewProps} swipe={agenda ? swipe : undefined} />
            : <YearView year={cursor.getFullYear()} {...viewProps} />}
          {agenda && <Agenda month={cursor} selected={selected} byDay={byDay} labels={labels} onOpen={onOpen}
            touchDrag={touchDrag} dragging={dragged?.id} />}
        </div>
        {agenda && (
          <button className="fab" aria-label="New entry on the selected day" onClick={() => onOpen(fromKey(selected))}>
            <Icon name="plus" size={26} />
          </button>
        )}
      </main>

      <NotesPanel open={notesOpen} notes={notes} onSave={saveNote} onDelete={deleteNote} />
      {/* Tablet and phone: dims the calendar behind an open drawer; a tap closes it */}
      <div className="scrim" aria-hidden onClick={() => { setMenuOpen(false); setNotesOpen(false); }} />

      {open && (
        <DayDialog date={open.date} anchor={open.anchor} labels={labels}
          entries={sorted.filter((e) => e.date === dayKey(open.date))}
          onSave={saveEntry}
          fits={fits}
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
