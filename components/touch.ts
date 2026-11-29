/**
 * Phone gestures: swipe the month grid to turn the page, and long-press a plan to drag it to another day.
 * HTML drag and drop does not start from a finger on phones, so the drag is rebuilt from touch events.
 *
 * Called from: CalendarApp (phone Month view) → useSwipe (MonthView grid), useTouchDrag (Agenda cards)
 */
import { useEffect, useRef, type TouchEvent } from "react";

const SWIPE = 60; // px sideways before a swipe turns the month; less is a tap or a wobble
const HOLD = 450; // ms the finger rests before a drag starts, a little under the phone's own long-press menu
const SLOP = 10; // px a finger may wobble during the hold; more means the user is scrolling

/** The day key of the cell under a finger. ex: "2026-11-30", or null outside the grid */
const dayAt = (t: { clientX: number; clientY: number }) =>
  document.elementFromPoint(t.clientX, t.clientY)?.closest<HTMLElement>("[data-day]")?.dataset.day ?? null;

/**
 * The element follows the finger sideways, and a swipe past SWIPE px turns the page, like Google Calendar.
 *
 * @param onSwipe ex: onSwipe(1) after a swipe to the left (next month), onSwipe(-1) to the right
 * @returns Touch handlers to spread on the element. ex: <div {...swipe}>
 */
export function useSwipe(onSwipe: (step: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const end = (e: TouchEvent<HTMLElement>) => {
    const s = start.current;
    start.current = null;
    e.currentTarget.style.transform = "";
    if (!s || e.type === "touchcancel") return;
    const { clientX, clientY } = e.changedTouches[0];
    const dx = clientX - s.x;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(clientY - s.y)) onSwipe(dx < 0 ? 1 : -1);
  };
  return {
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      if (!start.current) return;
      const dx = e.touches[0].clientX - start.current.x;
      if (Math.abs(dx) > Math.abs(e.touches[0].clientY - start.current.y)) e.currentTarget.style.transform = `translateX(${dx}px)`;
    },
    onTouchEnd: end,
    onTouchCancel: end,
  };
}

type DragHandlers<T> = {
  /** The hold finished: the item is now being dragged. */
  start: (item: T) => void;
  /** The finger moved; day is the cell under it. ex: over("2026-11-30") */
  over: (day: string | null) => void;
  /** The finger lifted (day is null when it lifted outside the grid or the touch was cancelled). */
  drop: (item: T, day: string | null) => void;
};

/**
 * Long-press, then drag onto a day cell (any element with data-day). A quick move during the hold scrolls as usual.
 *
 * @param on What to do as the drag starts, moves and drops.
 * @returns A function giving the touch handlers for one item. ex: <button {...touchDrag(entry)}>
 */
export function useTouchDrag<T>(on: DragHandlers<T>) {
  const latest = useRef(on); // document listeners outlive a render, so they read the newest handlers through this
  useEffect(() => {
    latest.current = on;
  });
  const press = useRef<{ x: number; y: number; timer: number } | null>(null);
  const release = () => {
    clearTimeout(press.current?.timer);
    press.current = null;
  };

  const begin = (item: T) => {
    latest.current.start(item);
    navigator.vibrate?.(20);
    // Added only now, so scrolling works until the hold ends; preventDefault then keeps the page still under the finger.
    const move = (e: globalThis.TouchEvent) => {
      e.preventDefault();
      latest.current.over(dayAt(e.touches[0]));
    };
    const end = (e: globalThis.TouchEvent) => {
      e.preventDefault(); // no click (which would open the day) after a drop
      latest.current.drop(item, e.type === "touchend" ? dayAt(e.changedTouches[0]) : null);
      document.removeEventListener("touchmove", move);
      document.removeEventListener("touchend", end);
      document.removeEventListener("touchcancel", end);
    };
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", end);
    document.addEventListener("touchcancel", end);
  };

  return (item: T) => ({
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      const { clientX: x, clientY: y } = e.touches[0];
      press.current = { x, y, timer: window.setTimeout(() => begin(item), HOLD) };
    },
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      const p = press.current;
      if (p && Math.hypot(e.touches[0].clientX - p.x, e.touches[0].clientY - p.y) > SLOP) release();
    },
    onTouchEnd: release,
    onTouchCancel: release,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(), // Android's long-press menu
  });
}
