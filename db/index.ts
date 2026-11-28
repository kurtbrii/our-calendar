/**
 * The app's only database client (Neon over HTTP, which suits short-lived Vercel functions).
 * `server-only` makes the build fail if a Client Component imports this, so the connection string never
 * reaches the browser bundle.
 *
 * Called from: server functions and server components (Task 2 onward) → db
 */
import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Put it in .env (local) or the Vercel project settings.");

export const db = drizzle({ client: neon(url), schema });
