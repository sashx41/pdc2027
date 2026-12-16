#!/usr/bin/env node
// Renders wc2027.json to wc2027.md and wc2027.de.md: plain Markdown tables per round,
// readable by people, search engines and AI without running JavaScript.
// Usage: node render.js            writes both files
//        node render.js --check    exits 1 when the files are not what the JSON gives
'use strict';
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const data = JSON.parse(fs.readFileSync(path.join(dir, 'wc2027.json'), 'utf8'));

const TEXT = {
  en: {
    title: 'Results',
    asOf: 'As of',
    utc: 'UTC',
    intro: 'Results of the %t, %v, %a to %b. Scores read sets, averages are three dart averages.',
    vs: 'v',
    date: 'Date',
    match: 'Match',
    result: 'Result',
    averages: 'Averages',
    scheduled: 'scheduled',
    live: 'playing now',
    ended: 'finished, score to follow',
    tbc: 'order of play to follow',
    starts: 'Starts %d.',
    noMatches: 'No matches yet.',
    afternoon: 'afternoon',
    evening: 'evening',
    source: 'Data: %u (JSON), sources: %s.',
  },
  de: {
    title: 'Ergebnisse',
    asOf: 'Stand',
    utc: 'UTC',
    intro: 'Ergebnisse der PDC Darts-WM 2027 (%t), %v, %a bis %b. Ergebnisse sind Sätze, Averages sind 3-Dart-Averages.',
    vs: 'vs.',
    date: 'Datum',
    match: 'Partie',
    result: 'Ergebnis',
    averages: 'Averages',
    scheduled: 'offen',
    live: 'läuft gerade',
    ended: 'beendet, Ergebnis folgt',
    tbc: 'Spielplan folgt',
    starts: 'Beginnt am %d.',
    noMatches: 'Noch keine Partien.',
    afternoon: 'nachmittags',
    evening: 'abends',
    source: 'Daten: %u (JSON), Quellen: %s.',
  },
};

const JSON_URL = 'https://sashx41.github.io/pdc2027/wc2027.json';

function esc(s) {
  return String(s).replace(/\|/g, '\\|');
}

function playerCell(p, lang) {
  let s = esc(p.name);
  if (p.seed) s += ` (${p.seed})`;
  if (p.country === 'DE') s += lang === 'de' ? ' 🇩🇪' : ' (GER)';
  return s;
}

function render(lang) {
  const t = TEXT[lang];
  const lines = [];
  lines.push(lang === 'de' ? `# PDC Darts-WM 2027: ${t.title}` : `# ${esc(data.tournament)}: ${t.title}`);
  lines.push('');
  lines.push(`${t.asOf}: ${data.updatedAt.replace('T', ' ').replace('Z', '')} ${t.utc}`);
  lines.push('');
  lines.push(
    t.intro
      .replace('%t', esc(data.tournament))
      .replace('%v', esc(data.venue))
      .replace('%a', data.firstDay)
      .replace('%b', data.final)
  );
  lines.push('');
  for (const round of data.rounds) {
    lines.push(`## ${esc(round.name[lang])} (Best of ${round.bestOf})`);
    lines.push('');
    // When the round starts (owner 462), while none of its matches has started.
    if (round.starts && !round.matches.some((m) => m.status !== 'scheduled')) {
      lines.push(t.starts.replace('%d', round.starts));
      lines.push('');
    }
    if (!round.matches.length) {
      lines.push(t.noMatches);
      lines.push('');
      continue;
    }
    // A match whose day is a placeholder (dateTbc, owner 461 a) comes after
    // the dated ones and shows "order of play to follow" instead of a day.
    const matches = [...round.matches].sort(
      (a, b) =>
        (a.dateTbc === true) - (b.dateTbc === true) ||
        a.date.localeCompare(b.date) ||
        (a.session === 'evening') - (b.session === 'evening') ||
        (a.order || 0) - (b.order || 0) ||
        a.slot - b.slot
    );
    lines.push(`| ${t.date} | ${t.match} | ${t.result} | ${t.averages} |`);
    lines.push('|---|---|---|---|');
    for (const m of matches) {
      const [a, b] = m.players;
      const when = m.dateTbc === true ? t.tbc : m.session ? `${m.date} ${t[m.session]}` : m.date;
      let result;
      if (m.status === 'done') {
        result = `**${esc(m.winner)}** ${a.sets}:${b.sets}`;
      } else if (m.status === 'live') {
        result = `${t.live}, ${a.sets ?? 0}:${b.sets ?? 0}`;
      } else if (m.status === 'ended') {
        result = t.ended;
      } else {
        result = t.scheduled;
      }
      const avg =
        a.average != null && b.average != null
          ? `${a.average.toFixed(1)} / ${b.average.toFixed(1)}`
          : '';
      lines.push(`| ${when} | ${playerCell(a, lang)} ${t.vs} ${playerCell(b, lang)} | ${result} | ${avg} |`);
    }
    lines.push('');
  }
  lines.push(t.source.replace('%u', JSON_URL).replace('%s', (data.sources || []).join(', ')));
  lines.push('');
  return lines.join('\n');
}

const files = {
  'wc2027.md': render('en'),
  'wc2027.de.md': render('de'),
};

if (process.argv.includes('--check')) {
  let ok = true;
  for (const [name, content] of Object.entries(files)) {
    const p = path.join(dir, name);
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== content) {
      console.error(`${name} is out of date: run node render.js`);
      ok = false;
    }
  }
  process.exit(ok ? 0 : 1);
} else {
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content);
    console.log(`wrote ${name}`);
  }
}
