/**
 * drizzle-kit settings: where the schema is, where migrations go, which database to change.
 * drizzle-kit loads .env itself; on Vercel, DATABASE_URL comes from the project's environment variables.
 *
 * Called from: npm run db:generate / db:migrate → drizzle-kit
 */
import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Put it in .env (local) or the Vercel project settings.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
  schemaFilter: ["production"], // drizzle-kit never touches tables outside our schema
  strict: true, // print the SQL and ask before push changes anything
});
