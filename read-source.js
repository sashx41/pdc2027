// Prints the visible text of a source page, fresh from the site (no stored
// copy, no summary): node read-source.js <url>. Owner 414 a, 12 Dec 2026.
// dartsscores pages only (Oddspedia answers 403 to it; read that one with the fetch tool). No dependencies.
const https = require('https');

const url = process.argv[2];
if (!url || !/^https:\/\/(www\.)?dartsscores\.co\.uk\//.test(url)) {
  console.error('usage: node read-source.js https://dartsscores.co.uk/... (dartsscores only)');
  process.exit(2);
}

const get = (target, hops = 0) => new Promise((resolve, reject) => {
  const req = https.get(target, { headers: { 'user-agent': 'pdc2027-results/1.0 (github.com/sashx41/pdc2027)', accept: 'text/html' }, timeout: 30000 }, (res) => {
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

const text = (html) => html
  .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<\/(p|div|li|tr|h[1-6]|section|article|a|span)>/gi, '$&\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
  .split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');

get(url).then((html) => {
  console.log(`# ${url} read ${new Date().toISOString()}`);
  console.log(text(html));
}).catch((err) => { console.error(`failed: ${err.message}`); process.exit(1); });
