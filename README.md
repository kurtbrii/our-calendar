# Our Calendar

A calendar for meals, strolls and plans, with two views of the same data:

- **Month:** a Google Calendar style month, weeks start on Sunday.
- **Year:** one sheet for the whole year. Days 1–31 run down a frozen left column and months run across a frozen top row. Weekends are tinted. Days a month does not have are black.

Drag an entry to another day to move it, in either view, or change its Date in the popover (a day that has a Food refuses a second one). On a phone, long-press a plan in the list, then drag it onto a day in the grid; swipe the grid sideways to change month. Click a day to add an entry. Pick a label (Food, Stroll or General) and fill its fields. Food is once a day, so a second Food on the same day edits the first one. What you type is kept however you close the popover (Save, ×, Esc, clicking outside); only Cancel throws it away. Tick labels in the sidebar to show or hide them. The menu button at the top right opens Notes; tap a note to edit it.

## Run

Two Neon databases, so local work never changes the live calendar (git ignores both files):

- `.env`: `DATABASE_URL` for the **dev** database. `npm run dev`, `next build` and `npm run db:migrate` use it.
- `.env.prod`: `DATABASE_URL` for **production** (`neondb`). Only `npm run db:migrate:prod` reads it. Vercel has its own copy in the project's Environment Variables.

```bash
npm install
npm run dev              # http://localhost:3000, against the dev database
npm test                 # date math and input validation (Node 23.6+ runs .ts directly)
npm run lint && npm run build
npm run db:generate      # after changing db/schema.ts: write a new migration into drizzle/
npm run db:migrate       # apply pending migrations to dev
npm run db:migrate:prod  # apply them to production (prints the database name first)
```

Both databases call their schema `production`, because the migrations name it.

Live: https://jubrii-calendar.vercel.app (no login yet: anyone with the link can edit).

## Where things live

- `lib/labels.ts`: the labels, their fields and the data shapes. A new label is one more object in `LABELS` plus a row in `production.labels`.
- `db/schema.ts`: the Postgres tables, all in the `production` schema. The database itself rejects bad or oversized rows.
- `db/queries.ts` / `app/actions.ts`: reading, and every write. Each write checks its input with `lib/validate.ts` first.
- `components/CalendarApp.tsx`: owns all state, so switching views keeps everything. Changes show at once and are undone if the server rejects them.
- `lib/storage.ts`: per-device view settings in localStorage, and the one-time move of old localStorage data into the database.
