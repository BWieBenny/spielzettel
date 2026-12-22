'use strict';
// Wurfbild-Erfassung: Oberfläche
async function analyseStart() {
  await appStart('#/mehr');
  const g = SZ.Daten.neueMannschaft({ name: 'HSG Gegner' });
  g.spieler.push(SZ.Daten.neuerSpieler({ nummer: 7, name: 'Max' }), SZ.Daten.neuerSpieler({ nummer: 9 }));
  const e = SZ.Daten.neueMannschaft({ name: 'TSV Eigene', eigene: true });
  e.spieler.push(SZ.Daten.neuerSpieler({ nummer: 1, name: 'Benny', torhueter: true }));
  await SZ.DB.speichereMannschaft(g); await SZ.DB.speichereMannschaft(e);
  const s = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimId: g.id, gastId: e.id, heimName: g.name, gastName: e.name, von: 'Benny' });
  await SZ.DB.speichereSpiel(s);
  SZ.UI.gehe('#/analyse/' + s.id); await sleep(120);
  return { g, e, s };
}
function zeiger(el, typ, rx, ry, extra = {}) {
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent(typ, Object.assign({ bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: r.left + rx * r.width, clientY: r.top + ry * r.height, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }, extra)));
}
function tipp(el, rx, ry) { zeiger(el, 'pointerdown', rx, ry); zeiger(el, 'pointerup', rx, ry); }
const nr = n => $$('.nummernleiste .nummer').find(b => b.querySelector('.n') && b.querySelector('.n').textContent.trim() === n);
const feldEl = () => $('.erfassung .feld-bereich svg');
const torEl = () => $('.erfassung .tor-bereich svg');
// Relative SVG-Koordinate für einen Tor-Zielpunkt (viewBox mit Rand)
function torRel(z) { const T = SZ.Grafik.TOR, W = T.w + 2 * T.rand, H = T.h + 2 * T.rand; const p = SZ.Grafik.torZuSvg(z); return [p.x / W, p.y / H]; }
async function wuerfe(s) { return (await SZ.DB.holeSpiel(s.id)).ereignisse; }

test('Analyse: Nummer + Feldtipp + Tortipp speichert Wurf mit ergebnis null', async () => {
  const { s } = await analyseStart();
  klick(nr('7'));
  tipp(feldEl(), 0.3, 0.6); await sleep(30);
  ok($('.erfassung .offen-markierung'), 'Wurfposition markiert');
  tipp(torEl(), ...torRel({ x: 0.2, y: 0.3 })); await sleep(80);
  const ws = await wuerfe(s);
  eq(ws.length, 1); eq(ws[0].nummer, 7); eq(ws[0].ergebnis, null);
  ok(Math.abs(ws[0].pos.x - 0.3) < 0.02 && Math.abs(ws[0].pos.y - 0.6) < 0.02, 'pos ' + JSON.stringify(ws[0].pos));
  ok(Math.abs(ws[0].ziel.x - 0.2) < 0.02 && Math.abs(ws[0].ziel.y - 0.3) < 0.02, 'ziel ' + JSON.stringify(ws[0].ziel));
  ok(ws[0].spielerId, 'spielerId gesetzt');
  ok($('.erfassung .zaehler').textContent.includes('1'), 'Zähler');
});

test('Analyse: Tortipp im Rand → ergebnis vorbei', async () => {
  const { s } = await analyseStart();
  klick(nr('9'));
  tipp(feldEl(), 0.5, 0.5); await sleep(30);
  tipp(torEl(), ...torRel({ x: 1.08, y: 0.5 })); await sleep(80);
  const ws = await wuerfe(s); eq(ws.length, 1); eq(ws[0].ergebnis, 'vorbei'); ok(ws[0].ziel.x > 1, 'ziel außerhalb');
});

test('Analyse: Tipp auf den Pfosten → alu', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  tipp(feldEl(), 0.5, 0.5); await sleep(30);
  tipp(torEl(), ...torRel({ x: 0.0, y: 0.5 })); await sleep(80);
  const ws = await wuerfe(s); eq(ws[0].ergebnis, 'alu'); eq(ws[0].alu, 'pfostenL');
});

test('Analyse: geblockt speichert ziel null und ergebnis geblockt', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  tipp(feldEl(), 0.5, 0.5); await sleep(30);
  klick(knopf('geblockt')); await sleep(80);
  const ws = await wuerfe(s); eq(ws.length, 1); eq(ws[0].ziel, null); eq(ws[0].ergebnis, 'geblockt');
});

test('Analyse: nicht erkennbar speichert ziel null ohne Ergebnis', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  tipp(feldEl(), 0.5, 0.5); await sleep(30);
  klick(knopf('nicht erkennbar')); await sleep(80);
  const ws = await wuerfe(s); eq(ws[0].ziel, null); eq(ws[0].ergebnis, null);
});

test('Analyse: Tortipp ohne Werfer speichert nichts und zeigt Toast', async () => {
  const { s } = await analyseStart();
  tipp(feldEl(), 0.5, 0.5); await sleep(30);
  tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(80);
  eq((await wuerfe(s)).length, 0); ok($('.toast') && $('.toast').textContent.includes('Werfer'), 'Toast');
});

test('Analyse: Tortipp ohne Wurfposition speichert nichts', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(80);
  eq((await wuerfe(s)).length, 0);
});

test('Analyse: 7 m setzt Position und Situation', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  klick(knopf('7 m')); await sleep(30);
  tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(80);
  const ws = await wuerfe(s); eq(ws[0].situation, '7m'); deep(ws[0].pos, { x: 0.5, y: 0.533 });
});

test('Analyse: Rückgängig entfernt letzten Wurf aus DB', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  for (let i = 0; i < 2; i++) { tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(60); }
  eq((await wuerfe(s)).length, 2);
  klick(knopf('Rückgängig')); await sleep(80);
  eq((await wuerfe(s)).length, 1);
  klick(knopf('Rückgängig')); await sleep(80);
  eq((await wuerfe(s)).length, 0);
});

test('Analyse: Leiste setzt wurfart, finte, ergebnis auf letzten Wurf', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(60);
  klick($('.optionen-kopf')); await sleep(40);
  klick($$('.optionen .chip').find(c => c.textContent.trim() === 'Sprungwurf')); await sleep(40);
  klick($$('.optionen .chip').find(c => c.textContent.trim() === 'Finte')); await sleep(40);
  klick($$('.optionen .chip').find(c => c.textContent.trim() === 'Tor')); await sleep(60);
  const w = (await wuerfe(s))[0];
  eq(w.wurfart, 'sprung'); eq(w.finte, true); eq(w.ergebnis, 'tor');
  klick($$('.optionen .chip').find(c => c.textContent.trim() === 'Sprungwurf')); await sleep(60);
  eq((await wuerfe(s))[0].wurfart, null, 'nochmal tippen hebt auf');
});

test('Analyse: Wisch über Feld erzeugt laufweg mit ≥ 2 Punkten', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  const f = feldEl();
  zeiger(f, 'pointerdown', 0.2, 0.2);
  for (let i = 1; i <= 10; i++) zeiger(f, 'pointermove', 0.2 + i * 0.03, 0.2 + i * 0.04);
  zeiger(f, 'pointerup', 0.5, 0.6); await sleep(30);
  tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(80);
  const w = (await wuerfe(s))[0];
  ok(w.laufweg.length >= 2, 'laufweg ' + w.laufweg.length);
  ok(Math.abs(w.pos.x - 0.5) < 0.02 && Math.abs(w.pos.y - 0.6) < 0.02, 'pos am Ende des Wischs');
});

test('Analyse: Plus legt neue Nummer an und wählt sie', async () => {
  const { s, g } = await analyseStart();
  klick($('.nummernleiste .nummer-neu'));
  await formAusfuellen({ nummer: 23, name: 'Neu' });
  await until(() => !!nr('23'), 1000, 'Nummer 23');
  ok(nr('23').classList.contains('aktiv'));
  eq((await SZ.DB.alleMannschaften()).find(m => m.id === g.id).spieler.length, 3);
});

test('Analyse: Umschalter wechselt werfende Mannschaft', async () => {
  const { s, e } = await analyseStart();
  klick(knopf('Werfer:')); await sleep(60);
  ok(!!nr('1'), 'Kader der anderen Mannschaft');
  klick(nr('1'));
  tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(60);
  eq((await wuerfe(s))[0].mannschaftId, e.id);
});

test('Analyse: Wurfliste zeigt Würfe, Löschen entfernt', async () => {
  const { s } = await analyseStart();
  klick($$('.nummernleiste .nummer')[0]);
  tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(60);
  klick(knopf('Liste')); await sleep(80);
  eq($$('.wurfliste .wurf-zeile').length, 1);
  klick($('.wurfliste .wurf-zeile .loeschen'));
  await dialogWahl('Löschen');
  await sleep(60);
  eq((await wuerfe(s)).length, 0);
});

test('Analyse: neueAnalyse legt Spiel an und springt zur Erfassung', async () => {
  await appStart('#/gegner');
  const g = SZ.Daten.neueMannschaft({ name: 'HSG Gegner' }); await SZ.DB.speichereMannschaft(g);
  const p = SZ.Analyse.neueAnalyse(g.id);
  await formAusfuellen({ datum: '2026-12-01', quelle: 'Video 1' }, 'Erfassung starten');
  const id = await p; ok(id, 'Spiel-ID');
  const sp = await SZ.DB.holeSpiel(id); eq(sp.art, 'analyse'); eq(sp.heimId, g.id); eq(sp.quelle, 'Video 1');
  await until(() => location.hash === '#/analyse/' + id, 1000, 'Sprung zur Erfassung');
});

test('Analyse: Werfer des letzten Wurfs lässt sich in der Leiste ändern', async () => {
  const { s, g } = await analyseStart(); const s9 = g.spieler.find(x => x.nummer === 9);
  klick(nr('7')); await sleep(20);
  tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(60);
  klick($('.optionen-kopf')); await sleep(40);
  const chip = $$('.optionen .werfer-chips .chip').find(c => c.textContent.trim().startsWith('9'));
  ok(chip, 'Werfer-Chip 9'); klick(chip); await sleep(80);
  const ws = await wuerfe(s); eq(ws[0].spielerId, s9.id); eq(ws[0].nummer, 9);
});

test('Analyse: Ergebnis-Chip „Tor“ nach Pfostentipp setzt alu zurück; Chip „Latte“ setzt alu und ergebnis', async () => {
  const { s } = await analyseStart();
  klick(nr('7')); await sleep(20);
  tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0, y: 0.5 })); await sleep(60);
  eq((await wuerfe(s))[0].alu, 'pfostenL');
  klick($('.optionen-kopf')); await sleep(40);
  klick($$('.optionen .chip').find(c => c.textContent.trim() === 'Tor')); await sleep(80);
  let w = (await wuerfe(s))[0]; eq(w.ergebnis, 'tor'); eq(w.alu, null);
  klick($$('.optionen .chip').find(c => c.textContent.trim() === 'Latte')); await sleep(80);
  w = (await wuerfe(s))[0]; eq(w.ergebnis, 'alu'); eq(w.alu, 'latte');
});

test('Analyse: Tor nimmt die volle Breite ein, geblockt/nicht erkennbar stehen in einer Reihe darunter', async () => {
  await analyseStart();
  const tor = $('.erfassung .tor-bereich'), erf = $('.erfassung');
  const tb = tor.getBoundingClientRect().width, eb = erf.getBoundingClientRect().width;
  ok(tb >= eb * 0.9, 'Tor-Breite ' + tb + ' von ' + eb);
  const reihe = $('.erfassung .tor-aktionen'); ok(reihe, 'Reihe unter dem Tor');
  ok(knopf('geblockt', reihe) && knopf('nicht erkennbar', reihe), 'beide Knöpfe in der Reihe');
  ok(reihe.getBoundingClientRect().top >= tor.getBoundingClientRect().bottom - 1, 'Reihe liegt unter dem Tor');
});

test('Analyse: Nummernkachel zählt die Würfe des Werfers, neuer Punkt poppt auf', async () => {
  const { s } = await analyseStart();
  klick(nr('7'));
  eq(nr('7').querySelector('.anz'), null, 'ohne Wurf kein Zähler');
  tipp(feldEl(), 0.5, 0.5); await sleep(20); tipp(torEl(), ...torRel({ x: 0.5, y: 0.5 })); await sleep(80);
  const anz = nr('7').querySelector('.anz'); ok(anz, 'Zähler auf der Kachel'); eq(anz.textContent.trim(), '1');
  eq(nr('9').querySelector('.anz'), null, 'andere Kachel ohne Zähler');
  const punkte = $$('.erfassung .tor-bereich .punkt'); eq(punkte.length, 1); ok(punkte[0].classList.contains('neu'), 'Aufpop-Klasse am neuen Punkt');
  klick(knopf('Rückgängig')); await sleep(80);
  eq(nr('7').querySelector('.anz'), null, 'Zähler weg nach Rückgängig');
});
