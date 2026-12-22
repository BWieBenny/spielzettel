'use strict';
// Dateiformat v1: Prüfen, Export, Import-Plan, Import anwenden
const D2 = () => SZ.Daten;
let __beispiel = null;
async function beispiel() {
  if (!__beispiel) __beispiel = await (await fetch('../docs/beispiel.spielzettel.json')).json();
  return JSON.parse(JSON.stringify(__beispiel));
}
function leer() { return { mannschaften: [], spiele: [] }; }
// Hilfe: Datenbank mit vorhandenem Gegner „HSG Beispielhausen“ und Spieler 7 Müller
function mitGegner(name = 'HSG Beispielhausen', spielerName = 'Müller') {
  const m = D2().neueMannschaft({ name });
  m.spieler.push(D2().neuerSpieler({ nummer: 7, name: spielerName }));
  return { mannschaften: [m], spiele: [] };
}
function alleNeu(plan) {
  const e = { spiele: {}, mannschaften: {} };
  for (const s of plan.spiele) e.spiele[s.spiel.id] = s.status === 'vorhanden' ? 'kopie' : 'neu';
  for (const m of plan.mannschaften) e.mannschaften[m.dateiMannschaft.id] = m.zuordnung === 'gefunden' ? m.kandidaten[0].id : 'neu';
  return e;
}

test('pruefeDatei: Beispiel ist gültig', async () => {
  const r = D2().pruefeDatei(await beispiel());
  deep(r.fehler, []); eq(r.ok, true);
});
test('pruefeDatei: fremdes format → Fehler „Unbekanntes Format“', async () => {
  const d = await beispiel(); d.format = 'anders';
  const r = D2().pruefeDatei(d);
  eq(r.ok, false); ok(r.fehler.some(f => f.includes('Unbekanntes Format')), r.fehler.join('|'));
});
test('pruefeDatei: version 2 → Fehler nennt Version', async () => {
  const d = await beispiel(); d.version = 2;
  const r = D2().pruefeDatei(d);
  eq(r.ok, false); ok(r.fehler.some(f => f.includes('Version 2')), r.fehler.join('|'));
});
test('pruefeDatei: ziel.x als Text → Fehler nennt „Spiel 1, Wurf 1“', async () => {
  const d = await beispiel(); d.spiele[0].ereignisse[0].ziel.x = 'links';
  const r = D2().pruefeDatei(d);
  eq(r.ok, false); ok(r.fehler.some(f => f.includes('Spiel 1, Wurf 1') && f.includes('ziel.x')), r.fehler.join('|'));
});
test('pruefeDatei: wurfart xyz → Fehler', async () => {
  const d = await beispiel(); d.spiele[0].ereignisse[1].wurfart = 'xyz';
  const r = D2().pruefeDatei(d);
  eq(r.ok, false); ok(r.fehler.some(f => f.includes('Wurf 2') && f.includes('wurfart')), r.fehler.join('|'));
});
test('pruefeDatei: kein Objekt → Fehler', () => {
  eq(D2().pruefeDatei(null).ok, false); eq(D2().pruefeDatei('x').ok, false);
});
test('pruefeDatei: Wurf ohne pos → Fehler nennt pos', async () => {
  const d = await beispiel(); delete d.spiele[0].ereignisse[2].pos;
  const r = D2().pruefeDatei(d);
  ok(r.fehler.some(f => f.includes('Wurf 3') && f.includes('pos')), r.fehler.join('|'));
});
test('pruefeDatei: Live-Ereignis mit unbekannter art → Fehler', async () => {
  const d = await beispiel();
  d.spiele.push({ art: 'live', datum: '2026-12-01', heimName: 'A', gastName: 'B', ereignisse: [{ typ: 'live', art: 'tanz', halbzeit: 1, minute: 3, sekunde: 0 }] });
  const r = D2().pruefeDatei(d);
  ok(r.fehler.some(f => f.includes('Spiel 2, Ereignis 1') && f.includes('art')), r.fehler.join('|'));
});

test('exportiere/pruefeDatei: Rundlauf gültig', async () => {
  const d = await beispiel();
  const plan = D2().planeImport(leer(), d);
  const erg = D2().wendeImportAn(leer(), d, alleNeu(plan));
  const out = D2().exportiere({ mannschaften: erg.mannschaften, spiele: erg.spiele, von: 'Benny' });
  eq(out.format, 'spielzettel'); eq(out.version, 1); eq(out.von, 'Benny'); eq(out.sicherung, false); ok(out.exportiert, 'exportiert');
  deep(D2().pruefeDatei(JSON.parse(JSON.stringify(out))).fehler, []);
});
test('exportiere: nur beteiligte Mannschaften, bei Sicherung alle', async () => {
  const d = await beispiel();
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  erg.mannschaften.push(D2().neueMannschaft({ name: 'Unbeteiligt' }));
  eq(D2().exportiere({ mannschaften: erg.mannschaften, spiele: erg.spiele, von: 'B' }).mannschaften.length, 2);
  const s = D2().exportiere({ mannschaften: erg.mannschaften, spiele: erg.spiele, von: 'B', sicherung: true });
  eq(s.mannschaften.length, 3); eq(s.sicherung, true);
});

test('planeImport: leere Datenbank → alles neu, Mannschaft neu', async () => {
  const p = D2().planeImport(leer(), await beispiel());
  eq(p.spiele.length, 1); eq(p.spiele[0].status, 'neu');
  eq(p.mannschaften.length, 2); ok(p.mannschaften.every(m => m.zuordnung === 'neu'));
});
test('planeImport: Mannschaft „hsg beispielhausen“ vorhanden → gefunden', async () => {
  const lokal = mitGegner('hsg   beispielhausen');
  const p = D2().planeImport(lokal, await beispiel());
  const m = p.mannschaften.find(x => x.dateiMannschaft.name === 'HSG Beispielhausen');
  eq(m.zuordnung, 'gefunden'); eq(m.kandidaten[0].id, lokal.mannschaften[0].id);
});
test('planeImport: zwei Mannschaften gleichen Namens → unklar mit 2 Kandidaten', async () => {
  const lokal = mitGegner(); lokal.mannschaften.push(D2().neueMannschaft({ name: 'HSG Beispielhausen' }));
  const p = D2().planeImport(lokal, await beispiel());
  const m = p.mannschaften.find(x => x.dateiMannschaft.name === 'HSG Beispielhausen');
  eq(m.zuordnung, 'unklar'); eq(m.kandidaten.length, 2);
});
test('planeImport: Mannschaft ohne Namen → unklar, Kandidaten gleicher Art', async () => {
  const lokal = mitGegner(); lokal.mannschaften.push(D2().neueMannschaft({ name: 'Eigene', eigene: true }));
  const d = await beispiel(); d.mannschaften[0].name = '';
  const p = D2().planeImport(lokal, d);
  eq(p.mannschaften[0].zuordnung, 'unklar'); eq(p.mannschaften[0].kandidaten.length, 1);
});
test('planeImport: gleiche Spiel-ID → vorhanden', async () => {
  const d = await beispiel();
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  const out = D2().exportiere({ mannschaften: erg.mannschaften, spiele: erg.spiele, von: 'B' });
  const p = D2().planeImport(erg, JSON.parse(JSON.stringify(out)));
  eq(p.spiele[0].status, 'vorhanden');
});

test('wendeImportAn: Spieler Nr. 7 ohne Name wird lokalem „7 Müller“ zugeordnet, Spieleranzahl bleibt', async () => {
  const lokal = mitGegner(); const d = await beispiel(); d.mannschaften[0].spieler[0].name = ''; d.spiele[0].ereignisse.forEach(e => { if (e.nummer === 7) e.name = ''; });
  const erg = D2().wendeImportAn(lokal, d, alleNeu(D2().planeImport(lokal, d)));
  const m = erg.mannschaften.find(x => x.name === 'HSG Beispielhausen');
  eq(m.spieler.filter(s => s.nummer === 7).length, 1);
  eq(m.spieler.length, 3);
  const w = erg.spiele[0].ereignisse[0];
  eq(w.spielerId, lokal.mannschaften[0].spieler[0].id);
  eq(erg.bericht.spielerZugeordnet, 1); eq(erg.bericht.spielerNeu, 3); // Nr. 9 und 14 (HSG) sowie Nr. 1 (TSV)
});
test('wendeImportAn: leere Felder werden aufgefüllt, lokale bleiben', async () => {
  const lokal = mitGegner('HSG Beispielhausen', ''); lokal.mannschaften[0].spieler[0].position = 'RM';
  const d = await beispiel();
  const erg = D2().wendeImportAn(lokal, d, alleNeu(D2().planeImport(lokal, d)));
  const s = erg.mannschaften[0].spieler.find(x => x.nummer === 7);
  eq(s.name, 'Max Mustermann'); eq(s.position, 'RM'); eq(s.wurfarm, 'rechts');
});
test('wendeImportAn: Nr. 7 Schulz neben 7 Müller → zweiter Spieler', async () => {
  const lokal = mitGegner('HSG Beispielhausen', 'Schulz');
  const d = await beispiel();
  const erg = D2().wendeImportAn(lokal, d, alleNeu(D2().planeImport(lokal, d)));
  eq(erg.mannschaften[0].spieler.filter(s => s.nummer === 7).length, 2);
});
test('wendeImportAn: kopie → neue ID, Notiz beginnt mit (Kopie), Spieleranzahl unverändert', async () => {
  const d = await beispiel();
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  const out = JSON.parse(JSON.stringify(D2().exportiere({ mannschaften: erg.mannschaften, spiele: erg.spiele, von: 'B' })));
  const p2 = D2().planeImport(erg, out);
  const erg2 = D2().wendeImportAn(erg, out, alleNeu(p2));
  eq(erg2.spiele.length, 2);
  ok(erg2.spiele[1].id !== erg2.spiele[0].id, 'neue ID');
  ok(erg2.spiele[1].notiz.startsWith('(Kopie) '), erg2.spiele[1].notiz);
  eq(erg2.mannschaften[0].spieler.length, 3); eq(erg2.bericht.kopiert, 1);
});
test('wendeImportAn: ersetzen → gleiche ID, ein Spiel, Ereignisse aus Datei', async () => {
  const d = await beispiel();
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  const out = JSON.parse(JSON.stringify(D2().exportiere({ mannschaften: erg.mannschaften, spiele: erg.spiele, von: 'B' })));
  out.spiele[0].ereignisse.pop();
  const e = alleNeu(D2().planeImport(erg, out)); e.spiele[out.spiele[0].id] = 'ersetzen';
  const erg2 = D2().wendeImportAn(erg, out, e);
  eq(erg2.spiele.length, 1); eq(erg2.spiele[0].ereignisse.length, 3); eq(erg2.bericht.ersetzt, 1);
});
test('wendeImportAn: ueberspringen → Spiel bleibt unverändert', async () => {
  const d = await beispiel();
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  const out = JSON.parse(JSON.stringify(D2().exportiere({ mannschaften: erg.mannschaften, spiele: erg.spiele, von: 'B' })));
  const e = alleNeu(D2().planeImport(erg, out)); e.spiele[out.spiele[0].id] = 'ueberspringen';
  const erg2 = D2().wendeImportAn(erg, out, e);
  eq(erg2.spiele.length, 1); eq(erg2.bericht.neu, 0); eq(erg2.bericht.kopiert, 0);
});
test('wendeImportAn: Notizen zweier Ersteller bleiben beide', async () => {
  const lokal = mitGegner('HSG Beispielhausen', 'Max Mustermann');
  lokal.mannschaften[0].spieler[0].notizen.push({ von: 'Kollege', text: 'Linksdreher', geaendert: '2026-12-01T00:00:00.000Z' });
  const d = await beispiel();
  const erg = D2().wendeImportAn(lokal, d, alleNeu(D2().planeImport(lokal, d)));
  const n = erg.mannschaften[0].spieler.find(s => s.nummer === 7).notizen;
  eq(n.length, 2); ok(n.some(x => x.von === 'Benny') && n.some(x => x.von === 'Kollege'));
});
test('wendeImportAn: gleiche Notiz-Ersteller → neuere gewinnt', async () => {
  const lokal = mitGegner('HSG Beispielhausen', 'Max Mustermann');
  lokal.mannschaften[0].spieler[0].notizen.push({ von: 'Benny', text: 'alt', geaendert: '2026-01-01T00:00:00.000Z' });
  const d = await beispiel();
  const erg = D2().wendeImportAn(lokal, d, alleNeu(D2().planeImport(lokal, d)));
  const n = erg.mannschaften[0].spieler.find(s => s.nummer === 7).notizen;
  eq(n.length, 1); eq(n[0].text, 'Wirft nach Finte fast immer oben links.');
});
test('wendeImportAn: Datei ohne IDs → alle Ereignisse haben spielerId und mannschaftId', async () => {
  const d = await beispiel();
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  ok(erg.spiele[0].id, 'Spiel-ID'); ok(erg.spiele[0].heimId, 'heimId');
  for (const e of erg.spiele[0].ereignisse) { ok(e.id && e.spielerId && e.mannschaftId, 'IDs an Ereignis ' + e.nummer); }
  eq(erg.spiele[0].heimId, erg.mannschaften.find(m => m.name === 'HSG Beispielhausen').id);
});
test('wendeImportAn: eingelesene Spiele tragen eingelesenVon', async () => {
  const d = await beispiel();
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  eq(erg.spiele[0].eingelesenVon, 'Benny');
});
test('wendeImportAn: verändert die lokalen Eingaben nicht (reine Funktion)', async () => {
  const lokal = mitGegner(); const vorher = JSON.stringify(lokal);
  const d = await beispiel();
  D2().wendeImportAn(lokal, d, alleNeu(D2().planeImport(lokal, d)));
  eq(JSON.stringify(lokal), vorher);
});

test('dateiname: ein Spiel → Heim-Gast-Datum', () => {
  const s = D2().neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimName: 'HSG Beispielhausen', gastName: 'TSV Musterstadt' });
  eq(D2().dateiname([s], false), 'HSG-Beispielhausen-TSV-Musterstadt-2026-11-12.spielzettel.json');
});
test('dateiname: mehrere Spiele und Sicherung', () => {
  const s = D2().neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimName: 'A', gastName: 'B' });
  ok(/^Spielzettel-2-Spiele-\d{4}-\d{2}-\d{2}\.spielzettel\.json$/.test(D2().dateiname([s, s], false)));
  ok(/^Spielzettel-Sicherung-\d{4}-\d{2}-\d{2}\.spielzettel\.json$/.test(D2().dateiname([s], true)));
});

test('pruefeDatei: Wurf mit Mannschaftsnamen, der nicht in mannschaften steht → Fehler mit Ort', () => {
  const d = { format: 'spielzettel', version: 1, mannschaften: [{ name: 'HSG Beispielhausen', spieler: [] }], spiele: [{ art: 'analyse', datum: '2026-01-01', ereignisse: [
    { typ: 'wurf', mannschaft: 'HSG Beispielhausen e.V.', nummer: 7, pos: { x: 0.5, y: 0.5 } }] }] };
  const p = SZ.Daten.pruefeDatei(d);
  eq(p.ok, false); ok(p.fehler.some(f => /Spiel 1, Wurf 1: mannschaft/.test(f) && /HSG Beispielhausen e\.V\./.test(f)), p.fehler.join(' | '));
});

test('pruefeDatei: Musterspiel ist das echte Spiel vom 19.12.2026 – gültig, 93 Würfe, Tore passen zum Endstand', async () => {
  const m = await (await fetch('../docs/musterspiel.spielzettel.json')).json();
  const r = D2().pruefeDatei(m);
  deep(r.fehler, []); eq(r.ok, true);
  eq(m.mannschaften.length, 2); eq(m.spiele.length, 1);
  const [s] = m.spiele;
  eq(s.art, 'analyse'); eq(s.datum, '2026-12-19'); eq(s.heimName, 'HSG Schönbuch'); eq(s.gastName, 'HC Schmiden'); eq(s.endstand, '27:26');
  ok(m.mannschaften.some(t => t.name === 'HC Schmiden'), 'Gegner heißt HC Schmiden');
  ok(!/token|https?:/.test(s.quelle || ''), 'Videolink darf nicht im Repo stehen: ' + s.quelle);
  const ws = s.ereignisse.filter(e => e.typ === 'wurf');
  eq(ws.length, 93);
  eq(ws.filter(w => w.mannschaft === s.heimName).length, 46); eq(ws.filter(w => w.mannschaft === s.gastName).length, 47);
  eq(ws.filter(w => w.mannschaft === s.heimName && w.ergebnis === 'tor').length, 27, 'Tore Heim');
  eq(ws.filter(w => w.mannschaft === s.gastName && w.ergebnis === 'tor').length, 26, 'Tore Gast');
  for (const t of m.mannschaften) {
    ok(t.spieler.every(p => !p.name), 'keine Namen echter Spieler: ' + t.name);
    ok(t.spieler.some(p => p.torhueter), 'Torhüter fehlt bei ' + t.name);
  }
  // nummerierte Werfer stehen im Kader; ohne lesbare Nummer bleibt nummer null und die Notiz sagt es
  for (const w of ws) {
    const t = m.mannschaften.find(x => x.name === w.mannschaft);
    if (w.nummer == null) ok(/nicht lesbar/.test(w.notiz), 'Notiz zur fehlenden Nummer');
    else ok(t.spieler.some(p => p.nummer === w.nummer), 'Nr. ' + w.nummer + ' im Kader ' + t.name);
    ok(w.halbzeit === 1 || w.halbzeit === 2, 'Halbzeit'); ok(w.minute >= 1 && w.minute <= 60, 'Minute ' + w.minute);
    ok(/Video \d+:\d\d/.test(w.notiz), 'Videozeit in der Notiz');
  }
  ok(ws.filter(w => w.ziel).length >= 40, 'zu wenige Zielpunkte');
});

test('Datei: Export → Import behält ort eines Auswärtsspiels', () => {
  const m = D2().neueMannschaft({ name: 'TSV Eigene', eigene: true });
  const s = D2().neuesSpiel({ art: 'live', datum: '2026-12-05', heimId: m.id, heimName: m.name, gastName: 'HSG Gast' });
  s.ort = 'auswaerts';
  const d = D2().exportiere({ mannschaften: [m], spiele: [s], von: 'Benny' });
  ok(D2().pruefeDatei(d).ok, 'Datei gültig');
  const erg = D2().wendeImportAn(leer(), d, alleNeu(D2().planeImport(leer(), d)));
  eq(erg.spiele.length, 1); eq(erg.spiele[0].ort, 'auswaerts');
});

// Dateien ohne id (z. B. von Claude erzeugt): Platzhalter-IDs dürfen weder gespeichert werden noch Treffer auslösen
async function ohneIds() {
  const d = await beispiel();
  d.spiele.forEach(s => { delete s.id; (s.ereignisse || []).forEach(e => { delete e.id; delete e.spielerId; delete e.mannschaftId; }); });
  d.mannschaften.forEach(m => { delete m.id; (m.spieler || []).forEach(s => delete s.id); });
  return d;
}
test('Datei ohne id: gespeichertes Spiel bekommt echte ID, zweite Datei ohne id wird neu angelegt', async () => {
  const d1 = await ohneIds();
  const erg1 = D2().wendeImportAn(leer(), d1, alleNeu(D2().planeImport(leer(), d1)));
  ok(erg1.spiele.every(s => !String(s.id).startsWith('datei-')), 'Platzhalter-ID gespeichert: ' + erg1.spiele.map(s => s.id).join(','));
  const d2 = await ohneIds(); d2.spiele = [d2.spiele[0]]; d2.spiele[0].datum = '2026-12-19'; d2.spiele[0].notiz = 'zweite Datei';
  const plan2 = D2().planeImport(erg1, d2);
  eq(plan2.spiele[0].status, 'neu');
  const erg2 = D2().wendeImportAn(erg1, d2, alleNeu(plan2));
  eq(erg2.spiele.length, erg1.spiele.length + 1);
  ok(!erg2.spiele.some(s => s.notiz.startsWith('(Kopie)')), 'kein Spiel darf als Kopie markiert sein');
});
test('Datei ohne id: auch bei vorhandenem Alt-Spiel mit ID datei-sp0 wird neu angelegt, nicht kopiert', async () => {
  const alt = D2().neuesSpiel({ art: 'analyse', datum: '2026-12-05', heimName: 'Alt', gastName: 'Älter', id: 'datei-sp0' });
  const lokal = { mannschaften: [], spiele: [alt] };
  const d = await ohneIds(); d.spiele = [d.spiele[0]];
  const plan = D2().planeImport(lokal, d);
  eq(plan.spiele[0].status, 'neu');
  const erg = D2().wendeImportAn(lokal, d, alleNeu(plan));
  eq(erg.spiele.length, 2);
  const neu = erg.spiele.find(s => s.id !== 'datei-sp0');
  ok(neu && !neu.notiz.startsWith('(Kopie)') && !String(neu.id).startsWith('datei-'), 'neues Spiel: ' + JSON.stringify(neu && { id: neu.id, notiz: neu.notiz }));
});
