"use client";

/**
 * Client-only wrapper around CalendarApp. `ssr: false` is only allowed in a Client Component, and the calendar
 * reads localStorage (view settings) and today's date on its first render, which the server cannot know.
 *
 * Called from: app/page.tsx → Calendar → CalendarApp
 */
import dynamic from "next/dynamic";

export default dynamic(() => import("./CalendarApp"), { ssr: false });
