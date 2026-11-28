# Our Calendar

A calendar for meals, strolls and plans, with two views of the same data:

- **Month:** a Google Calendar style month, weeks start on Sunday.
- **Year:** one sheet for the whole year. Days 1–31 run down a frozen left column and months run across a frozen top row. Weekends are tinted. Days a month does not have are black.

Click a day to add an entry. Pick a label (Food, Stroll or General) and fill its fields. Food is once a day, so a second Food on the same day edits the first one. What you type is kept however you close the popover (Save, ×, Esc, clicking outside); only Cancel throws it away. Tick labels in the sidebar to show or hide them. The menu button at the top right opens Notes.

## Run

Put the Neon connection string in `.env` as `DATABASE_URL` (git ignores it). On Vercel, set it in the project's Environment Variables.

```bash
npm install
npm run dev          # http://localhost:3000 (writes to the database in DATABASE_URL)
npm test             # date math and input validation (Node 23.6+ runs .ts directly)
npm run lint && npm run build
npm run db:generate  # after changing db/schema.ts: write a new migration into drizzle/
npm run db:migrate   # apply pending migrations to the database
```

Live: https://jubrii-calendar.vercel.app (no login yet: anyone with the link can edit).

## Where things live

- `lib/labels.ts`: the labels, their fields and the data shapes. A new label is one more object in `LABELS` plus a row in `production.labels`.
- `db/schema.ts`: the Postgres tables, all in the `production` schema. The database itself rejects bad or oversized rows.
- `db/queries.ts` / `app/actions.ts`: reading, and every write. Each write checks its input with `lib/validate.ts` first.
- `components/CalendarApp.tsx`: owns all state, so switching views keeps everything. Changes show at once and are undone if the server rejects them.
- `lib/storage.ts`: per-device view settings in localStorage, and the one-time move of old localStorage data into the database.
