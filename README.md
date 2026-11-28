# Our Calendar

A calendar for meals, strolls and plans, with two views of the same data:

- **Month:** a Google Calendar style month, weeks start on Sunday.
- **Year:** one sheet for the whole year. Days 1–31 run down a frozen left column and months run across a frozen top row. Weekends are tinted. Days a month does not have are black.

Click a day to add an entry. Pick a label (Food, Stroll or General) and fill its fields. Food is once a day, so a second Food on the same day edits the first one. What you type is kept however you close the popover (Save, ×, Esc, clicking outside); only Cancel throws it away. Tick labels in the sidebar to show or hide them. The menu button at the top right opens Notes.

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # date math self-check (Node 23.6+ runs .ts directly)
npm run lint && npm run build
```

## Where things live

- `lib/labels.ts`: the labels and their fields. A new label is one more object in `LABELS`.
- `lib/storage.ts`: storage. It is localStorage for now, so data stays in one browser. Replace `useStored` when the database lands; the components do not change.
- `components/CalendarApp.tsx`: owns all state, so switching views keeps everything.
