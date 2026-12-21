'use strict';
// IndexedDB-Schicht (läuft in der Oberflächen-Suite, weil Edge headless echte IndexedDB hat)
async function dbFrisch() { await SZ.DB.oeffne('spielzettel-test'); await SZ.DB.leere(); }

test('DB: öffnen, Mannschaft speichern, lesen', async () => {
  await dbFrisch();
  const m = SZ.Daten.neueMannschaft({ name: 'HSG Test' });
  await SZ.DB.speichereMannschaft(m);
  const alle = await SZ.DB.alleMannschaften();
  eq(alle.length, 1); eq(alle[0].name, 'HSG Test'); eq(alle[0].id, m.id);
});

test('DB: Spiel speichern setzt geaendert, holeSpiel findet es', async () => {
  await dbFrisch();
  const s = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimName: 'A', gastName: 'B' });
  s.geaendert = '2000-01-01T00:00:00.000Z';
  await SZ.DB.speichereSpiel(s);
  const g = await SZ.DB.holeSpiel(s.id);
  eq(g.heimName, 'A'); ok(g.geaendert > '2020', 'geaendert aktualisiert: ' + g.geaendert);
  eq(await SZ.DB.holeSpiel('gibt-es-nicht'), null);
});

test('DB: alleSpiele sortiert neueste zuerst', async () => {
  await dbFrisch();
  for (const d of ['2026-01-05', '2026-03-01', '2025-12-24']) await SZ.DB.speichereSpiel(SZ.Daten.neuesSpiel({ art: 'live', datum: d }));
  deep((await SZ.DB.alleSpiele()).map(s => s.datum), ['2026-03-01', '2026-01-05', '2025-12-24']);
});

test('DB: löschen', async () => {
  await dbFrisch();
  const m = SZ.Daten.neueMannschaft({ name: 'X' }); await SZ.DB.speichereMannschaft(m);
  const s = SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01' }); await SZ.DB.speichereSpiel(s);
  await SZ.DB.loescheMannschaft(m.id); await SZ.DB.loescheSpiel(s.id);
  eq((await SZ.DB.alleMannschaften()).length, 0); eq((await SZ.DB.alleSpiele()).length, 0);
});

test('DB: ersetzeAlles leert vorher', async () => {
  await dbFrisch();
  await SZ.DB.speichereMannschaft(SZ.Daten.neueMannschaft({ name: 'alt' }));
  await SZ.DB.speichereSpiel(SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01' }));
  await SZ.DB.ersetzeAlles({ mannschaften: [SZ.Daten.neueMannschaft({ name: 'neu' })], spiele: [] });
  const ms = await SZ.DB.alleMannschaften();
  eq(ms.length, 1); eq(ms[0].name, 'neu'); eq((await SZ.DB.alleSpiele()).length, 0);
});

test('DB: einstellung schreibt und liest JSON', () => {
  SZ.DB.einstellung('probe', { a: 1, b: 'zwei' });
  deep(SZ.DB.einstellung('probe'), { a: 1, b: 'zwei' });
  eq(SZ.DB.einstellung('gibt-es-nicht'), null);
  eq(localStorage.getItem('sz.probe'), '{"a":1,"b":"zwei"}');
  SZ.DB.einstellung('probe', null); eq(localStorage.getItem('sz.probe'), null);
});

test('DB: speicherStatus liefert Objekt mit spiele=Anzahl', async () => {
  await dbFrisch();
  await SZ.DB.speichereSpiel(SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01' }));
  const st = await SZ.DB.speicherStatus();
  eq(st.spiele, 1); ok('bestaendig' in st && 'belegt' in st, 'Felder');
  eq(SZ.DB.verfuegbar(), true); eq(SZ.DB.nurSpeicher, false);
});
