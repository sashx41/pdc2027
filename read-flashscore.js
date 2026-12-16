// Prints every PDC World Championship match from Flashscore's tournament page,
// fresh from the site: node read-flashscore.js. Owner 421 a, 12 Dec 2026: the
// plain page carries each match's data (status, set score, winner, last
// update), so final scores are readable without a browser. A match in play is
// left out of the plain page; live set scores come from dartsscores /live.
// One line per match: start (UTC) | home v away | status | sets home:away |
// winner | last update (UTC) | averages home / away (finished matches only) |
// countries home / away (Settings codes, see COUNTRY) | 180s home / away
// (finished matches only, for the field oneEighties; owner 454 a, 16 Dec 2026).
// The averages come from the match's statistics feed, the same request
// Flashscore's own match page makes, with the page's public feed sign
// (owner 430 a, 12 Dec 2026). No dependencies.
const https = require('https');

const URL_PAGE = 'https://www.flashscore.com/darts/world/pdc-world-championship/';
const STATUS = { 1: 'scheduled', 2: 'live', 3: 'finished' };

const FEED = 'https://global.flashscore.ninja/2/x/feed/df_stp_1_';

// Flashscore's country names (fields FU home, FV away) as the codes of
// 99darts Settings (owner 448 a, 14 Dec 2026): ISO 3166 two letters, the UK
// home nations as GB-ENG, GB-SCT, GB-WLS, GB-NIR. A name not in this list
// prints as "?<name>": add it here, never guess a code.
const COUNTRY = {
  Argentina: 'AR', Australia: 'AU', Austria: 'AT', Belgium: 'BE', Canada: 'CA', China: 'CN',
  'Czech Republic': 'CZ', Denmark: 'DK', England: 'GB-ENG', Finland: 'FI', France: 'FR', Germany: 'DE',
  Gibraltar: 'GI', 'Hong Kong': 'HK', Hungary: 'HU', India: 'IN', Ireland: 'IE', Italy: 'IT', Japan: 'JP',
  Kenya: 'KE', Latvia: 'LV', Lithuania: 'LT', Macao: 'MO', Netherlands: 'NL', 'New Zealand': 'NZ',
  'Northern Ireland': 'GB-NIR', Norway: 'NO', Philippines: 'PH', Poland: 'PL', Portugal: 'PT',
  Scotland: 'GB-SCT', Singapore: 'SG', Slovakia: 'SK', 'South Africa': 'ZA', Spain: 'ES', Sweden: 'SE',
  Switzerland: 'CH', Turkey: 'TR', USA: 'US', Wales: 'GB-WLS',
};
const countryCode = (name) => (name ? COUNTRY[name] ?? `?${name}` : '-');

const get = (target, hops = 0, extra = {}) => new Promise((resolve, reject) => {
  const req = https.get(target, { headers: { 'user-agent': 'Mozilla/5.0 (pdc2027-results)', accept: 'text/html', ...extra }, timeout: 30000 }, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 5) {
      res.resume();
      resolve(get(new URL(res.headers.location, target).toString(), hops + 1, extra));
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

// The statistics feed: rows "sN" (name), "sH" (home), "sA" (away), one row
// per statistic ("Average (3 darts)", "180 thrown"). Returns the two values
// as "home / away", or "-" when the feed has no such row yet.
const statPair = (feed, label) => {
  const row = feed.split('TS÷RW¬').find((r) => r.includes(`PV÷${label}¬`));
  if (!row) return '-';
  const value = (side) => { const m = row.match(new RegExp('ID÷' + side + '¬PT÷VA¬PV÷([0-9.]+)')); return m ? m[1] : null; };
  const home = value('sH'); const away = value('sA');
  return home && away ? `${home} / ${away}` : '-';
};

const stats = (id, sign) => get(FEED + id, 0, { 'x-fsign': sign, referer: 'https://www.flashscore.com/' })
  .then((feed) => ({ averages: statPair(feed, 'Average (3 darts)'), oneEighties: statPair(feed, '180 thrown') }))
  .catch((err) => ({ averages: `failed (${err.message})`, oneEighties: `failed (${err.message})` }));

const NO_STATS = { averages: '-', oneEighties: '-' };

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
  const sign = (html.match(/"feed_sign":"([^"]+)"/) || [])[1];
  console.log(`# ${URL_PAGE} read ${new Date().toISOString()}, ${records.length} matches${sign ? '' : ', no feed sign in the page: no averages, no 180s'}`);
  records.sort((a, b) => Number(a.AD) - Number(b.AD));
  return Promise.all(records.map((f) => (f.AB === '3' && sign ? stats(f.AA, sign) : Promise.resolve(NO_STATS))))
    .then((all) => records.forEach((f, i) => {
      const status = STATUS[f.AB] || `unknown (${f.AB})`;
      const sets = f.AG != null && f.AH != null ? `${f.AG}:${f.AH}` : '-';
      const winner = f.AS === '1' ? f.AE : f.AS === '2' ? f.AF : '-';
      console.log([iso(Number(f.AD)), `${f.AE} v ${f.AF}`, status, sets, `winner ${winner}`, `updated ${iso(Number(f.AO))}`, `averages ${all[i].averages}`, `countries ${countryCode(f.FU)} / ${countryCode(f.FV)}`, `180s ${all[i].oneEighties}`].join(' | '));
    }));
}).catch((err) => { console.error(`failed: ${err.message}`); process.exit(1); });
