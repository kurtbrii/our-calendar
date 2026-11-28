/**
 * drizzle-kit settings: where the schema is, where migrations go, which database to change.
 * drizzle-kit loads .env (the "dev" database) itself; db:migrate:prod sets DATABASE_URL from .env.prod first,
 * and dotenv never replaces a variable that is already set.
 *
 * Called from: npm run db:generate / db:migrate / db:migrate:prod → drizzle-kit
 */
import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Put it in .env (local) or the Vercel project settings.");
console.log(`drizzle-kit → Neon database "${new URL(url).pathname.slice(1)}"`); // so a production run is never a surprise

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
  schemaFilter: ["production"], // drizzle-kit never touches tables outside our schema
  strict: true, // print the SQL and ask before push changes anything
});
