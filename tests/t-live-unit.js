'use strict';
// Live: reine Zustandsfunktionen (Spielstand, Torhüter im Tor, Uhr, Rückgängig)
const LE = (o) => SZ.Daten.neuesLiveEreignis(Object.assign({ halbzeit: 1, minute: 0, sekunde: 0 }, o));
function liveSpiel(ereignisse = [], uhr) {
  const s = SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01', heimId: 'e', gastId: null, heimName: 'TSV', gastName: 'HSG' });
  s.ereignisse = ereignisse; if (uhr) s.uhr = uhr; return s;
}

test('zustand: Tor und Gegentor zählen', () => {
  const z = SZ.Live.zustand(liveSpiel([LE({ art: 'wurf', ergebnis: 'tor' }), LE({ art: 'wurf', ergebnis: 'gehalten' }), LE({ art: 'gegentor' }), LE({ art: 'gegentor' })]));
  eq(z.eigene, 1); eq(z.gegner, 2); eq(z.halbzeit, 1); eq(z.imTor, null); eq(z.laufend, false);
});
test('zustand: wechsel setzt imTor, halbzeit setzt 2', () => {
  const z = SZ.Live.zustand(liveSpiel([LE({ art: 'wechsel', spielerId: 'tw1' }), LE({ art: 'halbzeit' }), LE({ art: 'wechsel', spielerId: 'tw2' })]));
  eq(z.imTor, 'tw2'); eq(z.halbzeit, 2);
});
test('zustand: Uhr summiert bei Pause und läuft weiter', () => {
  const jetzt = Date.now();
  eq(SZ.Live.zustand(liveSpiel([], { laeuft: false, startIso: null, summeSekunden: 125 }), jetzt).gespielteSekunden, 125);
  const z = SZ.Live.zustand(liveSpiel([], { laeuft: true, startIso: new Date(jetzt - 10000).toISOString(), summeSekunden: 125 }), jetzt);
  eq(z.gespielteSekunden, 135); eq(z.laufend, true);
});
test('uhrStart/uhrPause schalten um', () => {
  const s = liveSpiel(); const t0 = Date.now();
  SZ.Live.uhrStart(s, t0); eq(s.uhr.laeuft, true);
  SZ.Live.uhrPause(s, t0 + 30000); eq(s.uhr.laeuft, false); eq(s.uhr.summeSekunden, 30);
  SZ.Live.uhrStart(s, t0 + 60000); eq(SZ.Live.zustand(s, t0 + 65000).gespielteSekunden, 35);
});
test('fuegeEreignisHinzu setzt halbzeit, minute und sekunde aus Uhr', () => {
  const s = liveSpiel([LE({ art: 'halbzeit' })], { laeuft: false, startIso: null, summeSekunden: 1930 });
  SZ.Live.fuegeEreignisHinzu(s, { art: 'fehler', spielerId: 'a' });
  const e = s.ereignisse[s.ereignisse.length - 1];
  eq(e.typ, 'live'); eq(e.halbzeit, 2); eq(e.minute, 2); eq(e.sekunde, 10);
});
test('fuegeEreignisHinzu: Spielminute in der ersten Halbzeit zählt von 0', () => {
  const s = liveSpiel([], { laeuft: false, startIso: null, summeSekunden: 659 });
  SZ.Live.fuegeEreignisHinzu(s, { art: 'parade', spielerId: 'tw' });
  eq(s.ereignisse[0].minute, 10); eq(s.ereignisse[0].sekunde, 59);
});
test('entferneLetztes nach gegentor stellt Spielstand zurück', () => {
  const s = liveSpiel([LE({ art: 'wurf', ergebnis: 'tor' }), LE({ art: 'gegentor' })]);
  SZ.Live.entferneLetztes(s);
  const z = SZ.Live.zustand(s); eq(z.eigene, 1); eq(z.gegner, 0); eq(s.ereignisse.length, 1);
});
test('entferneLetztes nach wechsel stellt vorherigen Torhüter zurück', () => {
  const s = liveSpiel([LE({ art: 'wechsel', spielerId: 'tw1' }), LE({ art: 'wechsel', spielerId: 'tw2' })]);
  SZ.Live.entferneLetztes(s);
  eq(SZ.Live.zustand(s).imTor, 'tw1');
  SZ.Live.entferneLetztes(s); eq(SZ.Live.zustand(s).imTor, null);
  eq(SZ.Live.entferneLetztes(s), null, 'nichts mehr da');
});
test('formatZeit: mm:ss', () => { eq(SZ.Live.formatZeit(0), '00:00'); eq(SZ.Live.formatZeit(659), '10:59'); eq(SZ.Live.formatZeit(1930), '32:10'); });
