// Checks wc2027.json before it goes live. No dependencies: node validate.js
const fs = require('fs');
const data = JSON.parse(fs.readFileSync('wc2027.json', 'utf8'));
const fail = (msg) => { console.error('INVALID: ' + msg); process.exit(1); };
const ROUND_IDS = ['r1', 'r2', 'r3', 'r4', 'qf', 'sf', 'f'];
const SLOTS = { r1: 64, r2: 32, r3: 16, r4: 8, qf: 4, sf: 2, f: 1 };
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);
if (data.version !== 1) fail('version must be 1');
if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(data.updatedAt)) fail('updatedAt must be an ISO UTC time');
if (data.checkedAt != null) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(data.checkedAt)) fail('checkedAt must be an ISO UTC time');
  if (data.checkedAt < data.updatedAt) fail('checkedAt cannot be before updatedAt');
}
if (!Array.isArray(data.sources) || !data.sources.every((s) => typeof s === 'string' && s.startsWith('https://'))) fail('sources must be https URLs');
if (!Array.isArray(data.rounds) || data.rounds.map((r) => r.id).join() !== ROUND_IDS.join()) fail('rounds must be ' + ROUND_IDS.join(', '));
const ids = new Set();
let previousStart = null;
for (const round of data.rounds) {
  if (round.starts != null) {
    if (!isDate(round.starts)) fail(round.id + ': starts YYYY-MM-DD');
    if (previousStart && round.starts < previousStart) fail(round.id + ': starts before the round before');
    previousStart = round.starts;
  }
  if (!round.name || !round.name.en || !round.name.de) fail(round.id + ': name.en and name.de');
  if (!Number.isInteger(round.bestOf) || round.bestOf % 2 === 0) fail(round.id + ': bestOf must be odd');
  const toWin = (round.bestOf + 1) / 2;
  const slots = new Set();
  for (const m of round.matches) {
    if (!m.id || ids.has(m.id)) fail(round.id + ': every match needs a unique id');
    ids.add(m.id);
    if (!Number.isInteger(m.slot) || m.slot < 1 || m.slot > SLOTS[round.id] || slots.has(m.slot)) fail(m.id + ': slot 1 to ' + SLOTS[round.id] + ', unique');
    slots.add(m.slot);
    if (m.session != null && !['afternoon', 'evening'].includes(m.session)) fail(m.id + ': session afternoon or evening');
    if (!isDate(m.date)) fail(m.id + ': date YYYY-MM-DD');
    if (!Array.isArray(m.players) || m.players.length !== 2) fail(m.id + ': two players');
    m.players.forEach((p, i) => {
      if (!p || typeof p.name !== 'string' || !p.name) fail(m.id + ': player ' + (i + 1) + ' name');
      if (p.seed != null && !(Number.isInteger(p.seed) && p.seed >= 1 && p.seed <= 32)) fail(m.id + ': seed 1 to 32');
      if (p.sets != null && !(Number.isInteger(p.sets) && p.sets >= 0 && p.sets <= toWin)) fail(m.id + ': sets 0 to ' + toWin);
      if (p.average != null && !(typeof p.average === 'number' && p.average > 0 && p.average < 130)) fail(m.id + ': average');
      if (p.country != null && !/^([A-Z]{2}|GB-(ENG|SCT|WLS|NIR))$/.test(p.country)) fail(m.id + ': country ISO two letters or GB-ENG, GB-SCT, GB-WLS, GB-NIR');
      ['legs', 'oneEighties'].forEach((k) => { if (p[k] != null && !(Number.isInteger(p[k]) && p[k] >= 0)) fail(m.id + ': ' + k); });
    });
    if (m.status === 'scheduled' && m.players.some((p) => p.sets != null || m.winner)) fail(m.id + ': a scheduled match has no sets and no winner');
    if (m.status === 'ended' && (m.winner || m.players.some((p) => p.sets != null || p.average != null))) fail(m.id + ': an ended match has no sets, no averages and no winner');
    if (!['scheduled', 'live', 'ended', 'done'].includes(m.status)) fail(m.id + ': status scheduled, live, ended or done');
    if (m.dateTbc != null) {
      if (m.dateTbc !== true) fail(m.id + ': dateTbc is only ever true');
      if (m.status !== 'scheduled') fail(m.id + ': dateTbc only on a scheduled match');
      if (m.session != null || m.order != null) fail(m.id + ': a match with dateTbc has no session and no order');
    }
    if (m.status === 'done') {
      const [a, b] = m.players;
      if (a.sets == null || b.sets == null) fail(m.id + ': a done match needs both set counts');
      if (Math.max(a.sets, b.sets) !== toWin || a.sets === b.sets) fail(m.id + ': a done match ends ' + toWin + ' to less');
      if (!m.winner || (m.winner !== a.name && m.winner !== b.name)) fail(m.id + ': winner must be one of the players');
      if ((a.sets > b.sets ? a.name : b.name) !== m.winner) fail(m.id + ': winner does not match the sets');
    }
  }
}
console.log('ok: ' + ids.size + ' matches');
