const { STOCKS, WIDTH, rows, xorSelected } = require('./database');

function setCors(req, res) {
  const allowed = process.env.ALLOWED_ORIGIN || '*';
  res.setHeader('Access-Control-Allow-Origin', allowed);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (allowed !== '*' && req.headers.origin && req.headers.origin !== allowed) return false;
  return true;
}

function send(res, status, body) {
  res.status(status).json(body);
}

function info(req, res) {
  if (!setCors(req, res)) return send(res, 403, { error: 'Origin not allowed' });
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  return send(res, 200, {
    count: rows.length,
    width: WIDTH,
    symbols: STOCKS.map(stock => stock.symbol),
    mirror1Url: (process.env.MIRROR_1_URL || '').replace(/\/$/, ''),
    mirror2Url: (process.env.MIRROR_2_URL || '').replace(/\/$/, '')
  });
}

function query(req, res, mirrorId) {
  if (!setCors(req, res)) return send(res, 403, { error: 'Origin not allowed' });
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const body = req.body;
  const vector = body && body.query;
  if (!Array.isArray(vector) || vector.length !== rows.length || vector.some(bit => bit !== 0 && bit !== 1)) {
    return send(res, 400, { error: `query must contain exactly ${rows.length} bits` });
  }
  return send(res, 200, { server: mirrorId, answer: xorSelected(vector).toString('base64') });
}

module.exports = { info, query };
