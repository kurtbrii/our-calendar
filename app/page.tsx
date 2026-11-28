/**
 * The only route. Loads the calendar's data from the database on every request, then hands it to the browser.
 * The calendar itself still renders in the browser only, so "today" comes from the visitor's clock.
 *
 * Called from: GET / → Page
 */
import { connection } from "next/server";
import { Suspense } from "react";
import Calendar from "@/components/Calendar";
import { loadCalendar } from "@/db/queries";

/** Reads the database at request time, never at build time, so the page always shows current data. */
async function CalendarWithData() {
  await connection();
  return <Calendar initial={await loadCalendar()} />;
}

export default function Page() {
  return (
    <Suspense>
      <CalendarWithData />
    </Suspense>
  );
}
