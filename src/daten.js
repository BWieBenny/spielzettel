'use strict';
/* Spielzettel – Modell: Konstanten, Konstruktoren, Spieler-Gleichheit, Dateiformat (Prüfen, Export, Import) */
window.SZ = window.SZ || {};
SZ.Daten = (() => {
  const ERGEBNISSE = ['tor', 'gehalten', 'vorbei', 'alu', 'geblockt'];
  const WURFARTEN = ['sprung', 'schlag', 'heber', 'dreher', 'aufsetzer', 'unterarm', 'fall'];
  const SITUATIONEN = ['ueberzahl', 'unterzahl', 'tempo', '7m', 'sperre', 'positionswechsel', 'frei'];
  const POSITIONEN = ['LA', 'RL', 'RM', 'RR', 'RA', 'KM'];
  const LIVE_POSITIONEN = ['aussen', 'rueckraum', 'kreis', '7m', 'gegenstoss'];
  const LIVE_ARTEN = ['wurf', 'fehler', 'zeitstrafe', 'gelb', 'rot', 'parade', 'gegentor', 'wechsel', 'halbzeit'];
  const WURFARME = ['links', 'rechts'];
  const ALU = ['pfostenL', 'pfostenR', 'latte'];
  const BESCHRIFTUNG = {
    tor: 'Tor', gehalten: 'Gehalten', vorbei: 'Vorbei', alu: 'Pfosten/Latte', geblockt: 'Geblockt',
    sprung: 'Sprungwurf', schlag: 'Schlagwurf', heber: 'Heber', dreher: 'Dreher', aufsetzer: 'Aufsetzer', unterarm: 'Unterarm', fall: 'Fallwurf',
    ueberzahl: 'Überzahl', unterzahl: 'Unterzahl', tempo: 'Tempogegenstoß', '7m': '7 m', sperre: 'Nach Sperre', positionswechsel: 'Positionswechsel', frei: 'Frei',
    LA: 'Linksaußen', RL: 'Rückraum links', RM: 'Rückraum Mitte', RR: 'Rückraum rechts', RA: 'Rechtsaußen', KM: 'Kreis',
    aussen: 'Außen', rueckraum: 'Rückraum', kreis: 'Kreis', gegenstoss: 'Gegenstoß',
    wurf: 'Wurf', fehler: 'Technischer Fehler', zeitstrafe: '2 Minuten', gelb: 'Verwarnung', rot: 'Disqualifikation',
    parade: 'Parade', gegentor: 'Gegentor', wechsel: 'Torwartwechsel', halbzeit: 'Halbzeit',
    links: 'Linkshänder', rechts: 'Rechtshänder', pfostenL: 'Pfosten links', pfostenR: 'Pfosten rechts', latte: 'Latte'
  };

  const jetzt = () => new Date().toISOString();
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }
  function normName(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toLowerCase(); }

  function neueMannschaft({ name, eigene = false, id = uuid() }) {
    return { id, name: String(name || '').trim(), eigene: !!eigene, spieler: [], angelegt: jetzt() };
  }
  function neuerSpieler({ nummer, name = '', torhueter = false, position = null, wurfarm = null, id = uuid(), notizen = [] }) {
    return { id, nummer: Number(nummer), name: String(name || '').trim(), torhueter: !!torhueter, position, wurfarm, notizen: notizen.slice() };
  }
  function neuesSpiel({ art, datum, heimId = null, gastId = null, heimName = '', gastName = '', saison = '', quelle = '', von = '', id = uuid() }) {
    const t = jetzt();
    return { id, art, datum, heimId, gastId, heimName, gastName, saison, quelle, von, endstand: null, notiz: '', ereignisse: [], angelegt: t, geaendert: t };
  }
  function neuerWurf({ mannschaftId, spielerId = null, nummer = null, name = '', pos, ziel = null, alu = null, laufweg = [], ergebnis = null, wurfart = null, finte = false, situation = null, wurfarm = null, halbzeit = null, minute = null, torhueterId = null, notiz = '', id = uuid() }) {
    return { id, typ: 'wurf', mannschaftId, spielerId, nummer: nummer == null ? null : Number(nummer), name, pos: { x: pos.x, y: pos.y }, ziel: ziel ? { x: ziel.x, y: ziel.y } : null, alu, laufweg: laufweg.map(p => ({ x: p.x, y: p.y })), ergebnis, wurfart, finte: !!finte, situation, wurfarm, halbzeit, minute, torhueterId, notiz };
  }
  function neuesLiveEreignis({ art, spielerId = null, nummer = null, ergebnis = null, position = null, halbzeit = 1, minute = 0, sekunde = 0, id = uuid() }) {
    return { id, typ: 'live', art, spielerId, nummer, ergebnis, position, halbzeit, minute, sekunde };
  }

  function spielerGleich(a, b) {
    if (Number(a.nummer) !== Number(b.nummer)) return false;
    const na = normName(a.name), nb = normName(b.name);
    return !na || !nb || na === nb;
  }
  function ergebnisAusZiel(ziel, alu) {
    if (alu) return 'alu';
    if (!ziel) return null;
    if (ziel.x < 0 || ziel.x > 1 || ziel.y < 0 || ziel.y > 1) return 'vorbei';
    return null;
  }

  return { ERGEBNISSE, WURFARTEN, SITUATIONEN, POSITIONEN, LIVE_POSITIONEN, LIVE_ARTEN, WURFARME, ALU, BESCHRIFTUNG, uuid, normName, jetzt, neueMannschaft, neuerSpieler, neuesSpiel, neuerWurf, neuesLiveEreignis, spielerGleich, ergebnisAusZiel };
})();
