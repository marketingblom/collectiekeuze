/* Lokale server voor de testkopie van de Collectiekeuze.
   Geen database, geen inlog: alles blijft op deze computer.
   - de app-bestanden komen uit deze repo
   - js/blom-supabase.js wordt vervangen door lokaal/blom-lokaal.js (nagemaakte opslag)
   - data/... komt uit de map collectie van de kopie van collectiekeuze-data
   - keuzes worden bewaard in lokaal/keuzes.json
   Starten:  node lokaal/server.js  [map met collectiedata]  [poort] */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA = path.resolve(process.argv[2] || process.env.BLOM_DATA || path.join(ROOT, '..', 'collectiekeuze-data', 'collectie'));
const POORT = Number(process.argv[3] || process.env.PORT || 8770);
const KEUZES = path.join(__dirname, 'keuzes.json');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

function leesKeuzes() { try { return JSON.parse(fs.readFileSync(KEUZES, 'utf8')); } catch (e) { return {}; } }
function schrijfKeuzes(k) { fs.writeFileSync(KEUZES, JSON.stringify(k, null, 1)); }

// alleen bestanden binnen de opgegeven map uitserveren
function binnen(basis, rel) {
  const doel = path.resolve(basis, '.' + path.sep + rel);
  return doel === basis || doel.startsWith(basis + path.sep) ? doel : null;
}
function stuur(res, status, body, type) {
  res.writeHead(status, { 'content-type': type || 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
  res.end(body);
}
function bestand(res, pad) {
  if (!pad) return stuur(res, 403, 'Niet toegestaan');
  fs.readFile(pad, (err, buf) => {
    if (err) return stuur(res, 404, 'Niet gevonden');
    stuur(res, 200, buf, TYPES[path.extname(pad).toLowerCase()] || 'application/octet-stream');
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let p = decodeURIComponent(url.pathname);

  if (p === '/api/keuzes' && req.method === 'GET') return stuur(res, 200, JSON.stringify(leesKeuzes()), TYPES['.json']);
  if (p === '/api/keuzes' && req.method === 'POST') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 20e6) req.destroy(); });
    req.on('end', () => {
      try {
        const { id, v, vervang, afgerond } = JSON.parse(body);
        const alle = leesKeuzes(), nu = new Date().toISOString();
        const cur = alle[id];
        if (afgerond) { if (cur) cur.afgerond = cur.afgerond || nu; }
        else if (!cur) alle[id] = { naam: v.naam, sup: v.sup, c: v.c || {}, laatst: nu };
        else { cur.naam = v.naam; cur.sup = v.sup; cur.c = vervang ? (v.c || {}) : Object.assign({}, cur.c, v.c || {}); cur.laatst = nu; }
        schrijfKeuzes(alle);
        stuur(res, 200, '{"ok":true}', TYPES['.json']);
      } catch (e) { stuur(res, 400, JSON.stringify({ error: String(e.message || e) }), TYPES['.json']); }
    });
    return;
  }
  if (req.method !== 'GET') return stuur(res, 405, 'Niet toegestaan');

  if (p === '/') p = '/index.html';
  if (p === '/js/blom-supabase.js') return bestand(res, path.join(__dirname, 'blom-lokaal.js'));
  if (p.startsWith('/data/')) return bestand(res, binnen(DATA, p.slice('/data/'.length)));
  if (p.startsWith('/lokaal/') || p.startsWith('/.git') || p.startsWith('/supabase/')) return stuur(res, 404, 'Niet gevonden');
  bestand(res, binnen(ROOT, p.slice(1)));
});

if (!fs.existsSync(path.join(DATA, 'suppliers.json'))) {
  console.error('Geen collectiedata gevonden in:\n  ' + DATA + '\nGeef de map mee:  node lokaal/server.js "pad\\naar\\collectiekeuze-data\\collectie"');
  process.exit(1);
}
// alleen bereikbaar vanaf deze computer
server.listen(POORT, '127.0.0.1', () => {
  console.log('Collectiekeuze (lokale testkopie): http://localhost:' + POORT);
  console.log('Data:   ' + DATA);
  console.log('Keuzes: ' + KEUZES);
});
