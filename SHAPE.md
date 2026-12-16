# wc2027.json: the shape

The 99darts World Championship pages are built against this text, not against the file of the day. Version 1. Fields never change meaning; new fields are only added.

## Top level

| field | type | meaning |
|---|---|---|
| `version` | 1 | shape version |
| `tournament`, `venue` | string | names, English |
| `firstDay`, `final` | `YYYY-MM-DD` | tournament dates |
| `updatedAt` | ISO UTC, `2026-12-11T09:40:00Z` | when the file was last changed. The page shows it as its "as of" time. Never the word "live" |
| `checkedAt` | ISO UTC, optional | when the update routine last read the sources, also when nothing changed (owner 412 a, 12 Dec 2026). Never before `updatedAt`. The page shows "Last checked" when it is later than `updatedAt`; older pages ignore it |
| `sources` | string[] | where the data came from |
| `rounds` | round[] | always the 7 rounds below, in this order |

## Round

| field | meaning |
|---|---|
| `id` | `r1`, `r2`, `r3`, `r4`, `qf`, `sf`, `f` |
| `name.en`, `name.de` | round name per language |
| `bestOf` | sets; a match is won with `(bestOf + 1) / 2` sets |
| `starts` | optional, `YYYY-MM-DD`, local London date: the first day the round is played (added 16 Dec 2026, owner 462). Never earlier than the round before (a round may start on the same day as the one before, r3 and r4 both on 29 Dec). A reader that does not know it shows nothing |
| `matches` | match[]; a round with no played or scheduled match has `[]` |

## Match

| field | required | meaning |
|---|---|---|
| `id` | yes | unique, `<round>-<slot>`, e.g. `r1-07`, `qf-3` |
| `slot` | yes | position in the draw, 1 to 64 in round 1, 1 to 32 in round 2, 16, 8, 4, 2, 1. Slot `n` of a round feeds slot `ceil(n / 2)` of the next round, so the tree can be derived: round 1 slots 1 and 2 play each other in round 2 slot 1 |
| `date` | yes | `YYYY-MM-DD`, local London date; for a scheduled match the planned day |
| `session` | no | `afternoon` or `evening` |
| `status` | yes | `scheduled` (not started), `live` (playing now), `ended` (finished, final score not known yet; added 12 Dec 2026, owner), `done` (finished) |
| `players` | yes | exactly two, in draw order (the seed or higher half first) |
| `winner` | done only | the `name` of one of the two players |
| `order` | no | integer, the match's order within its session on stage (1 first) |
| `dateTbc` | no | `true` only (added 16 Dec 2026, owner 461 a): the `date` is a placeholder because the official order of play for that day is not out yet. Set exactly when the rule of SOURCES.md applies (Flashscore gives the whole day one start time), so such a match has no `session` and no `order`. Only on `scheduled` matches; dropped as soon as the order of play is out. `date` stays required and keeps its meaning, so a reader that does not know the field shows the planned day as before |

## Player

| field | required | meaning |
|---|---|---|
| `name` | yes | as pdc.tv writes it |
| `seed` | no | 1 to 32 |
| `country` | no | ISO 3166 two letters, or `GB-ENG`, `GB-SCT`, `GB-WLS`, `GB-NIR` for the UK home nations (the codes of 99darts Settings; added 14 Dec 2026, owner 448 a). Filled for every player from Flashscore; the page shows it as a flag. A reader that does not know a code shows no flag |
| `sets` | done or live | sets won so far |
| `average` | no | three dart average of the match, one decimal |
| `legs` | no | legs won in the match |
| `oneEighties` | no | 180s thrown in the match |

## Rules a reader may rely on

- A `done` match has both `sets`, one of them equal to `(bestOf + 1) / 2`, and a `winner` that matches the sets.
- A `scheduled` match has no `sets`, no `winner`.
- A match with `dateTbc` is `scheduled` and has no `session` and no `order`.
- An `ended` match has no `sets`, no averages, no `winner`. It becomes `done` as soon as a source has the final score. A reader that does not know `ended` may show it as scheduled.
- A player of round `n + 1` appears exactly as the `winner` string of a round `n` match, so a reader can follow a player by name.
- Nothing in the file is ever deleted; a correction changes a value and `updatedAt`.
- `node validate.js` enforces all of this and runs on every push; a file that fails is not on `main`.

## Markdown twins

`wc2027.md` (English) and `wc2027.de.md` (German) are rendered from the JSON by `node render.js` and carry the same results as tables, one per round, with the `updatedAt` time as an "as of" line. They exist for readers without JavaScript, search engines and AI tools. They are derived; the JSON stays the source.
