'use strict';
// Gegner: Liste, Vorbereitungsansicht mit Spielauswahl, Filtern, Werferkarte, Notizen
async function gegnerStart() {
  await appStart('#/mehr');
  localStorage.setItem('sz.von', '"Benny"');
  const g = SZ.Daten.neueMannschaft({ name: 'HSG Beispielhausen' });
  const s7 = SZ.Daten.neuerSpieler({ nummer: 7, name: 'Max' }), s9 = SZ.Daten.neuerSpieler({ nummer: 9, name: 'Nico' });
  s9.notizen.push({ von: 'Kollege', text: 'Linksdreher, wirft flach', geaendert: '2026-12-01T00:00:00.000Z' });
  g.spieler.push(s7, s9);
  await SZ.DB.speichereMannschaft(g);
  const W = (sp, o) => SZ.Daten.neuerWurf(Object.assign({ mannschaftId: g.id, spielerId: sp.id, nummer: sp.nummer, name: sp.name, pos: { x: 0.3, y: 0.6 }, ziel: { x: 0.2, y: 0.2 } }, o));
  const a1 = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimId: g.id, heimName: g.name });
  a1.ereignisse = [W(s7, { ergebnis: 'tor' }), W(s7, { ergebnis: 'gehalten', ziel: { x: 0.8, y: 0.8 } }), W(s9, { ergebnis: 'tor', wurfart: 'dreher' })];
  const a2 = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-11-26', heimId: g.id, heimName: g.name });
  a2.ereignisse = [W(s7, { ergebnis: 'tor', finte: true }), W(s7, { ergebnis: 'vorbei', ziel: { x: 1.1, y: 0.5 } }), W(s9, { ergebnis: 'geblockt', ziel: null })];
  await SZ.DB.speichereSpiel(a1); await SZ.DB.speichereSpiel(a2);
  return { g, s7, s9, a1, a2 };
}
const werferZeile = nr => $$('.werfer-zeile').find(z => z.dataset.nummer === String(nr));

test('Gegner: Liste zeigt Gegner mit 2 Analysen', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner'); await sleep(100);
  const z = $$('.gegner-zeile').find(x => x.textContent.includes('HSG Beispielhausen'));
  ok(z, 'Zeile'); ok(z.textContent.includes('2 Analysen'), z.textContent); ok(z.textContent.includes('26.11.2026'), 'letztes Datum');
});

test('Gegner: Seite zeigt Werfer sortiert nach Würfen', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  const zeilen = $$('.werfer-zeile');
  eq(zeilen.length, 2); eq(zeilen[0].dataset.nummer, '7'); eq(zeilen[1].dataset.nummer, '9');
  ok(zeilen[0].textContent.includes('4') && zeilen[0].textContent.includes('Würfe'), zeilen[0].textContent); ok(zeilen[0].textContent.includes('50 %'), 'Quote');
  ok($('.werfer-zeile svg.tor'), 'Mini-Tor');
});

test('Gegner: Spiel abwählen halbiert Würfe des Werfers', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  const chip = $$('.spielauswahl .chip').find(c => c.textContent.includes('26.11.'));
  klick(chip); await sleep(100);
  ok(werferZeile(7).querySelector('.kz-kachel').textContent.includes('2'), werferZeile(7).textContent);
  deep(SZ.DB.einstellung('gegner.' + g.id + '.spiele').length, 1);
  klick($$('.spielauswahl .chip').find(c => c.textContent.includes('26.11.'))); await sleep(100);
  ok(werferZeile(7).querySelector('.kz-kachel').textContent.includes('4'), 'wieder alle');
});

test('Gegner: Filter ergebnis=tor reduziert Punkte im Tor', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(7).querySelector('.werfer-kopf')); await sleep(100);
  const vorher = $$('.werferkarte svg.tor .punkt').length; eq(vorher, 4);
  klick($('.filter .filter-kopf')); await sleep(80);
  klick($$('.filter .chip').find(c => c.textContent.trim() === 'Tor')); await sleep(120); // Karte bleibt offen
  eq($$('.werferkarte svg.tor .punkt').length, 2);
});

test('Gegner: Werferkarte zeigt Zonenprozent-Tabelle mit 9 Zellen', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(7).querySelector('.werfer-kopf')); await sleep(100);
  const k = $('.werferkarte'); ok(k, 'Karte offen');
  eq($$('.zonen-tabelle td', k).length, 9);
  ok(k.textContent.includes('50 %'), 'ol: 2 von 4 mit Zielpunkt (vorbei zählt als daneben)');
  klick(knopf('Feld', $('.ansicht-umschalter', k))); await sleep(100); ok($('.werferkarte svg.feld'), 'Feld mit Positionen');
  ok(k.textContent.includes('Finte'), 'Finten-Anteil');
});

test('Gegner: Werfer ohne Zielpunkt zählt, Anzahl wird genannt', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(9).querySelector('.werfer-kopf')); await sleep(100);
  const k = $('.werferkarte');
  ok(k.textContent.includes('1 ohne Zielpunkt'), k.textContent); eq($$('svg.tor .punkt', k).length, 1);
});

test('Gegner: eigene Notiz speichern landet in spieler.notizen mit von', async () => {
  const { g, s7 } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(7).querySelector('.werfer-kopf')); await sleep(100);
  const ta = $('.werferkarte textarea.notiz-eigene'); ok(ta, 'Textfeld');
  ta.value = 'Wirft nach Finte oben links'; ta.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(80);
  const m = (await SZ.DB.alleMannschaften())[0];
  const n = m.spieler.find(s => s.id === s7.id).notizen;
  eq(n.length, 1); eq(n[0].von, 'Benny'); eq(n[0].text, 'Wirft nach Finte oben links'); ok(n[0].geaendert, 'geaendert');
});

test('Gegner: fremde Notiz wird angezeigt, nicht editierbar', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(9).querySelector('.werfer-kopf')); await sleep(100);
  const k = $('.werferkarte');
  const fremd = $('.notiz-fremd', k); ok(fremd, 'fremde Notiz'); ok(fremd.textContent.includes('Kollege') && fremd.textContent.includes('Linksdreher'));
  eq($$('textarea', k).length, 1, 'nur die eigene ist ein Textfeld');
});

test('Gegner: Tipp auf Punkt zeigt Details', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(7).querySelector('.werfer-kopf')); await sleep(100);
  klick($('.werferkarte svg.tor .punkt')); await sleep(50);
  ok($('.toast') && /11\.2026/.test($('.toast').textContent), 'Toast mit Datum: ' + ($('.toast') && $('.toast').textContent));
});

test('Gegner: Neuer Gegner anlegen über die Liste', async () => {
  await appStart('#/gegner');
  klick(knopf('Neuer Gegner'));
  await formAusfuellen({ name: 'TV Neuling' });
  await until(() => $$('.gegner-zeile').some(z => z.textContent.includes('TV Neuling')), 1000, 'Zeile');
  eq((await SZ.DB.alleMannschaften())[0].eigene, false);
});

test('Gegner: Filter sind zugeklappt, Kopf öffnet sie und zählt aktive Filter', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  eq($$('.filter .filter-gruppe').length, 0, 'zugeklappt');
  ok($$('.werfer-zeile').length === 2, 'Werfer sofort sichtbar');
  klick($('.filter .filter-kopf')); await sleep(100);
  ok($$('.filter .filter-gruppe').length >= 5, 'Gruppen offen');
  klick($$('.filter .chip').find(c => c.textContent.trim() === 'Tor')); await sleep(120);
  ok($('.filter .filter-kopf').textContent.includes('1 aktiv'), $('.filter .filter-kopf').textContent);
  ok(werferZeile(7).querySelector('.kz-kachel').textContent.includes('2'), 'Filter wirkt auf die Werferliste');
  klick($('.filter .filter-kopf')); await sleep(100);
  eq($$('.filter .filter-gruppe').length, 0, 'wieder zu'); ok($('.filter .filter-kopf').textContent.includes('1 aktiv'), 'Zähler bleibt');
  klick($('.filter .filter-loeschen')); await sleep(100);
  ok(!$('.filter .filter-kopf').textContent.includes('aktiv'), 'gelöscht');
});

test('Gegner: Werferzeile zeigt drei Zahlenkacheln (Würfe, Tore, Quote)', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  const k = $$('.kz-kachel', werferZeile(7)); eq(k.length, 3);
  ok(k[0].textContent.includes('4'), 'Würfe'); ok(k[1].textContent.includes('2'), 'Tore'); ok(k[2].textContent.includes('50 %'), 'Quote');
  ok(werferZeile(7).getBoundingClientRect().height >= 60, 'Zeile hoch genug');
});

test('Gegner: Werferkarte mit Umschalter Tor/Feld, Legende nur mit vorkommenden Werten', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(7).querySelector('.werfer-kopf')); await sleep(100);
  const k = $('.werferkarte');
  ok($('.ansicht-umschalter', k), 'Umschalter'); ok($('.karte-tor', k), 'Tor zuerst'); eq($('.karte-feld', k), null, 'Feld noch nicht');
  const leg = $$('.legende', k).map(l => l.textContent).join(' ');
  ok(/Tor/.test(leg) && /gehalten/i.test(leg) && /vorbei/i.test(leg), leg);
  ok(!leg.includes('Pfosten/Latte') && !leg.includes('geblockt') && !leg.includes('Dreher'), 'nur vorkommende: ' + leg);
  klick(knopf('Feld', $('.ansicht-umschalter', k))); await sleep(100);
  const k2 = $('.werferkarte');
  ok($('.karte-feld', k2), 'Feld sichtbar'); eq($('.karte-tor', k2), null, 'Tor ausgeblendet');
  ok(k2.querySelector('.ansicht-umschalter .chip.aktiv').textContent.trim() === 'Feld');
});

test('Gegner: Würfe ohne Rückennummer heißen „Ohne Nummer“, nicht „Nr. null“', async () => {
  const { g } = await gegnerStart();
  const a3 = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-12-19', heimId: g.id, heimName: g.name });
  a3.ereignisse = [SZ.Daten.neuerWurf({ mannschaftId: g.id, spielerId: null, nummer: null, name: '', pos: { x: 0.5, y: 0.5 }, ziel: { x: 0.5, y: 0.5 }, ergebnis: 'tor' })];
  await SZ.DB.speichereSpiel(a3);
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  const titel = $$('.werfer-zeile').map(x => x.querySelector('.titel').textContent);
  ok(titel.some(t => t.startsWith('Ohne Nummer')), 'Zeile „Ohne Nummer“: ' + titel.join('|'));
  ok(!$$('.werfer-zeile').some(x => x.textContent.includes('null')), 'kein „null“ sichtbar');
});
