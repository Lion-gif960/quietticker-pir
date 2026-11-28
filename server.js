const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const ROOT = path.join(__dirname, 'public');
const MIRROR_1_URL = (process.env.MIRROR_1_URL || '').replace(/\/$/, '');
const MIRROR_2_URL = (process.env.MIRROR_2_URL || '').replace(/\/$/, '');
const STOCKS = [
  { symbol: 'AAPL', company: 'Apple Inc.', price: 189.84, asOf: 'Demo snapshot · 2026-11-27' },
  { symbol: 'MSFT', company: 'Microsoft Corporation', price: 425.22, asOf: 'Demo snapshot · 2026-11-27' },
  { symbol: 'NVDA', company: 'NVIDIA Corporation', price: 138.85, asOf: 'Demo snapshot · 2026-11-27' },
  { symbol: 'AMZN', company: 'Amazon.com, Inc.', price: 218.94, asOf: 'Demo snapshot · 2026-11-27' },
  { symbol: 'GOOGL', company: 'Alphabet Inc.', price: 172.63, asOf: 'Demo snapshot · 2026-11-27' },
  { symbol: 'TSLA', company: 'Tesla, Inc.', price: 352.56, asOf: 'Demo snapshot · 2026-11-27' },
  { symbol: 'META', company: 'Meta Platforms, Inc.', price: 602.58, asOf: 'Demo snapshot · 2026-11-27' },
  { symbol: 'ORCL', company: 'Oracle Corporation', price: 223.19, asOf: 'Demo snapshot · 2026-11-27' }
];
const WIDTH = 256;
const rows = STOCKS.map(stock => {
  const bytes = Buffer.from(JSON.stringify(stock));
  if (bytes.length > WIDTH) throw new Error('Database row exceeds fixed width');
  return Buffer.concat([bytes, Buffer.alloc(WIDTH - bytes.length)]);
});

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}
function xorSelected(query) {
  return query.reduce((out, bit, index) => {
    if (bit) for (let j = 0; j < WIDTH; j++) out[j] ^= rows[index][j];
    return out;
  }, Buffer.alloc(WIDTH));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; if (data.length > 16384) reject(new Error('Request too large')); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/info') return send(res, 200, { count: rows.length, width: WIDTH, symbols: STOCKS.map(s => s.symbol), mirror1Url: MIRROR_1_URL, mirror2Url: MIRROR_2_URL });
  const match = url.pathname.match(/^\/api\/server([12])$/);
  if (req.method === 'POST' && match) {
    try {
      const { query } = await readJson(req);
      if (!Array.isArray(query) || query.length !== rows.length || query.some(bit => bit !== 0 && bit !== 1)) {
        return send(res, 400, { error: `query must contain exactly ${rows.length} bits` });
      }
      // Deliberately do not log or persist query vectors.
      return send(res, 200, { server: Number(match[1]), answer: xorSelected(query).toString('base64') });
    } catch (error) { return send(res, 400, { error: error.message }); }
  }
  if (req.method === 'GET') {
    const relative = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = path.resolve(ROOT, relative);
    if (!file.startsWith(ROOT + path.sep)) return send(res, 403, { error: 'Forbidden' });
    fs.readFile(file, (error, data) => {
      if (error) return send(res, 404, { error: 'Not found' });
      const ext = path.extname(file);
      const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
      send(res, 200, data, types[ext] || 'application/octet-stream');
    });
    return;
  }
  send(res, 404, { error: 'Not found' });
});
server.listen(PORT, '0.0.0.0', () => console.log(`PIR demo listening on ${PORT}`));
