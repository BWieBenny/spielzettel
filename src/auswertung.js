'use strict';
/* Spielzettel – Kennzahlen: Feld- und Torzonen, Filter, Wurfbild je Werfer, Live-Auswertung */
window.SZ = window.SZ || {};
SZ.Auswertung = (() => {
  // Feld (Ruling Task 5): y 0 = 15 m vor dem Tor, y 1 = Torlinie, 20 px/m bei 400×300 → 1 Einheit x = 20 m, 1 Einheit y = 15 m.
  // Pfosten bei x 0,425 / 0,575. Zonen: Situation 7m oder Fenster um die 7-m-Marke (y 0,533) → 7m;
  // x < 0,2 → LA, x > 0,8 → RA; höchstens kreisMeter vom näheren Pfosten → KM; sonst Rückraum in Fünfteln.
  const ZONEN = { fuenftel: ['LA', 'RL', 'RM', 'RR', 'RA'], kreisMeter: 7, pfostenX: [0.425, 0.575], meterX: 20, meterY: 15, siebenM: { x: [0.45, 0.55], y: [0.503, 0.563] } };
  const TORZONEN = ['ol', 'om', 'or', 'ml', 'mm', 'mr', 'ul', 'um', 'ur'];

  function feldZone(pos, situation = null) {
    if (situation === '7m') return '7m';
    if (!pos) return null;
    const { x, y } = pos;
    if (x >= ZONEN.siebenM.x[0] && x <= ZONEN.siebenM.x[1] && y >= ZONEN.siebenM.y[0] && y <= ZONEN.siebenM.y[1]) return '7m';
    if (x < 0.2) return 'LA';
    if (x > 0.8) return 'RA';
    const dxM = Math.max(0, x < ZONEN.pfostenX[0] ? ZONEN.pfostenX[0] - x : x > ZONEN.pfostenX[1] ? x - ZONEN.pfostenX[1] : 0) * ZONEN.meterX;
    const dyM = Math.max(0, 1 - y) * ZONEN.meterY;
    if (Math.hypot(dxM, dyM) <= ZONEN.kreisMeter) return 'KM';
    return ZONEN.fuenftel[Math.min(4, Math.max(0, Math.floor(x * 5)))];
  }
  function torZone(ziel) {
    if (!ziel) return null;
    if (ziel.x < 0 || ziel.x > 1 || ziel.y < 0 || ziel.y > 1) return 'daneben';
    const sp = Math.min(2, Math.floor(ziel.x * 3)), ze = Math.min(2, Math.floor(ziel.y * 3));
    return ['o', 'm', 'u'][ze] + ['l', 'm', 'r'][sp];
  }

  function filtereWuerfe(wuerfe, filter = {}) {
    const hat = k => Array.isArray(filter[k]) && filter[k].length > 0;
    return wuerfe.filter(w => {
      if (hat('ergebnis') && !filter.ergebnis.includes(w.ergebnis)) return false;
      if (hat('situation') && !filter.situation.includes(w.situation)) return false;
      if (hat('wurfart') && !filter.wurfart.includes(w.wurfart)) return false;
      if (hat('halbzeit') && !filter.halbzeit.includes(w.halbzeit)) return false;
      if (hat('zone') && !filter.zone.includes(feldZone(w.pos, w.situation))) return false;
      if (hat('spielerId') && !filter.spielerId.includes(w.spielerId)) return false;
      return true;
    });
  }

  const zaehle = (obj, k) => { if (k != null) obj[k] = (obj[k] || 0) + 1; };
  function wurfbild(wuerfe) {
    const b = { anzahl: wuerfe.length, tore: 0, quote: 0, ohneZiel: 0, zonen: {}, zonenProzent: {}, wurfarten: {}, finten: 0, situationen: {}, arm: { links: 0, rechts: 0, unbekannt: 0 }, alu: 0 };
    for (const z of [...TORZONEN, 'daneben']) b.zonen[z] = 0;
    for (const w of wuerfe) {
      if (w.ergebnis === 'tor') b.tore++;
      if (w.alu) b.alu++;
      const z = torZone(w.ziel);
      if (z) b.zonen[z]++; else b.ohneZiel++;
      zaehle(b.wurfarten, w.wurfart);
      if (w.finte) b.finten++;
      zaehle(b.situationen, w.situation);
      b.arm[w.wurfarm === 'links' || w.wurfarm === 'rechts' ? w.wurfarm : 'unbekannt']++;
    }
    const mitZiel = b.anzahl - b.ohneZiel;
    for (const z of Object.keys(b.zonen)) b.zonenProzent[z] = mitZiel ? Math.round(b.zonen[z] / mitZiel * 100) : 0;
    b.quote = b.anzahl ? b.tore / b.anzahl : 0;
    return b;
  }

  function werferUebersicht(spiele, mannschaftId, filter = {}) {
    const alle = [];
    for (const s of spiele) for (const e of s.ereignisse || []) if (e.typ === 'wurf' && e.mannschaftId === mannschaftId) alle.push(Object.assign({ spielId: s.id, spielDatum: s.datum }, e));
    const gruppen = new Map();
    for (const w of filtereWuerfe(alle, filter)) {
      const key = w.spielerId || ('nr:' + w.nummer + ':' + SZ.Daten.normName(w.name));
      if (!gruppen.has(key)) gruppen.set(key, { spielerId: w.spielerId || null, nummer: w.nummer, name: w.name || '', wuerfe: [] });
      const g = gruppen.get(key); g.wuerfe.push(w); if (!g.name && w.name) g.name = w.name;
    }
    return Array.from(gruppen.values()).map(g => Object.assign(g, { bild: wurfbild(g.wuerfe) })).sort((a, b) => b.bild.anzahl - a.bild.anzahl || (a.nummer || 0) - (b.nummer || 0));
  }

  function liveAuswertung(spiel, mannschaft) {
    const spielerMap = new Map((mannschaft && mannschaft.spieler || []).map(s => [s.id, s]));
    const feld = new Map(), tw = new Map();
    const posLeer = () => { const o = {}; for (const p of SZ.Daten.LIVE_POSITIONEN) o[p] = { wuerfe: 0, tore: 0, paraden: 0, gegentore: 0 }; return o; };
    const eintrag = (map, id, nummer) => {
      if (!map.has(id)) { const s = spielerMap.get(id); map.set(id, { spielerId: id, nummer: s ? s.nummer : nummer, name: s ? s.name : '', wuerfe: 0, tore: 0, quote: 0, paraden: 0, gegentore: 0, fehler: 0, zeitstrafen: 0, gelb: 0, rot: 0, jePosition: posLeer() }); }
      return map.get(id);
    };
    const gesamt = { tore: 0, gegentore: 0, wuerfe: 0, quote: 0, fehler: 0 };
    const verlauf = [];
    const minuteAbs = e => (e.halbzeit === 2 ? 30 : 0) + (e.minute || 0);
    for (const e of spiel.ereignisse || []) {
      if (e.typ !== 'live') continue;
      const key = e.spielerId || ('nr:' + e.nummer);
      if (e.art === 'wurf') {
        const s = eintrag(feld, key, e.nummer); s.wuerfe++; gesamt.wuerfe++;
        if (e.position) s.jePosition[e.position].wuerfe++;
        if (e.ergebnis === 'tor') { s.tore++; gesamt.tore++; if (e.position) s.jePosition[e.position].tore++; verlauf.push({ minute: minuteAbs(e), eigene: gesamt.tore, gegner: gesamt.gegentore }); }
      } else if (e.art === 'fehler') { eintrag(feld, key, e.nummer).fehler++; gesamt.fehler++; }
      else if (e.art === 'zeitstrafe') eintrag(feld, key, e.nummer).zeitstrafen++;
      else if (e.art === 'gelb') eintrag(feld, key, e.nummer).gelb++;
      else if (e.art === 'rot') eintrag(feld, key, e.nummer).rot++;
      else if (e.art === 'parade') { const t = eintrag(tw, key, e.nummer); t.paraden++; if (e.position) t.jePosition[e.position].paraden++; }
      else if (e.art === 'gegentor') {
        gesamt.gegentore++;
        if (e.spielerId || e.nummer != null) { const t = eintrag(tw, key, e.nummer); t.gegentore++; if (e.position) t.jePosition[e.position].gegentore++; }
        verlauf.push({ minute: minuteAbs(e), eigene: gesamt.tore, gegner: gesamt.gegentore });
      }
    }
    for (const s of feld.values()) s.quote = s.wuerfe ? s.tore / s.wuerfe : 0;
    for (const t of tw.values()) { const n = t.paraden + t.gegentore; t.quote = n ? t.paraden / n : 0; }
    gesamt.quote = gesamt.wuerfe ? gesamt.tore / gesamt.wuerfe : 0;
    const sortNr = (a, b) => (a.nummer || 0) - (b.nummer || 0);
    return { spieler: Array.from(feld.values()).sort(sortNr), torhueter: Array.from(tw.values()).sort(sortNr), gesamt, verlauf };
  }

  return { ZONEN, TORZONEN, feldZone, torZone, filtereWuerfe, wurfbild, werferUebersicht, liveAuswertung };
})();
