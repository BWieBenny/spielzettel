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

  // ---------- Dateiformat v1 ----------
  const FORMAT = 'spielzettel', VERSION = 1;
  const istZahl = v => typeof v === 'number' && isFinite(v);
  const istText = v => typeof v === 'string';
  const istObj = v => v && typeof v === 'object' && !Array.isArray(v);

  function pruefeDatei(d) {
    const fehler = [];
    if (!istObj(d)) return { ok: false, fehler: ['Keine Spielzettel-Datei (kein JSON-Objekt)'] };
    if (d.format !== FORMAT) return { ok: false, fehler: ['Unbekanntes Format: ' + JSON.stringify(d.format)] };
    if (d.version !== VERSION) return { ok: false, fehler: ['Version ' + d.version + ' wird nicht unterstützt (App kann ' + VERSION + ')'] };
    if (!Array.isArray(d.mannschaften)) fehler.push('mannschaften muss eine Liste sein');
    if (!Array.isArray(d.spiele)) fehler.push('spiele muss eine Liste sein');
    if (fehler.length) return { ok: false, fehler };
    const wert = (ort, feld, v, erlaubt, pflicht) => {
      if (v == null) { if (pflicht) fehler.push(ort + ': ' + feld + ' fehlt'); return; }
      if (!erlaubt.includes(v)) fehler.push(ort + ': ' + feld + ' hat unbekannten Wert ' + JSON.stringify(v));
    };
    const punkt = (ort, feld, p, pflicht) => {
      if (p == null) { if (pflicht) fehler.push(ort + ': ' + feld + ' fehlt'); return; }
      if (!istObj(p)) { fehler.push(ort + ': ' + feld + ' muss ein Punkt {x,y} sein'); return; }
      if (!istZahl(p.x)) fehler.push(ort + ': ' + feld + '.x muss eine Zahl sein');
      if (!istZahl(p.y)) fehler.push(ort + ': ' + feld + '.y muss eine Zahl sein');
    };
    d.mannschaften.forEach((m, i) => {
      const ort = 'Mannschaft ' + (i + 1);
      if (!istObj(m)) { fehler.push(ort + ': kein Objekt'); return; }
      if (m.name != null && !istText(m.name)) fehler.push(ort + ': name muss Text sein');
      if (m.spieler != null && !Array.isArray(m.spieler)) { fehler.push(ort + ': spieler muss eine Liste sein'); return; }
      (m.spieler || []).forEach((s, j) => {
        const o = ort + ', Spieler ' + (j + 1);
        if (!istObj(s)) { fehler.push(o + ': kein Objekt'); return; }
        if (!istZahl(Number(s.nummer)) || s.nummer === '' || s.nummer == null) fehler.push(o + ': nummer muss eine Zahl sein');
        wert(o, 'position', s.position, POSITIONEN, false);
        wert(o, 'wurfarm', s.wurfarm, WURFARME, false);
        if (s.notizen != null && !Array.isArray(s.notizen)) fehler.push(o + ': notizen muss eine Liste sein');
      });
    });
    d.spiele.forEach((s, i) => {
      const ort = 'Spiel ' + (i + 1);
      if (!istObj(s)) { fehler.push(ort + ': kein Objekt'); return; }
      wert(ort, 'art', s.art, ['analyse', 'live'], true);
      if (!istText(s.datum) || !/^\d{4}-\d{2}-\d{2}$/.test(s.datum)) fehler.push(ort + ': datum muss JJJJ-MM-TT sein');
      if (!Array.isArray(s.ereignisse)) { fehler.push(ort + ': ereignisse muss eine Liste sein'); return; }
      s.ereignisse.forEach((e, j) => {
        if (!istObj(e)) { fehler.push(ort + ', Ereignis ' + (j + 1) + ': kein Objekt'); return; }
        if (e.typ === 'wurf') {
          const o = ort + ', Wurf ' + (j + 1);
          if (e.mannschaftId == null && e.mannschaft == null) fehler.push(o + ': mannschaft (Name) oder mannschaftId fehlt');
          else if (e.mannschaftId == null && !d.mannschaften.some(m => istObj(m) && normName(m.name) === normName(e.mannschaft))) fehler.push(o + ': mannschaft „' + e.mannschaft + '“ steht nicht in mannschaften');
          if (e.nummer != null && !istZahl(Number(e.nummer))) fehler.push(o + ': nummer muss eine Zahl sein');
          punkt(o, 'pos', e.pos, true);
          punkt(o, 'ziel', e.ziel, false);
          wert(o, 'alu', e.alu, ALU, false);
          if (e.laufweg != null) { if (!Array.isArray(e.laufweg)) fehler.push(o + ': laufweg muss eine Liste sein'); else e.laufweg.forEach((p, k) => punkt(o, 'laufweg[' + k + ']', p, true)); }
          wert(o, 'ergebnis', e.ergebnis, ERGEBNISSE, false);
          wert(o, 'wurfart', e.wurfart, WURFARTEN, false);
          wert(o, 'situation', e.situation, SITUATIONEN, false);
          wert(o, 'wurfarm', e.wurfarm, WURFARME, false);
          if (e.halbzeit != null && ![1, 2].includes(e.halbzeit)) fehler.push(o + ': halbzeit muss 1 oder 2 sein');
          if (e.minute != null && !istZahl(e.minute)) fehler.push(o + ': minute muss eine Zahl sein');
        } else if (e.typ === 'live') {
          const o = ort + ', Ereignis ' + (j + 1);
          wert(o, 'art', e.art, LIVE_ARTEN, true);
          wert(o, 'ergebnis', e.ergebnis, ERGEBNISSE, false);
          wert(o, 'position', e.position, LIVE_POSITIONEN, false);
          if (e.halbzeit != null && ![1, 2].includes(e.halbzeit)) fehler.push(o + ': halbzeit muss 1 oder 2 sein');
        } else fehler.push(ort + ', Ereignis ' + (j + 1) + ': typ muss wurf oder live sein');
      });
    });
    return { ok: fehler.length === 0, fehler };
  }

  const klon = v => JSON.parse(JSON.stringify(v));

  function exportiere({ mannschaften, spiele, von = '', sicherung = false }) {
    const ids = new Set();
    for (const s of spiele) { ids.add(s.heimId); ids.add(s.gastId); for (const e of s.ereignisse || []) if (e.mannschaftId) ids.add(e.mannschaftId); }
    const ms = sicherung ? mannschaften : mannschaften.filter(m => ids.has(m.id));
    return { format: FORMAT, version: VERSION, exportiert: jetzt(), von, sicherung: !!sicherung, mannschaften: klon(ms), spiele: klon(spiele) };
  }

  function dateiname(spiele, sicherung) {
    const heute = new Date().toISOString().slice(0, 10);
    const sauber = s => String(s || '').trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    if (sicherung) return 'Spielzettel-Sicherung-' + heute + '.spielzettel.json';
    if (spiele.length === 1) { const s = spiele[0]; return sauber(s.heimName) + '-' + sauber(s.gastName) + '-' + s.datum + '.spielzettel.json'; }
    return 'Spielzettel-' + spiele.length + '-Spiele-' + heute + '.spielzettel.json';
  }

  // Datei-Mannschaften bekommen (falls nötig) Arbeits-IDs, damit Plan und Anwendung sie gleich ansprechen.
  function dateiMitIds(datei) {
    const d = klon(datei);
    d.mannschaften.forEach((m, i) => { if (!m.id) m.id = 'datei-m' + i; (m.spieler || []).forEach((s, j) => { if (!s.id) s.id = 'datei-m' + i + '-s' + j; }); });
    d.spiele.forEach((s, i) => { if (!s.id) s.id = 'datei-sp' + i; });
    return d;
  }
  // Spiele, die in der Datei keine id hatten: nur Platzhalter-ID (nie als vorhanden werten, nie speichern)
  const platzhalterSpiele = datei => new Set((datei.spiele || []).map((s, i) => (s && s.id ? null : 'datei-sp' + i)).filter(Boolean));

  function planeImport(lokal, datei) {
    const d = dateiMitIds(datei);
    const lokalIds = new Set(lokal.spiele.map(s => s.id));
    const ph = platzhalterSpiele(datei);
    const spiele = d.spiele.map(spiel => ({ spiel, status: !ph.has(spiel.id) && lokalIds.has(spiel.id) ? 'vorhanden' : 'neu' }));
    const mannschaften = d.mannschaften.map(dm => {
      const n = normName(dm.name);
      const gleicheArt = lokal.mannschaften.filter(m => !!m.eigene === !!dm.eigene);
      const treffer = n ? lokal.mannschaften.filter(m => normName(m.name) === n) : [];
      const kand = ms => ms.map(m => ({ id: m.id, name: m.name }));
      if (treffer.length === 1) return { dateiMannschaft: dm, zuordnung: 'gefunden', kandidaten: kand(treffer) };
      if (treffer.length > 1) return { dateiMannschaft: dm, zuordnung: 'unklar', kandidaten: kand(treffer) };
      if (!n) return { dateiMannschaft: dm, zuordnung: 'unklar', kandidaten: kand(gleicheArt) };
      return { dateiMannschaft: dm, zuordnung: 'neu', kandidaten: [] };
    });
    return { spiele, mannschaften };
  }

  function wendeImportAn(lokalEin, datei, entscheidungen) {
    const lokal = klon(lokalEin);
    const d = dateiMitIds(datei);
    const bericht = { neu: 0, ersetzt: 0, kopiert: 0, spielerNeu: 0, spielerZugeordnet: 0 };
    const mId = {}; // Datei-Mannschafts-ID → lokale Mannschaft
    const sId = {}; // Datei-Spieler-ID → lokale Spieler-ID
    const nachName = {}; // normName → lokale Mannschaft (für Ereignisse mit Namen)
    const ents = (entscheidungen && entscheidungen.mannschaften) || {};
    for (const dm of d.mannschaften) {
      let ziel = null;
      const e = ents[dm.id];
      if (e && e !== 'neu') ziel = lokal.mannschaften.find(m => m.id === e) || null;
      if (!ziel) { ziel = neueMannschaft({ name: dm.name || 'Unbenannt', eigene: dm.eigene }); lokal.mannschaften.push(ziel); }
      mId[dm.id] = ziel; nachName[normName(dm.name)] = ziel;
      for (const ds of dm.spieler || []) {
        let ls = ziel.spieler.find(x => spielerGleich(x, ds));
        if (ls) {
          bericht.spielerZugeordnet++;
          if (!ls.name && ds.name) ls.name = String(ds.name).trim();
          if (!ls.position && ds.position) ls.position = ds.position;
          if (!ls.wurfarm && ds.wurfarm) ls.wurfarm = ds.wurfarm;
          if (ds.torhueter) ls.torhueter = true;
        } else {
          ls = neuerSpieler({ nummer: ds.nummer, name: ds.name, torhueter: ds.torhueter, position: ds.position, wurfarm: ds.wurfarm });
          ziel.spieler.push(ls); bericht.spielerNeu++;
        }
        for (const n of ds.notizen || []) {
          const alt = ls.notizen.find(x => x.von === n.von);
          if (!alt) ls.notizen.push({ von: n.von || '', text: n.text || '', geaendert: n.geaendert || jetzt() });
          else if ((n.geaendert || '') > (alt.geaendert || '')) { alt.text = n.text || ''; alt.geaendert = n.geaendert; }
        }
        sId[ds.id] = ls.id;
      }
    }
    const mannschaftFuer = (e, spiel) => {
      if (e.mannschaftId && mId[e.mannschaftId]) return mId[e.mannschaftId];
      if (e.mannschaftId) { const m = lokal.mannschaften.find(x => x.id === e.mannschaftId); if (m) return m; }
      if (e.mannschaft != null) return nachName[normName(e.mannschaft)] || null;
      return mId[spiel.heimId] || nachName[normName(spiel.heimName)] || null;
    };
    const spielerFuer = (e, m) => {
      if (e.spielerId && sId[e.spielerId]) return sId[e.spielerId];
      if (e.spielerId && m && m.spieler.some(x => x.id === e.spielerId)) return e.spielerId;
      if (!m || e.nummer == null) return null;
      let s = m.spieler.find(x => spielerGleich(x, { nummer: e.nummer, name: e.name }));
      if (!s) { s = neuerSpieler({ nummer: e.nummer, name: e.name }); m.spieler.push(s); bericht.spielerNeu++; }
      return s.id;
    };
    const ent = (entscheidungen && entscheidungen.spiele) || {};
    const ph = platzhalterSpiele(datei);
    for (const ds of d.spiele) {
      const vorhanden = ph.has(ds.id) ? -1 : lokal.spiele.findIndex(s => s.id === ds.id);
      let modus = ent[ds.id];
      if (vorhanden >= 0) { if (!modus || modus === 'neu') modus = 'kopie'; if (modus === 'ueberspringen') continue; }
      else modus = 'neu';
      const heim = (ds.heimId && mId[ds.heimId]) || nachName[normName(ds.heimName)] || (ds.heimId ? lokal.mannschaften.find(m => m.id === ds.heimId) : null) || null;
      const gast = (ds.gastId && mId[ds.gastId]) || nachName[normName(ds.gastName)] || (ds.gastId ? lokal.mannschaften.find(m => m.id === ds.gastId) : null) || null;
      const spiel = neuesSpiel({ art: ds.art, datum: ds.datum, heimId: heim ? heim.id : null, gastId: gast ? gast.id : null, heimName: ds.heimName || (heim && heim.name) || '', gastName: ds.gastName || (gast && gast.name) || '', saison: ds.saison || '', quelle: ds.quelle || '', von: ds.von || datei.von || '', id: modus === 'kopie' || ph.has(ds.id) ? uuid() : ds.id });
      spiel.endstand = ds.endstand == null ? null : ds.endstand;
      spiel.notiz = (modus === 'kopie' ? '(Kopie) ' : '') + (ds.notiz || '');
      if (ds.kader) spiel.kader = ds.kader.map(x => sId[x] || x);
      if (ds.uhr) spiel.uhr = klon(ds.uhr);
      if (ds.ort === 'heim' || ds.ort === 'auswaerts') spiel.ort = ds.ort;
      spiel.angelegt = ds.angelegt || spiel.angelegt;
      spiel.eingelesenVon = datei.von || '';
      spiel.ereignisse = (ds.ereignisse || []).map(e => {
        if (e.typ === 'wurf') {
          const m = mannschaftFuer(e, ds);
          const spielerId = spielerFuer(e, m);
          let thId = null;
          if (e.torhueterId) thId = sId[e.torhueterId] || e.torhueterId;
          return neuerWurf({ mannschaftId: m ? m.id : null, spielerId, nummer: e.nummer, name: e.name || '', pos: e.pos, ziel: e.ziel, alu: e.alu || null, laufweg: e.laufweg || [], ergebnis: e.ergebnis || null, wurfart: e.wurfart || null, finte: e.finte, situation: e.situation || null, wurfarm: e.wurfarm || null, halbzeit: e.halbzeit == null ? null : e.halbzeit, minute: e.minute == null ? null : e.minute, torhueterId: thId, notiz: e.notiz || '', id: e.id && modus !== 'kopie' ? e.id : uuid() });
        }
        const m = heim && heim.eigene ? heim : (gast && gast.eigene ? gast : heim);
        const spielerId = e.spielerId ? (sId[e.spielerId] || e.spielerId) : (m ? spielerFuer(e, m) : null);
        return neuesLiveEreignis({ art: e.art, spielerId, nummer: e.nummer == null ? null : e.nummer, ergebnis: e.ergebnis || null, position: e.position || null, halbzeit: e.halbzeit, minute: e.minute, sekunde: e.sekunde, id: e.id && modus !== 'kopie' ? e.id : uuid() });
      });
      if (modus === 'ersetzen') { lokal.spiele[vorhanden] = spiel; bericht.ersetzt++; }
      else { lokal.spiele.push(spiel); if (modus === 'kopie') bericht.kopiert++; else bericht.neu++; }
    }
    return { mannschaften: lokal.mannschaften, spiele: lokal.spiele, bericht };
  }

  return { ERGEBNISSE, WURFARTEN, SITUATIONEN, POSITIONEN, LIVE_POSITIONEN, LIVE_ARTEN, WURFARME, ALU, BESCHRIFTUNG, FORMAT, VERSION, uuid, normName, jetzt, klon, neueMannschaft, neuerSpieler, neuesSpiel, neuerWurf, neuesLiveEreignis, spielerGleich, ergebnisAusZiel, pruefeDatei, exportiere, dateiname, planeImport, wendeImportAn };
})();
