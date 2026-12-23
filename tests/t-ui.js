'use strict';
// Oberflächengerüst: Router, Tabs, Dialoge, Toast
async function appStart(hash = '#/gegner') {
  await SZ.DB.oeffne('spielzettel-test'); await SZ.DB.leere();
  localStorage.clear();
  $$('.dialog-hinter, .toast').forEach(e => e.remove());
  if (SZ.Spiele && SZ.Spiele.zuruecksetzen) SZ.Spiele.zuruecksetzen();
  location.hash = hash;
  await SZ.app();
  await sleep(50);
}
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const klick = el => { ok(el, 'Element zum Klicken fehlt'); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); };
const knopf = (text, r = document) => $$('button', r).find(b => b.textContent.trim() === text) || $$('button', r).find(b => b.textContent.includes(text));

test('UI: start rendert Tableiste mit 4 Tabs', async () => {
  await appStart();
  const tabs = $$('.tabs .tab');
  deep(tabs.map(t => t.textContent.trim()), ['Gegner', 'Live', 'Spiele', 'Mehr']);
  ok($('.tabs .tab.aktiv').textContent.includes('Gegner'));
});

test('UI: gehe(#/spiele) markiert Tab Spiele aktiv', async () => {
  await appStart();
  SZ.UI.gehe('#/spiele'); await sleep(50);
  eq($('.tabs .tab.aktiv').textContent.trim(), 'Spiele');
  eq(location.hash, '#/spiele');
});

test('UI: vollbild-Seite hat keine Tableiste', async () => {
  await appStart();
  SZ.UI.route('#/probe-vollbild', () => SZ.UI.el('div', { class: 'probe' }, 'voll'), { vollbild: true, titel: 'Probe' });
  SZ.UI.gehe('#/probe-vollbild'); await sleep(50);
  ok($('.probe'), 'Seite gerendert'); eq($('.tabs'), null);
  SZ.UI.gehe('#/gegner'); await sleep(50); ok($('.tabs'), 'Tableiste zurück');
});

test('UI: Routenparameter kommen an', async () => {
  await appStart();
  let bekommen = null;
  SZ.UI.route('#/probe/:id', p => { bekommen = p; return SZ.UI.el('div', {}, 'x'); }, { titel: 'P' });
  SZ.UI.gehe('#/probe/abc-123'); await sleep(50);
  deep(bekommen, { id: 'abc-123' });
});

test('UI: frage löst mit Wert der getippten Option auf', async () => {
  await appStart();
  const p = SZ.UI.frage('Wirklich?', [{ text: 'Ja', wert: 'ja' }, { text: 'Nein', wert: 'nein', gefahr: true }]);
  await sleep(20);
  ok($('.dialog'), 'Dialog offen'); ok($('.dialog').textContent.includes('Wirklich?'));
  klick(knopf('Nein', $('.dialog')));
  eq(await p, 'nein'); await sleep(20); eq($('.dialog'), null);
});

test('UI: frage mit Abbrechen → null', async () => {
  await appStart();
  const p = SZ.UI.frage('Hm?', [{ text: 'Ok', wert: 1 }]);
  await sleep(20); klick(knopf('Abbrechen', $('.dialog')));
  eq(await p, null);
});

test('UI: formular liefert eingegebene Werte', async () => {
  await appStart();
  const p = SZ.UI.formular('Neu', [
    { name: 'name', label: 'Name', typ: 'text', wert: 'HSG' },
    { name: 'datum', label: 'Datum', typ: 'datum', wert: '2026-11-12' },
    { name: 'nummer', label: 'Nummer', typ: 'zahl', wert: 7 },
    { name: 'pos', label: 'Position', typ: 'auswahl', optionen: [{ wert: 'LA', text: 'Linksaußen' }, { wert: 'RL', text: 'Rückraum links' }], wert: 'RL' },
    { name: 'tw', label: 'Torhüter', typ: 'schalter', wert: false }
  ]);
  await sleep(20);
  const d = $('.dialog'); ok(d, 'Formular offen');
  $('[name=name]', d).value = 'HSG Test';
  $('[name=nummer]', d).value = '12';
  $('[name=tw]', d).checked = true;
  klick(knopf('Speichern', d));
  deep(await p, { name: 'HSG Test', datum: '2026-11-12', nummer: 12, pos: 'RL', tw: true });
});

test('UI: formular Abbrechen → null', async () => {
  await appStart();
  const p = SZ.UI.formular('Neu', [{ name: 'a', label: 'A', typ: 'text' }]);
  await sleep(20); klick(knopf('Abbrechen', $('.dialog')));
  eq(await p, null);
});

test('UI: toast erscheint und verschwindet', async () => {
  await appStart();
  SZ.UI.toast('Gespeichert', 200);
  await sleep(20); ok($('.toast') && $('.toast').textContent.includes('Gespeichert'), 'Toast sichtbar');
  await until(() => !$('.toast'), 2000, 'Toast weg');
});

test('UI: datum formatiert TT.MM.JJJJ, leer liefert leer', () => {
  eq(SZ.UI.datum('2026-11-02'), '02.11.2026'); eq(SZ.UI.datum(''), ''); eq(SZ.UI.datum(null), '');
});

test('UI: neu() behält die Scrollposition, ein Routenwechsel springt nach oben', async () => {
  SZ.UI.route('#/testlang', () => SZ.UI.el('div', { style: 'height:4000px' }, 'lang'), { titel: 'Lang' });
  await appStart('#/testlang');
  window.scrollTo(0, 600); await sleep(50);
  SZ.UI.neu(); await sleep(80);
  ok(Math.abs(window.scrollY - 600) < 5, 'bleibt bei 600, ist ' + window.scrollY);
  SZ.UI.gehe('#/mehr'); await sleep(100);
  eq(window.scrollY, 0);
});

test('UI: Tippflächen mindestens 44 px (Chip, kleiner Knopf, Uhr, Optionen-Kopf)', async () => {
  await appStart('#/mehr');
  const probe = SZ.UI.el('div', {}, SZ.UI.el('button', { class: 'chip' }, 'Chip'), SZ.UI.el('button', { class: 'knopf klein' }, 'Klein'), SZ.UI.el('button', { class: 'uhr' }, '00:00'), SZ.UI.el('button', { class: 'optionen-kopf' }, 'Kopf'));
  document.body.appendChild(probe);
  try { for (const b of probe.children) ok(b.getBoundingClientRect().height >= 44, b.className + ' ist ' + b.getBoundingClientRect().height + ' px'); }
  finally { probe.remove(); }
});

test('UI: theme(dunkel) setzt data-theme und speichert; system entfernt es', async () => {
  await appStart('#/mehr');
  eq(document.documentElement.dataset.theme, undefined, 'Standard: System');
  eq(SZ.UI.theme(), 'system');
  SZ.UI.theme('dunkel');
  eq(document.documentElement.dataset.theme, 'dunkel'); eq(SZ.DB.einstellung('theme'), 'dunkel'); eq(SZ.UI.theme(), 'dunkel');
  SZ.UI.theme('system'); eq(document.documentElement.dataset.theme, undefined); eq(SZ.UI.theme(), 'system');
});

test('UI: gespeichertes Theme wird beim Start angewendet', async () => {
  await appStart('#/mehr');
  localStorage.setItem('sz.theme', '"hell"');
  await SZ.UI.start(); await sleep(30);
  eq(document.documentElement.dataset.theme, 'hell');
  SZ.UI.theme('system');
});

test('UI: Seitenwechsel blendet den Inhalt ein, neu() nicht', async () => {
  await appStart('#/gegner');
  SZ.UI.gehe('#/mehr'); await sleep(80);
  ok($('.inhalt').classList.contains('wechsel'), 'Klasse wechsel');
  eq(getComputedStyle($('.inhalt')).animationName, 'seite-ein', 'eigene Animation (nicht die der Dialoge)');
  SZ.UI.neu(); await sleep(80);
  ok(!$('.inhalt').classList.contains('wechsel'), 'neu() ohne Einblenden');
});

test('UI: leer() mit Knopf rendert Hinweis und Knopf, der die Aktion auslöst', async () => {
  await appStart('#/mehr');
  let n = 0;
  const e = SZ.UI.leer('Nichts da.', { knopf: 'Anlegen', on: () => n++ });
  document.body.appendChild(e);
  try { ok(e.textContent.includes('Nichts da.')); klick(knopf('Anlegen', e)); eq(n, 1); } finally { e.remove(); }
});

test('UI: Druckseite bleibt im dunklen Theme hell', async () => {
  await appStart('#/mehr');
  SZ.UI.theme('dunkel');
  const probe = SZ.UI.el('section', { class: 'druck-seite', html: SZ.Grafik.feld({ wuerfe: [] }) });
  document.body.appendChild(probe);
  try {
    eq(getComputedStyle(probe).backgroundColor, 'rgb(255, 255, 255)');
    eq(getComputedStyle(probe.querySelector('.feld-boden')).fill, 'rgb(42, 111, 209)');
    eq(getComputedStyle(document.body).backgroundColor, 'rgb(13, 39, 71)', 'Seite selbst dunkel');
  } finally { probe.remove(); SZ.UI.theme('system'); }
});

test('Start: statischer Starthinweis im App-Container verschwindet, sobald die App zeichnet', async () => {
  document.getElementById('app').innerHTML = '<div class="start-hinweis"><p>Spielzettel wird geladen …</p></div>';
  await appStart('#/gegner');
  ok(!$('#app .start-hinweis'), 'Starthinweis steht noch');
  ok($('.kopf'), 'App ist gezeichnet');
});
