'use strict';
// Live: Erfassungsbildschirm und Auswertung
async function liveStart() {
  await appStart('#/live');
  const e = SZ.Daten.neueMannschaft({ name: 'TSV Eigene', eigene: true });
  const tw1 = SZ.Daten.neuerSpieler({ nummer: 1, name: 'Benny', torhueter: true }), tw2 = SZ.Daten.neuerSpieler({ nummer: 12, name: 'Jonas', torhueter: true });
  const f5 = SZ.Daten.neuerSpieler({ nummer: 5, name: 'Lukas' }), f9 = SZ.Daten.neuerSpieler({ nummer: 9, name: 'Tim' }), f22 = SZ.Daten.neuerSpieler({ nummer: 22, name: 'Nicht dabei' });
  e.spieler.push(tw1, tw2, f5, f9, f22);
  await SZ.DB.speichereMannschaft(e);
  const s = SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-12-05', heimId: e.id, heimName: e.name, gastName: 'HSG Gast' });
  s.kader = [tw1.id, tw2.id, f5.id, f9.id];
  s.ereignisse = [SZ.Daten.neuesLiveEreignis({ art: 'wechsel', spielerId: tw1.id, halbzeit: 1, minute: 0, sekunde: 0 })];
  await SZ.DB.speichereSpiel(s);
  SZ.UI.gehe('#/live/' + s.id); await sleep(120);
  return { e, tw1, tw2, f5, f9, s };
}
const kachel = nr => $$('.spieler-raster .kachel').find(k => k.dataset.nummer === String(nr));
async function ereignisse(s) { return (await SZ.DB.holeSpiel(s.id)).ereignisse; }

test('Live: Spielerkachel → Tor erhöht Spielstand und Zähler', async () => {
  const { s } = await liveStart();
  eq($$('.spieler-raster .kachel').length, 2, 'nur Feldspieler des Kaders');
  klick(kachel(9)); await sleep(40);
  ok($('.aktionsleiste'), 'Aktionsleiste offen'); ok($('.aktionsleiste').textContent.includes('Tim'));
  klick(knopf('Tor', $('.aktionsleiste'))); await sleep(80);
  ok($('.spielstand').textContent.includes('1:0'), $('.spielstand').textContent);
  ok(kachel(9).textContent.includes('1/1'), kachel(9).textContent);
  const ev = await ereignisse(s); eq(ev.length, 2); eq(ev[1].art, 'wurf'); eq(ev[1].ergebnis, 'tor');
});

test('Live: Wurf dann Positionschip setzt position; Chips verschwinden nach 3 s', async () => {
  const { s } = await liveStart();
  klick(kachel(5)); await sleep(40);
  klick(knopf('gehalten', $('.aktionsleiste'))); await sleep(60);
  ok($('.positionschips'), 'Chips sichtbar');
  klick($$('.positionschips .chip').find(c => c.textContent.trim() === 'Außen')); await sleep(80);
  eq((await ereignisse(s))[1].position, 'aussen');
  await until(() => !$('.positionschips'), 4000, 'Chips weg');
});

test('Live: Parade dann Positionschip setzt position', async () => {
  const { s, tw1 } = await liveStart();
  klick(knopf('Parade')); await sleep(60);
  klick($$('.positionschips .chip').find(c => c.textContent.trim() === '7 m')); await sleep(80);
  const ev = await ereignisse(s); eq(ev[1].art, 'parade'); eq(ev[1].spielerId, tw1.id); eq(ev[1].position, '7m');
});

test('Live: Gegentor erhöht Gegnerstand', async () => {
  await liveStart();
  klick(knopf('Gegentor')); await sleep(80);
  ok($('.spielstand').textContent.includes('0:1'), $('.spielstand').textContent);
});

test('Live: Torwartwechsel', async () => {
  const { s, tw2 } = await liveStart();
  klick(knopf('Wechsel'));
  await dialogWahl('Jonas');
  await sleep(60);
  ok($('.torhueter-block').textContent.includes('Jonas'));
  klick(knopf('Parade')); await sleep(80);
  const ev = await ereignisse(s); eq(ev[ev.length - 1].spielerId, tw2.id);
});

test('Live: Fehler, 2 min, gelb, rot zählen auf der Kachel', async () => {
  const { s } = await liveStart();
  for (const t of ['Fehler', '2 min', 'gelb']) { klick(kachel(5)); await sleep(30); klick(knopf(t, $('.aktionsleiste'))); await sleep(60); }
  const k = kachel(5); ok(k.textContent.includes('F 1'), k.textContent); ok(k.textContent.includes('2′'), k.textContent);
  const ev = await ereignisse(s); deep(ev.slice(1).map(e => e.art), ['fehler', 'zeitstrafe', 'gelb']);
});

test('Live: Rückgängig entfernt letztes Ereignis aus DB und stellt Stand zurück', async () => {
  const { s } = await liveStart();
  klick(knopf('Gegentor')); await sleep(80);
  klick(knopf('Rückgängig')); await sleep(80);
  eq((await ereignisse(s)).length, 1); ok($('.spielstand').textContent.includes('0:0'));
});

test('Live: Uhr Start/Pause und Halbzeit', async () => {
  const { s } = await liveStart();
  klick(knopf('Start')); await sleep(1200);
  ok(/00:0[1-9]/.test($('.uhr').textContent), $('.uhr').textContent);
  klick(knopf('Pause')); await sleep(60);
  ok((await SZ.DB.holeSpiel(s.id)).uhr.laeuft === false);
  klick(knopf('2. Halbzeit'));
  await dialogWahl('Ja');
  await sleep(80);
  ok($('.halbzeit-anzeige').textContent.includes('2.'), $('.halbzeit-anzeige').textContent);
  const ev = await ereignisse(s); eq(ev[ev.length - 1].art, 'halbzeit');
});

test('Live: Ereignisliste zeigt Einträge, Löschen entfernt', async () => {
  const { s } = await liveStart();
  klick(knopf('Gegentor')); await sleep(80);
  klick(knopf('Ereignisse')); await sleep(80);
  const z = $$('.ereignisliste .ereignis-zeile'); ok(z.length >= 1, 'Zeilen');
  klick(z[0].querySelector('.loeschen'));
  await dialogWahl('Löschen');
  await sleep(80);
  eq((await ereignisse(s)).length, 1);
});

test('Live: Auswertung zeigt Torhüterquote und Verlauf', async () => {
  const { s, f9 } = await liveStart();
  klick(knopf('Parade')); await sleep(60); klick(knopf('Parade')); await sleep(60); klick(knopf('Gegentor')); await sleep(60);
  klick(kachel(9)); await sleep(30); klick(knopf('Tor', $('.aktionsleiste'))); await sleep(80);
  klick(knopf('Fertig')); await until(() => location.hash.endsWith('/auswertung'), 1000, 'Auswertung');
  await sleep(100);
  const t = $('.auswertung-torhueter'); ok(t && t.textContent.includes('Benny') && t.textContent.includes('67 %'), t && t.textContent);
  const f = $('.auswertung-spieler'); ok(f && f.textContent.includes('Tim') && f.textContent.includes('100 %'), f && f.textContent);
  ok($('.auswertung svg.verlauf'), 'Verlauf');
  ok($('.auswertung').textContent.includes('1:1'), 'Endstand');
});

test('Live: neuesSpiel legt Spiel an, Kader ankreuzen, Torhüter wählen', async () => {
  await appStart('#/live');
  const e = SZ.Daten.neueMannschaft({ name: 'TSV Eigene', eigene: true });
  e.spieler.push(SZ.Daten.neuerSpieler({ nummer: 1, name: 'Benny', torhueter: true }), SZ.Daten.neuerSpieler({ nummer: 5, name: 'Lukas' }), SZ.Daten.neuerSpieler({ nummer: 9, name: 'Tim' }));
  await SZ.DB.speichereMannschaft(e);
  SZ.UI.neu(); await sleep(80);
  klick(knopf('Neues Spiel'));
  await formAusfuellen({ gegner: 'HSG Gast', datum: '2026-12-05' }, 'Weiter');
  await until(() => $('.kaderwahl'), 1000, 'Kaderwahl');
  klick($$('.kaderwahl .kachel').find(k => k.dataset.nummer === '9')); await sleep(30); // Tim abwählen
  klick(knopf('Spiel starten'));
  await until(() => /^#\/live\/[^/]+$/.test(location.hash), 1500, 'Erfassung');
  const sp = (await SZ.DB.alleSpiele())[0];
  eq(sp.art, 'live'); eq(sp.gastName, 'HSG Gast'); eq(sp.kader.length, 2); eq(sp.ereignisse[0].art, 'wechsel');
});

test('Live: ohne eigene Mannschaft Hinweis statt Formular', async () => {
  await appStart('#/live');
  klick(knopf('Neues Spiel')); await sleep(80);
  ok($('.toast') || $('.dialog'), 'Hinweis'); eq((await SZ.DB.alleSpiele()).length, 0);
});

test('Live: Übersicht listet Live-Spiele mit Stand', async () => {
  const { s } = await liveStart();
  klick(knopf('Gegentor')); await sleep(60);
  SZ.UI.gehe('#/live'); await sleep(100);
  const z = $$('.live-zeile'); eq(z.length, 1); ok(z[0].textContent.includes('0:1'), z[0].textContent);
});

test('Live: Fertig pausiert die Uhr', async () => {
  const { s } = await liveStart();
  klick(knopf('Start')); await sleep(300);
  klick(knopf('Fertig')); await until(() => location.hash.endsWith('/auswertung'), 1000, 'Auswertung');
  await sleep(50);
  eq((await SZ.DB.holeSpiel(s.id)).uhr.laeuft, false);
});

test('Live: Raster hat drei Spalten (Handybreite), Kacheln mindestens 84 px hoch', async () => {
  await liveStart();
  const cols = getComputedStyle($('.spieler-raster')).gridTemplateColumns.trim().split(/\s+/).length;
  ok(window.innerWidth >= 640 ? cols >= 3 : cols === 3, 'Spalten ' + cols + ' bei ' + window.innerWidth + ' px');
  ok(kachel(5).getBoundingClientRect().width >= 100, 'Kachelbreite ' + kachel(5).getBoundingClientRect().width);
  ok(kachel(5).getBoundingClientRect().height >= 84, 'Höhe ' + kachel(5).getBoundingClientRect().height);
  ok(knopf('Parade').getBoundingClientRect().height >= 52, 'Parade groß: ' + knopf('Parade').getBoundingClientRect().height);
});

test('Live: Zuletzt-Zeile zeigt die letzte Aktion; Ändern wechselt das Ergebnis und korrigiert den Stand', async () => {
  const { s } = await liveStart();
  eq($('.zuletzt'), null, 'ohne Ereignis keine Zeile');
  klick(kachel(9)); await sleep(30); klick(knopf('Tor', $('.aktionsleiste'))); await sleep(80);
  const z = $('.zuletzt'); ok(z, 'Zuletzt-Zeile'); ok(z.textContent.includes('Tor') && z.textContent.includes('Tim'), z.textContent);
  klick(knopf('Ändern', z)); await sleep(60);
  const d = $$('.dialog').pop(); ok(d, 'Dialog');
  klick($$('.chip', d).find(c => c.textContent.trim() === 'gehalten')); await sleep(120);
  ok($('.spielstand').textContent.includes('0:0'), $('.spielstand').textContent);
  const ev = await ereignisse(s); eq(ev[ev.length - 1].ergebnis, 'gehalten');
  ok(kachel(9).textContent.includes('0/1'), kachel(9).textContent);
  eq($('.dialog'), null, 'Dialog zu');
});

test('Live: Ereignisliste bietet Ändern (Position) und Löschen', async () => {
  const { s } = await liveStart();
  klick(knopf('Parade')); await sleep(80);
  klick(knopf('Ereignisse')); await sleep(80);
  const z = $$('.ereignisliste .ereignis-zeile'); ok(z.length >= 1, 'Zeilen');
  klick(knopf('Ändern', z[0])); await sleep(60);
  const d = $$('.dialog').pop(); ok(d && d !== $('.ereignisliste'), 'Änderungsdialog');
  klick($$('.chip', d).find(c => c.textContent.trim() === 'Kreis')); await sleep(120);
  const ev = await ereignisse(s); eq(ev[ev.length - 1].position, 'kreis');
});

test('Live: Neues Spiel auswärts mit Im-Tor-Wahl in der Kaderwahl', async () => {
  await appStart('#/live');
  const e = SZ.Daten.neueMannschaft({ name: 'TSV Eigene', eigene: true });
  const tw1 = SZ.Daten.neuerSpieler({ nummer: 1, name: 'Benny', torhueter: true }), tw2 = SZ.Daten.neuerSpieler({ nummer: 12, name: 'Jonas', torhueter: true });
  e.spieler.push(tw1, tw2, SZ.Daten.neuerSpieler({ nummer: 5, name: 'Lukas' }));
  await SZ.DB.speichereMannschaft(e);
  SZ.UI.neu(); await sleep(80);
  klick(knopf('Neues Spiel'));
  await formAusfuellen({ gegner: 'HSG Gast', datum: '2026-12-05', heimspiel: false }, 'Weiter');
  await until(() => $('.kaderwahl'), 1000, 'Kaderwahl');
  const chips = $$('.kaderwahl .im-tor-wahl .chip'); eq(chips.length, 2, 'ein Chip je gewähltem Torhüter');
  klick(chips.find(c => c.textContent.includes('12'))); await sleep(40);
  ok($$('.kaderwahl .kachel').find(k => k.dataset.nummer === '12').classList.contains('im-tor'), 'Nr. 12 im Tor');
  klick(knopf('Spiel starten'));
  await until(() => /^#\/live\/[^/]+$/.test(location.hash), 1500, 'Erfassung');
  await sleep(80);
  const sp = (await SZ.DB.alleSpiele())[0];
  eq(sp.ort, 'auswaerts'); eq(sp.ereignisse[0].spielerId, tw2.id);
  ok($('.live-kopf .namen').textContent.trim().startsWith('HSG Gast'), 'auswärts steht der Gegner zuerst: ' + $('.live-kopf .namen').textContent);
});

test('Live: Ändern aus der Ereignisliste – Schließen führt zur Liste zurück', async () => {
  await liveStart();
  klick(knopf('Gegentor')); await sleep(80);
  klick(knopf('Ereignisse')); await sleep(80);
  klick(knopf('Ändern', $$('.ereignisliste .ereignis-zeile')[0])); await sleep(60);
  klick(knopf('Schließen', $$('.dialog').pop())); await sleep(80);
  ok($('.ereignisliste'), 'Liste wieder offen');
});

test('Live: Löschen über Zuletzt → Ändern versteckt die Positionschips', async () => {
  await liveStart();
  klick(kachel(9)); await sleep(30); klick(knopf('Tor', $('.aktionsleiste'))); await sleep(80);
  ok($('.positionschips'), 'Chips offen');
  klick(knopf('Ändern', $('.zuletzt'))); await sleep(60);
  klick(knopf('Löschen', $$('.dialog').pop()));
  await dialogWahl('Löschen'); await sleep(80);
  eq($('.positionschips'), null, 'Chips weg'); eq($('.zuletzt'), null, 'Zuletzt weg');
});

test('Live: Aktionsleiste klebt am unteren Rand (sticky)', async () => {
  await liveStart();
  eq(getComputedStyle($('.aktions-platz')).position, 'sticky');
});

test('Spiele: Auswärtsspiel steht als „Gegner – Eigene“', async () => {
  await appStart('#/spiele');
  const e = SZ.Daten.neueMannschaft({ name: 'TSV Eigene', eigene: true }); await SZ.DB.speichereMannschaft(e);
  const s = SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-12-05', heimId: e.id, heimName: e.name, gastName: 'HSG Gast' }); s.ort = 'auswaerts';
  await SZ.DB.speichereSpiel(s);
  SZ.UI.neu(); await sleep(120);
  const z = $('.spiel-zeile'); ok(z, 'Zeile');
  ok(z.textContent.includes('HSG Gast – TSV Eigene'), z.textContent);
});

test('Analyse: Werfer-Chip in der Leiste aktualisiert die Wurfzahl der Nummernkacheln', async () => {
  await analyseStart();
  klick(nr('7')); tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(60);
  klick($('.optionen-kopf')); await sleep(40);
  klick($$('.optionen .werfer-chips .chip').find(c => c.textContent.trim().startsWith('9'))); await sleep(80);
  eq(nr('7').querySelector('.anz'), null, '7 ohne Zähler'); ok(nr('9').querySelector('.anz'), '9 mit Zähler'); eq(nr('9').querySelector('.anz').textContent.trim(), '1');
});

test('Analyse: Nummernleiste behält die Scrollposition nach Antippen und Wurf', async () => {
  const { g } = await analyseStart();
  for (let i = 10; i < 26; i++) g.spieler.push(SZ.Daten.neuerSpieler({ nummer: i }));
  await SZ.DB.speichereMannschaft(g);
  SZ.UI.neu(); await sleep(150);
  const leiste = $('.nummernleiste'); ok(leiste.scrollWidth > leiste.clientWidth + 100, 'Leiste läuft über: ' + leiste.scrollWidth + '/' + leiste.clientWidth);
  leiste.scrollLeft = 150; await sleep(30);
  klick(nr('25')); await sleep(40);
  ok(Math.abs($('.nummernleiste').scrollLeft - 150) < 5, 'nach Antippen ' + $('.nummernleiste').scrollLeft);
  tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(100);
  ok(Math.abs($('.nummernleiste').scrollLeft - 150) < 5, 'nach Wurf ' + $('.nummernleiste').scrollLeft);
});

test('Gegner: Tipp neben einen Wurfpunkt in der Feldansicht zeigt trotzdem Details', async () => {
  const { g } = await gegnerStart();
  SZ.UI.gehe('#/gegner/' + g.id); await sleep(120);
  klick(werferZeile(7).querySelector('.werfer-kopf')); await sleep(100);
  klick(knopf('Feld', $('.ansicht-umschalter'))); await sleep(100);
  const svg = $('.werferkarte svg.feld'); const w = svg.querySelector('.wurf'); ok(w, 'Wurfpunkt');
  const r = w.getBoundingClientRect();
  svg.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 2 + 10, clientY: r.top + r.height / 2 + 8 }));
  await sleep(50);
  ok($('.toast') && /11\.2026/.test($('.toast').textContent), 'Toast: ' + ($('.toast') && $('.toast').textContent));
});
