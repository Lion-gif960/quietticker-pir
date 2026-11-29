const $ = selector => document.querySelector(selector);
const symbolSelect = $('#symbol');
const lookupButton = $('#lookupButton');
let lastShares = null;

async function getInfo() {
  const response = await fetch('/api/info');
  if (!response.ok) throw new Error('Could not load the demo database.');
  return response.json();
}
function randomBits(length) {
  const random = new Uint8Array(length);
  crypto.getRandomValues(random);
  return Array.from(random, value => value & 1);
}
function xorBytes(a, b) {
  if (a.length !== b.length) throw new Error('The mirror replies have different lengths.');
  return a.map((value, index) => value ^ b[index]);
}
function fromBase64(value) { return Uint8Array.from(atob(value), character => character.charCodeAt(0)); }
function textElement(tagName, className, value) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.textContent = String(value);
  return element;
}
function setError(message) { $('#error').textContent = message; $('#error').classList.remove('hidden'); }

async function retrieve() {
  $('#error').classList.add('hidden');
  $('#result').classList.add('hidden');
  lookupButton.disabled = true;
  lookupButton.textContent = 'Creating private queries…';
  try {
    const info = await getInfo();
    const { count, symbols } = info;
    const target = symbols.indexOf(symbolSelect.value);
    if (target < 0) throw new Error('Choose a stock from the list.');
    const q1 = randomBits(count);
    const q2 = q1.map((bit, index) => bit ^ Number(index === target));
    lastShares = { q1, q2, target, symbol: symbols[target] };
    const endpoint1 = info.mirror1Url ? `${info.mirror1Url}/api/query` : '/api/server1';
    const endpoint2 = info.mirror2Url ? `${info.mirror2Url}/api/query` : '/api/server2';
    if (Boolean(info.mirror1Url) !== Boolean(info.mirror2Url)) throw new Error('Configure both mirror URLs, or leave both empty for local demo mode.');
    const [res1, res2] = await Promise.all([
      fetch(endpoint1, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q1 }) }),
      fetch(endpoint2, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q2 }) })
    ]);
    const [answer1, answer2] = await Promise.all([res1.json(), res2.json()]);
    if (!res1.ok || !res2.ok) throw new Error(answer1.error || answer2.error || 'A mirror could not answer.');
    const recordBytes = xorBytes(fromBase64(answer1.answer), fromBase64(answer2.answer));
    const end = recordBytes.indexOf(0);
    const record = JSON.parse(new TextDecoder().decode(recordBytes.slice(0, end < 0 ? undefined : end)));
    if (!record || typeof record.symbol !== 'string' || typeof record.company !== 'string' ||
        typeof record.price !== 'number' || !Number.isFinite(record.price) || typeof record.asOf !== 'string') {
      throw new Error('A mirror returned an invalid stock record.');
    }
    const recordView = $('#result');
    const companyDetails = document.createElement('div');
    companyDetails.append(textElement('div', 'result-symbol', record.symbol));
    companyDetails.append(textElement('div', 'result-company', record.company));
    const quoteDetails = document.createElement('div');
    quoteDetails.append(textElement('div', 'price', `$${record.price.toFixed(2)}`));
    quoteDetails.append(textElement('div', 'asof', record.asOf));
    recordView.replaceChildren(companyDetails, quoteDetails);
    $('#result').classList.remove('hidden');
    $('#attackResult').textContent = 'Two query shares are ready to inspect.';
  } catch (error) { setError(error.message); }
  finally { lookupButton.disabled = false; lookupButton.textContent = 'Retrieve privately →'; }
}

getInfo().then(({ symbols }) => {
  symbolSelect.replaceChildren(...symbols.map(symbol => {
    const option = document.createElement('option');
    option.value = symbol;
    option.textContent = symbol;
    return option;
  }));
}).catch(error => setError(error.message));
lookupButton.addEventListener('click', retrieve);
$('#colludeButton').addEventListener('click', () => {
  if (!lastShares) { $('#attackResult').textContent = 'Run a private lookup first. The collusion demo needs both query shares.'; return; }
  const revealed = xorBytes(lastShares.q1, lastShares.q2);
  const discovered = revealed.findIndex(bit => bit === 1);
  const result = $('#attackResult');
  const label = textElement('strong', '', 'Target revealed:');
  result.replaceChildren(label, document.createTextNode(` q₁ ⊕ q₂ = [${revealed.join(', ')}], which points to row ${discovered + 1} (${lastShares.symbol}). Both servers together can identify the choice.`));
});
$('#howButton').addEventListener('click', () => $('#walkthrough').showModal());
symbolSelect.addEventListener('change', () => { lastShares = null; $('#attackResult').textContent = 'Run a private lookup to create fresh query shares.'; });
