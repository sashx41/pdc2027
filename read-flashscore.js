// Prints every PDC World Championship match from Flashscore's tournament page,
// fresh from the site: node read-flashscore.js. Owner 421 a, 12 Dec 2026: the
// plain page carries each match's data (status, set score, winner, last
// update), so final scores are readable without a browser. A match in play is
// left out of the plain page; live set scores come from dartsscores /live.
// One line per match: start (UTC) | home v away | status | sets home:away |
// winner | last update (UTC). No dependencies.
const https = require('https');

const URL_PAGE = 'https://www.flashscore.com/darts/world/pdc-world-championship/';
const STATUS = { 1: 'scheduled', 2: 'live', 3: 'finished' };

const get = (target, hops = 0) => new Promise((resolve, reject) => {
  const req = https.get(target, { headers: { 'user-agent': 'Mozilla/5.0 (pdc2027-results)', accept: 'text/html' }, timeout: 30000 }, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) {
      res.resume();
      resolve(get(new URL(res.headers.location, target).toString(), hops + 1));
      return;
    }
    if (res.statusCode !== 200) { res.resume(); reject(new Error(`HTTP ${res.statusCode}`)); return; }
    let body = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => { body += chunk; });
    res.on('end', () => resolve(body));
  });
  req.on('timeout', () => req.destroy(new Error('timeout after 30 s')));
  req.on('error', reject);
});

const iso = (seconds) => (Number.isFinite(seconds) && seconds > 0 ? new Date(seconds * 1000).toISOString().replace('.000Z', 'Z') : '-');

get(URL_PAGE).then((html) => {
  const seen = new Set();
  const records = html.split('~AA÷').slice(1).map((chunk) => {
    const fields = { AA: chunk.slice(0, chunk.indexOf('¬')) };
    chunk.split('¬').forEach((pair) => {
      const at = pair.indexOf('÷');
      if (at > 0) { const key = pair.slice(0, at); if (!(key in fields)) fields[key] = pair.slice(at + 1); }
    });
    return fields;
  }).filter((f) => {
    if (!f.AE || !f.AF || seen.has(f.AA)) return false; // the page carries each match twice
    seen.add(f.AA);
    return true;
  });
  if (records.length === 0) throw new Error('no match data in the page (layout changed?)');
  console.log(`# ${URL_PAGE} read ${new Date().toISOString()}, ${records.length} matches`);
  records
    .sort((a, b) => Number(a.AD) - Number(b.AD))
    .forEach((f) => {
      const status = STATUS[f.AB] || `unknown (${f.AB})`;
      const sets = f.AG != null && f.AH != null ? `${f.AG}:${f.AH}` : '-';
      const winner = f.AS === '1' ? f.AE : f.AS === '2' ? f.AF : '-';
      console.log([iso(Number(f.AD)), `${f.AE} v ${f.AF}`, status, sets, `winner ${winner}`, `updated ${iso(Number(f.AO))}`].join(' | '));
    });
}).catch((err) => { console.error(`failed: ${err.message}`); process.exit(1); });
