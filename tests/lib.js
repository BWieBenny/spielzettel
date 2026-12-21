'use strict';
// Mini-Testbibliothek: test(), ok(), eq(), deep(), runTests(suite)
const __tests = [];
function test(name, fn) { __tests.push({ name, fn }); }
function ok(c, msg) { if (!c) throw new Error(msg || 'Bedingung nicht erfüllt'); }
function eq(a, b, msg) {
  if (a !== b) throw new Error((msg ? msg + ': ' : '') + 'erwartet ' + JSON.stringify(b) + ', erhalten ' + JSON.stringify(a));
}
function deep(a, b, msg) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) throw new Error((msg ? msg + ': ' : '') + 'erwartet ' + y + ', erhalten ' + x);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms, what) {
  const t0 = Date.now();
  while (!fn()) { if (Date.now() - t0 > ms) throw new Error('Zeitüberschreitung: ' + what); await sleep(30); }
}
async function runTests(suite) {
  const out = document.getElementById('out'), sum = document.getElementById('sum');
  const only = new URLSearchParams(location.search).get('only');
  const res = { passed: 0, failed: 0, fails: [] };
  for (const t of __tests) {
    if (only && !t.name.includes(only)) continue;
    const li = document.createElement('li');
    try { await t.fn(); res.passed++; li.className = 'pass'; li.textContent = '✓ ' + t.name; }
    catch (e) {
      res.failed++; res.fails.push({ name: t.name, error: String(e && e.stack || e) });
      li.className = 'fail'; li.textContent = '✗ ' + t.name + ' – ' + (e && e.message || e);
    }
    out.appendChild(li);
  }
  sum.textContent = res.passed + ' bestanden, ' + res.failed + ' fehlgeschlagen';
  if (location.search.includes('auto')) {
    await fetch('/ergebnis/' + suite, { method: 'POST', body: JSON.stringify(res) }).catch(() => {});
  }
  return res;
}
window.addEventListener('error', e => {
  if (!location.search.includes('auto')) return;
  fetch('/ergebnis/' + (window.__suite || 'unit'), { method: 'POST', body: JSON.stringify({ passed: 0, failed: 1, fails: [{ name: 'Ladefehler', error: String(e.message) + ' @ ' + e.filename + ':' + e.lineno }] }) });
});
