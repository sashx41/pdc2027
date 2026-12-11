# pdc2027

Results of the 2027 PDC World Darts Championship (11 Dec 2026 to 3 Jan 2027) as one file, `wc2027.json`, read by the 99darts World Championship page.

- One file, no build. `node validate.js` checks it; the workflow runs the same check on every push.
- A match: `{ id, date, status (scheduled | live | done), players: [{ name, seed?, sets?, average? }, { ... }], winner? }` inside its round. A done match carries both set counts and the winner.
- Scores and averages come from pdc.tv; `source` and `updatedAt` say where and when.
