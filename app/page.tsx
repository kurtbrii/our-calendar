"use client";

/**
 * The only route. It renders the calendar in the browser only.
 * The calendar reads localStorage and today's date on its first render, which the server cannot know.
 *
 * Called from: GET / → Page
 */
import dynamic from "next/dynamic";

const CalendarApp = dynamic(() => import("@/components/CalendarApp"), { ssr: false });

export default function Page() {
  return <CalendarApp />;
}
