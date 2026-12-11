# pdc2027

Results of the 2027 PDC World Darts Championship (11 Dec 2026 to 3 Jan 2027) as one file, `wc2027.json`, read by the 99darts World Championship page.

- One file, no build. `node validate.js` checks it; the workflow runs the same check on every push.
- The shape is written down in SHAPE.md; the page is built against that text.
- Scores and averages come from the sources in SOURCES.md; `sources` and `updatedAt` say where and when.
- `wc2027.md` and `wc2027.de.md` are the same results as Markdown tables for people, search engines and AI; `node render.js` writes them from the JSON, never edit them by hand.
