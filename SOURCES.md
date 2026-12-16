# Sources and the update routine

Checked 11 Dec 2026 from the Claude session (which hosts its fetch tool can read). The routine below is what the scheduled update follows; a person updating by hand follows it too.

## Sources, in the order to read them

0. **Flashscore**, https://www.flashscore.com/darts/world/pdc-world-championship/ (owner 421 a, 12 Dec 2026: the main source for final scores and later round pairings; the others below stay as backups). Its plain page drops a match while it is in play, so live set scores come from dartsscores /live (`node read-source.js https://dartsscores.co.uk/live`), which lists the match in progress with sets and legs. Read it with `node read-flashscore.js`: one line per match from the data inside the plain page (start, players, scheduled / live / finished, sets, winner, last update; names are "Last F."). It had Drayton 3:0 Menzies while dartsscores still said "Final score to follow". When Flashscore and dartsscores both show a final score and they differ, dartsscores wins and the run reports it. When the script fails, the backups below decide as before.

1. **dartsscores.co.uk**, https://dartsscores.co.uk/world-darts-championship
   Read it fresh with `node read-source.js https://dartsscores.co.uk/live` (matches in progress and today's finished ones) and `node read-source.js https://dartsscores.co.uk/world-darts-championship` (results, order of play): the page's own text, straight from the site (owner 414 a, 12 Dec 2026, after the fetch tool's summaries and stored copies showed "final score to follow" and "no live matches" while the page had the score). Only when the script fails, read it with the fetch tool and say so in the report.
   Order of play with times, and set scores as matches finish ("Last 128, Bo5 sets", "FT"). Fast, readable, the first source for scores.
2. **Oddspedia**, https://oddspedia.com/us/darts/world/pdc-world-championship (final scores only; added by the owner, 413 b, 12 Dec 2026, after it showed a final score while dartsscores still said "Final score to follow"). Its times are US Eastern.

3. **dartsorakel.com**, https://www.dartsorakel.com/ ("Latest results")
   Set scores and both players' three dart averages, per match a stats page `https://dartsorakel.com/match/stats/<id>`. The source for averages and the second source for scores.
4. **Wikipedia**, https://en.wikipedia.org/wiki/2027_PDC_World_Darts_Championship
   The draw with results and averages in the bracket, usually within hours. Third source; its stored copy can lag a day.
5. **Sky Sports darts news** (schedule and reports, https://www.skysports.com/darts/news) and **ESPN** (https://www.espn.co.uk/darts/) for a report when the sources above disagree.

Not usable from the session: pdc.tv match centre (needs JavaScript), skysports.com/darts/results, BBC Sport, Flashscore, mastercaller, dartsdatabase (blocked or not rendered).

## Rules

- A finished score from dartsscores (shown as FT with a set score) goes into the file at once; dartsscores is the one source that is current during a session (owner, 11 Dec 2026 evening, after the first night showed dartsorakel, Wikipedia and ESPN hours behind). A second source that later disagrees corrects the value through CHANGELOG.md. A score that only a slower source has (dartsorakel, Wikipedia, ESPN) and dartsscores does not yet show: wait for dartsscores. A match that dartsscores marks finished without a score ("Final score to follow") takes the final set score from Flashscore or Oddspedia when one of them shows it as finished (owner 413 b, 421 a); without a final score anywhere it gets `status: "ended"` without numbers (no sets, no averages, no winner) until a score arrives, never a stale live score and never back to `scheduled` (owner 420 a, changed 12 Dec 2026 afternoon: going back to scheduled after live was confusing). A match goes to `ended` only when a source marks it finished. Oddspedia is used for nothing else (no live scores, no averages, no matches dartsscores does not mark finished).
- Averages come from dartsscores first (owner 422 a, 12 Dec 2026): today's list on https://dartsscores.co.uk/world-darts-championship and https://dartsscores.co.uk/results, and for earlier matches the two players' pages https://dartsscores.co.uk/players/<first-last> (all read with read-source.js; shown as "Averages 93.59 / 85.27", home first), rounded to one decimal. Second is Flashscore (owner 430 a, 12 Dec 2026): `node read-flashscore.js` prints "averages home / away" for every finished match, read from the match's statistics feed, usually minutes after the match. Flashscore sometimes still corrects its averages in the first hour, so while dartsscores has no average for a match, every run takes Flashscore's current value (that is not a correction and needs no CHANGELOG line); once dartsscores has it, dartsscores wins. dartsorakel is the third. Round half up to one decimal (95.55 becomes 95.6).
- Averages may be added to a `done` match by a later run, as soon as a source has them. Adding a missing average is not a correction and needs no CHANGELOG line.
- 180s (owner 454 a, 16 Dec 2026): every `done` match gets `oneEighties` on both players from `node read-flashscore.js` ("180s home / away", read from the same statistics feed as the averages, row "180 thrown"). Only for `done` matches, never for `live` or `ended`; both players or neither (a "-" leaves the field out). Match the player by the pairing like the countries. Like averages, a later run may add or update them while Flashscore still corrects the feed in the first hour; that needs no CHANGELOG line. The page shows them in the match details and shows nothing when the field is missing.
- One decimal. Missing average: leave the field out, never guess. The fetch tool often returns a stored copy of dartsorakel that is hours old; the retrieved_at note says how old.
- A finished match: `status: "done"`, both `sets`, `winner`, the date it was played. A match in play when the update runs (owner 390 a, 11 Dec): `status: "live"` with the `sets` won so far on both players, no `winner`, no averages. Only when dartsscores shows it in progress with a set score; a match that has started but shows no score yet stays `scheduled`. The page shows a LIVE badge next to the "as of" time, for at most 35 minutes after `checkedAt` (else `updatedAt`); after that the page shows it as "result to follow" until a run writes it again (owner, 12 Dec 2026).
- Countries (owner 448 a, 14 Dec 2026): every player gets `country` from `node read-flashscore.js` ("countries home / away", the codes of SHAPE.md). Match the player by the pairing, not by the short name alone (two players are "Smith R."). A country the script prints as `?<name>` is not in its list: leave the field out and say so in the report, never guess a code.
- Session and order only from a published order of play (owner 447 a, 14 Dec 2026): when Flashscore gives every match of a day the same start time (for example all round 2 matches at 12:40 before the order of play is out), that time is a placeholder. Then the matches of that day get no `session` and no `order` but `dateTbc: true` (owner 461 a, 16 Dec 2026), and the page lists them in one group "Order of play to follow" at the end of their round. As soon as the times differ, drop `dateTbc` and set `session` (afternoon before 18:00 UK, else evening) and `order` (start time order within the session).
- Round 2 and later: add the match with its `slot` (round 1 slots 1 and 2 feed round 2 slot 1, and so on), its date from the order of play, `status: "scheduled"`, as soon as both players are known. The players' `name` strings are the `winner` strings of the feeding matches.
- `updatedAt` is set to the time of the change (UTC). `checkedAt` is set to the time of every run that read the sources (UTC), also when no match changed; such a run commits only `checkedAt` with the message "Checked <date> <HH:MM> UTC" (owner 412 a). Every push runs `node validate.js`; a file that fails is not pushed.
- `order` (owner, 14 Dec 2026): every match gets `order`, its place on stage within its date and session (1 first), taken from the start times in `node read-flashscore.js` (ties by slot). The page sorts a session by `order`, then by slot, so a missing `order` shows matches in slot order, not playing order. Set it when a match is added; a match without a start time yet gets the next free number.
- Never remove a match. A correction changes the value and adds a line to CHANGELOG.md with the source.

## When

Sessions at Alexandra Palace: afternoon from 12:30 UK (13:30 Berlin), evening from 19:00 UK (20:00 Berlin), the evening ends around 23:00 UK (midnight Berlin).

The scheduled task runs at 10 past the hour, Berlin time:

- 08:10: catches anything the midnight run missed from the evening before.
- 13:10 to 23:10 and 00:10, every hour, plus a second task at 13:40 to 23:40: every half hour during the sessions. A match in play is written as `live` with its set score; the next run finishes it.

Outside the days of play the task finds nothing and pushes nothing.

Days of play: 11 to 23 Dec, 27 to 30 Dec, 1 to 3 Jan 2027. No play 24 to 26 Dec and 31 Dec.

## After every change

`node render.js` writes `wc2027.md` and `wc2027.de.md` from the JSON: the same results as plain Markdown tables, so search engines and AI tools can read them without running the page. Both files are committed with the JSON; the workflow fails when they are out of date (`node render.js --check`).
