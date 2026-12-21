'use strict';
// Modell: Konstruktoren, Spieler-Gleichheit, Ergebnis aus Zielpunkt
const D = () => SZ.Daten;

test('neuerSpieler setzt Vorgaben', () => {
  const s = D().neuerSpieler({ nummer: 7 });
  eq(s.nummer, 7); eq(s.name, ''); eq(s.torhueter, false); eq(s.position, null); eq(s.wurfarm, null);
  deep(s.notizen, []); ok(typeof s.id === 'string' && s.id.length > 0, 'id');
});

test('neuerSpieler wandelt Nummer als Text in Zahl', () => {
  eq(D().neuerSpieler({ nummer: '12' }).nummer, 12);
});

test('neueMannschaft hat leeren Kader und Kennzeichen eigene', () => {
  const m = D().neueMannschaft({ name: 'HSG Beispielhausen' });
  eq(m.name, 'HSG Beispielhausen'); eq(m.eigene, false); deep(m.spieler, []); ok(m.angelegt, 'angelegt');
  eq(D().neueMannschaft({ name: 'TSV', eigene: true }).eigene, true);
});

test('neuesSpiel setzt Art, Namen und leere Ereignisse', () => {
  const s = D().neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimId: 'a', gastId: 'b', heimName: 'HSG', gastName: 'TSV', von: 'Benny' });
  eq(s.art, 'analyse'); eq(s.datum, '2026-11-12'); eq(s.heimName, 'HSG'); eq(s.von, 'Benny');
  deep(s.ereignisse, []); eq(s.endstand, null); eq(s.notiz, ''); eq(s.saison, ''); eq(s.quelle, '');
  ok(s.angelegt && s.geaendert, 'Zeitstempel');
});

test('neuerWurf setzt typ wurf und Vorgaben', () => {
  const w = D().neuerWurf({ mannschaftId: 'm', nummer: 7, pos: { x: 0.5, y: 0.6 }, ziel: { x: 0.1, y: 0.2 } });
  eq(w.typ, 'wurf'); eq(w.spielerId, null); eq(w.name, ''); eq(w.alu, null); deep(w.laufweg, []);
  eq(w.ergebnis, null); eq(w.wurfart, null); eq(w.finte, false); eq(w.situation, null); eq(w.wurfarm, null);
  eq(w.halbzeit, null); eq(w.minute, null); eq(w.torhueterId, null);
  deep(w.pos, { x: 0.5, y: 0.6 }); deep(w.ziel, { x: 0.1, y: 0.2 });
});

test('neuerWurf erlaubt ziel null', () => {
  eq(D().neuerWurf({ mannschaftId: 'm', nummer: 7, pos: { x: 0.5, y: 0.6 }, ziel: null }).ziel, null);
});

test('neuesLiveEreignis setzt typ live', () => {
  const e = D().neuesLiveEreignis({ art: 'parade', spielerId: 's', halbzeit: 1, minute: 12, sekunde: 30 });
  eq(e.typ, 'live'); eq(e.art, 'parade'); eq(e.position, null); eq(e.ergebnis, null); eq(e.minute, 12);
});

test('spielerGleich: gleiche Nummer, ein Name leer → true', () => {
  ok(D().spielerGleich({ nummer: 7, name: '' }, { nummer: 7, name: 'Müller' }));
  ok(D().spielerGleich({ nummer: 7, name: 'Müller' }, { nummer: 7, name: '' }));
});

test('spielerGleich: gleiche Nummer, Namen „Müller“/„ Müller “ → true', () => {
  ok(D().spielerGleich({ nummer: 7, name: 'Müller' }, { nummer: 7, name: '  müller  ' }));
});

test('spielerGleich: gleiche Nummer, Namen Müller/Schulz → false', () => {
  ok(!D().spielerGleich({ nummer: 7, name: 'Müller' }, { nummer: 7, name: 'Schulz' }));
});

test('spielerGleich: andere Nummer → false', () => {
  ok(!D().spielerGleich({ nummer: 7, name: '' }, { nummer: 8, name: '' }));
});

test('normName: trimmt, fasst Leerzeichen zusammen, Kleinschreibung', () => {
  eq(D().normName('  HSG   Beispielhausen '), 'hsg beispielhausen');
  eq(D().normName(null), '');
});

test('ergebnisAusZiel: x=1.1 → vorbei', () => eq(D().ergebnisAusZiel({ x: 1.1, y: 0.5 }, null), 'vorbei'));
test('ergebnisAusZiel: y=-0.05 → vorbei', () => eq(D().ergebnisAusZiel({ x: 0.5, y: -0.05 }, null), 'vorbei'));
test('ergebnisAusZiel: alu=latte → alu', () => eq(D().ergebnisAusZiel({ x: 0.5, y: 0.01 }, 'latte'), 'alu'));
test('ergebnisAusZiel: im Tor ohne alu → null', () => eq(D().ergebnisAusZiel({ x: 0.5, y: 0.5 }, null), null));
test('ergebnisAusZiel: ziel null → null', () => eq(D().ergebnisAusZiel(null, null), null));

test('uuid liefert 36 Zeichen, zweimal verschieden', () => {
  const a = D().uuid(), b = D().uuid();
  eq(a.length, 36); ok(a !== b, 'verschieden');
});

test('Konstanten enthalten erlaubte Werte und Beschriftungen', () => {
  deep(D().ERGEBNISSE, ['tor', 'gehalten', 'vorbei', 'alu', 'geblockt']);
  deep(D().WURFARTEN, ['sprung', 'schlag', 'heber', 'dreher', 'aufsetzer', 'unterarm', 'fall']);
  deep(D().SITUATIONEN, ['ueberzahl', 'unterzahl', 'tempo', '7m', 'sperre', 'positionswechsel', 'frei']);
  deep(D().POSITIONEN, ['LA', 'RL', 'RM', 'RR', 'RA', 'KM']);
  deep(D().LIVE_POSITIONEN, ['aussen', 'rueckraum', 'kreis', '7m', 'gegenstoss']);
  deep(D().LIVE_ARTEN, ['wurf', 'fehler', 'zeitstrafe', 'gelb', 'rot', 'parade', 'gegentor', 'wechsel', 'halbzeit']);
  eq(D().BESCHRIFTUNG.sprung, 'Sprungwurf'); eq(D().BESCHRIFTUNG.tempo, 'Tempogegenstoß');
  for (const w of [...D().ERGEBNISSE, ...D().WURFARTEN, ...D().SITUATIONEN, ...D().LIVE_POSITIONEN, ...D().LIVE_ARTEN]) ok(D().BESCHRIFTUNG[w], 'Beschriftung für ' + w);
});
