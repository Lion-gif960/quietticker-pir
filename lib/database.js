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

function xorSelected(query) {
  const answer = Buffer.alloc(WIDTH);
  query.forEach((bit, index) => {
    if (bit) for (let i = 0; i < WIDTH; i++) answer[i] ^= rows[index][i];
  });
  return answer;
}

module.exports = { STOCKS, WIDTH, rows, xorSelected };
