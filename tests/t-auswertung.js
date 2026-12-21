'use strict';
// Kennzahlen: Zonen, Filter, Wurfbild, Werferübersicht, Live-Auswertung
const A = () => SZ.Auswertung;
function w(o) { return SZ.Daten.neuerWurf(Object.assign({ mannschaftId: 'm', nummer: 7, pos: { x: 0.5, y: 0.6 }, ziel: { x: 0.5, y: 0.5 } }, o)); }

test('feldZone: (0.1,0.5) → LA', () => eq(A().feldZone({ x: 0.1, y: 0.5 }), 'LA'));
test('feldZone: (0.3,0.5) → RL, (0.5,0.5) → RM, (0.7,0.5) → RR, (0.9,0.5) → RA', () => {
  eq(A().feldZone({ x: 0.3, y: 0.5 }), 'RL'); eq(A().feldZone({ x: 0.5, y: 0.5 }), 'RM');
  eq(A().feldZone({ x: 0.7, y: 0.5 }), 'RR'); eq(A().feldZone({ x: 0.9, y: 0.5 }), 'RA');
});

test('torZone: (0.1,0.1) → ol', () => eq(A().torZone({ x: 0.1, y: 0.1 }), 'ol'));
test('torZone: (0.5,0.5) → mm, (0.9,0.9) → ur, (0.5,0.95) → um', () => {
  eq(A().torZone({ x: 0.5, y: 0.5 }), 'mm'); eq(A().torZone({ x: 0.9, y: 0.9 }), 'ur'); eq(A().torZone({ x: 0.5, y: 0.95 }), 'um');
});
test('torZone: (1.2,0.5) → daneben', () => eq(A().torZone({ x: 1.2, y: 0.5 }), 'daneben'));
test('torZone: null → null', () => eq(A().torZone(null), null));

test('filtereWuerfe: ergebnis [tor] liefert nur Tore', () => {
  const ws = [w({ ergebnis: 'tor' }), w({ ergebnis: 'gehalten' }), w({ ergebnis: 'tor' })];
  eq(A().filtereWuerfe(ws, { ergebnis: ['tor'] }).length, 2);
  eq(A().filtereWuerfe(ws, {}).length, 3); eq(A().filtereWuerfe(ws, { ergebnis: [] }).length, 3);
});
test('filtereWuerfe: zone, halbzeit, situation, wurfart, spielerId', () => {
  const ws = [w({ pos: { x: 0.1, y: 0.5 }, halbzeit: 1, situation: '7m', wurfart: 'sprung', spielerId: 'a' }), w({ pos: { x: 0.9, y: 0.5 }, halbzeit: 2, wurfart: 'heber', spielerId: 'b' })];
  eq(A().filtereWuerfe(ws, { zone: ['7m'] })[0].spielerId, 'a');
  eq(A().filtereWuerfe(ws, { halbzeit: [2] })[0].spielerId, 'b');
  eq(A().filtereWuerfe(ws, { situation: ['7m'] }).length, 1);
  eq(A().filtereWuerfe(ws, { wurfart: ['heber'] })[0].spielerId, 'b');
  eq(A().filtereWuerfe(ws, { spielerId: ['a'] }).length, 1);
});

test('wurfbild: 4 Würfe, 2 Tore → quote 0.5, ohneZiel 1', () => {
  const ws = [w({ ergebnis: 'tor', ziel: { x: 0.1, y: 0.1 }, wurfart: 'sprung', finte: true, wurfarm: 'links' }), w({ ergebnis: 'tor', ziel: { x: 0.9, y: 0.9 }, wurfart: 'sprung' }), w({ ergebnis: 'geblockt', ziel: null }), w({ ergebnis: 'alu', ziel: { x: 0.5, y: 0.01 }, alu: 'latte', situation: 'ueberzahl' })];
  const b = A().wurfbild(ws);
  eq(b.anzahl, 4); eq(b.tore, 2); eq(b.quote, 0.5); eq(b.ohneZiel, 1);
  eq(b.zonen.ol, 1); eq(b.zonen.ur, 1); eq(b.zonen.om, 1); eq(b.zonen.daneben, 0);
  eq(b.zonenProzent.ol, 33); // 1 von 3 Würfen mit Zielpunkt
  eq(b.wurfarten.sprung, 2); eq(b.finten, 1); eq(b.situationen.ueberzahl, 1);
  eq(b.arm.links, 1); eq(b.arm.unbekannt, 3); eq(b.alu, 1);
});
test('wurfbild: leer → quote 0', () => {
  const b = A().wurfbild([]); eq(b.anzahl, 0); eq(b.quote, 0); eq(b.zonenProzent.mm, 0);
});

test('werferUebersicht: gruppiert zwei Würfe derselben Nummer ohne spielerId', () => {
  const s1 = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-01-01' });
  s1.ereignisse = [w({ nummer: 7, name: 'Max', ergebnis: 'tor' }), w({ nummer: 7, name: 'Max' }), w({ nummer: 9, spielerId: 'neun' }), w({ mannschaftId: 'andere', nummer: 1 })];
  const s2 = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-01-08' });
  s2.ereignisse = [w({ nummer: 9, spielerId: 'neun' }), w({ nummer: 9, spielerId: 'neun' })];
  const u = A().werferUebersicht([s1, s2], 'm', {});
  eq(u.length, 2); eq(u[0].spielerId, 'neun'); eq(u[0].bild.anzahl, 3);
  eq(u[1].nummer, 7); eq(u[1].name, 'Max'); eq(u[1].bild.anzahl, 2); eq(u[1].bild.tore, 1); eq(u[1].wuerfe.length, 2);
});
test('werferUebersicht: Filter greift vor der Gruppierung', () => {
  const s1 = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-01-01' });
  s1.ereignisse = [w({ nummer: 7, ergebnis: 'tor' }), w({ nummer: 7, ergebnis: 'gehalten' })];
  eq(A().werferUebersicht([s1], 'm', { ergebnis: ['tor'] })[0].bild.anzahl, 1);
});

test('liveAuswertung: Spielstand aus Ereignissen, Torhüterquote, verlauf hat je Tor/Gegentor einen Punkt', () => {
  const m = SZ.Daten.neueMannschaft({ name: 'TSV', eigene: true });
  const tw = SZ.Daten.neuerSpieler({ nummer: 1, name: 'Benny', torhueter: true });
  const fs = SZ.Daten.neuerSpieler({ nummer: 9, name: 'Tim' });
  m.spieler.push(tw, fs);
  const s = SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01', heimId: m.id, heimName: 'TSV', gastName: 'HSG' });
  s.kader = [tw.id, fs.id];
  const L = (o) => SZ.Daten.neuesLiveEreignis(Object.assign({ halbzeit: 1, minute: 5, sekunde: 0 }, o));
  s.ereignisse = [
    L({ art: 'wechsel', spielerId: tw.id, minute: 0 }),
    L({ art: 'wurf', spielerId: fs.id, ergebnis: 'tor', position: 'aussen', minute: 3 }),
    L({ art: 'wurf', spielerId: fs.id, ergebnis: 'gehalten', position: 'aussen', minute: 7 }),
    L({ art: 'wurf', spielerId: fs.id, ergebnis: 'vorbei', position: 'rueckraum', minute: 9 }),
    L({ art: 'fehler', spielerId: fs.id, minute: 10 }),
    L({ art: 'zeitstrafe', spielerId: fs.id, minute: 11 }),
    L({ art: 'gelb', spielerId: fs.id, minute: 12 }),
    L({ art: 'parade', spielerId: tw.id, position: 'kreis', minute: 13 }),
    L({ art: 'parade', spielerId: tw.id, position: '7m', minute: 14 }),
    L({ art: 'gegentor', spielerId: tw.id, position: 'kreis', minute: 15 }),
    L({ art: 'parade', spielerId: tw.id, minute: 16 })
  ];
  const r = A().liveAuswertung(s, m);
  eq(r.gesamt.tore, 1); eq(r.gesamt.gegentore, 1); eq(r.gesamt.wuerfe, 3); eq(r.gesamt.fehler, 1);
  eq(Math.round(r.gesamt.quote * 100), 33);
  const sp = r.spieler.find(x => x.spielerId === fs.id);
  eq(sp.wuerfe, 3); eq(sp.tore, 1); eq(sp.fehler, 1); eq(sp.zeitstrafen, 1); eq(sp.gelb, 1); eq(sp.rot, 0);
  eq(sp.jePosition.aussen.wuerfe, 2); eq(sp.jePosition.aussen.tore, 1);
  const t = r.torhueter.find(x => x.spielerId === tw.id);
  eq(t.paraden, 3); eq(t.gegentore, 1); eq(t.quote, 0.75); eq(t.jePosition.kreis.paraden, 1); eq(t.jePosition.kreis.gegentore, 1);
  eq(r.verlauf.length, 2); deep(r.verlauf[0], { minute: 3, eigene: 1, gegner: 0 }); deep(r.verlauf[1], { minute: 15, eigene: 1, gegner: 1 });
  eq(r.spieler.some(x => x.spielerId === tw.id), false, 'Torhüter nicht bei Feldspielern');
});
test('liveAuswertung: Minute über zweite Halbzeit zählt weiter (30 + minute)', () => {
  const m = SZ.Daten.neueMannschaft({ name: 'TSV', eigene: true });
  const s = SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01', heimId: m.id });
  s.ereignisse = [SZ.Daten.neuesLiveEreignis({ art: 'gegentor', halbzeit: 2, minute: 4, sekunde: 0 })];
  deep(SZ.Auswertung.liveAuswertung(s, m).verlauf[0], { minute: 34, eigene: 0, gegner: 1 });
});

// Feldgeometrie nach Ruling: y 0 = 15 m vor dem Tor, Pfosten bei x 0,425 / 0,575
test('feldZone: 7-m-Marke (0.5, 0.533) → 7m, Situation 7m zählt überall als 7m', () => {
  eq(A().feldZone({ x: 0.5, y: 0.533 }), '7m');
  eq(A().feldZone({ x: 0.3, y: 0.5 }, '7m'), '7m');
});
test('feldZone: Kreis = höchstens 7 m vom näheren Pfosten', () => {
  eq(A().feldZone({ x: 0.5, y: 0.62 }), 'KM', '6-m-Linie Mitte');
  eq(A().feldZone({ x: 0.5, y: 0.9 }), 'KM');
  eq(A().feldZone({ x: 0.3, y: 0.62 }), 'KM', 'halblinks am Kreis');
  eq(A().feldZone({ x: 0.3, y: 0.5 }), 'RL', '7,5 m vor dem Tor ist Rückraum');
  eq(A().feldZone({ x: 0.5, y: 0.5 }), 'RM');
});
test('feldZone: Außen bleibt Außen, auch nah an der Torlinie', () => {
  eq(A().feldZone({ x: 0.06, y: 0.9 }), 'LA'); eq(A().feldZone({ x: 0.95, y: 0.97 }), 'RA');
});
test('feldZone: ZONEN dokumentiert Kreisradius 7 m und 7-m-Fenster', () => {
  ok(A().ZONEN.kreisMeter === 7, 'kreisMeter'); ok(A().ZONEN.siebenM.y[0] < 0.533 && A().ZONEN.siebenM.y[1] > 0.533, '7-m-Fenster');
});
test('filtereWuerfe: zone 7m greift über die Situation', () => {
  const w7 = { pos: { x: 0.5, y: 0.533 }, situation: null }, wS = { pos: { x: 0.2, y: 0.5 }, situation: '7m' }, wR = { pos: { x: 0.5, y: 0.45 }, situation: null };
  eq(A().filtereWuerfe([w7, wS, wR], { zone: ['7m'] }).length, 2);
});
