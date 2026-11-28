/**
 * Whether the screen is phone-sized, kept in sync as the window resizes or the phone rotates.
 * The query matches the phone breakpoint in app/globals.css; keep the two equal.
 *
 * Called from: CalendarApp (phone Month view: select a day, agenda, + button); DayDialog (bottom sheet)
 */
import { useSyncExternalStore } from "react";

export const PHONE = "(max-width: 699px)";

const subscribe = (onChange: () => void) => {
  const query = matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** @returns true below 700px wide. ex: true on a 390px iPhone */
export const usePhone = () => useSyncExternalStore(subscribe, () => matchMedia(PHONE).matches, () => false);
