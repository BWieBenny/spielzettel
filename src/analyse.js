'use strict';
/* Spielzettel – Wurfbild-Erfassung: Nummernleiste, Feld (Tipp = Position, Wisch = Laufweg), Tor (Tipp = Zielpunkt), optionale Angaben */
window.SZ = window.SZ || {};
SZ.Analyse = (() => {
  const D = SZ.Daten, DB = SZ.DB, G = SZ.Grafik;
  const el = (...a) => SZ.UI.el(...a), toast = (...a) => SZ.UI.toast(...a), frage = (...a) => SZ.UI.frage(...a), formular = (...a) => SZ.UI.formular(...a);
  const TIPP_PX = 12, MAX_PUNKTE = 24, ALU_TOLERANZ = 10; // viewBox-Einheiten
  const klemm = p => ({ x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) });

  function glaette(punkte, max = MAX_PUNKTE) {
    if (punkte.length <= max) return punkte.slice();
    const out = [], schritt = (punkte.length - 1) / (max - 1);
    for (let i = 0; i < max; i++) out.push(punkte[Math.round(i * schritt)]);
    return out;
  }
  function erkenneGeste(punkte, pxProEinheit) {
    if (!punkte || !punkte.length) return null;
    const pts = punkte.map(klemm);
    let strecke = 0;
    for (let i = 1; i < pts.length; i++) strecke += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) * pxProEinheit;
    if (strecke < TIPP_PX) return { art: 'tipp', pos: pts[0] };
    const weg = glaette(pts, MAX_PUNKTE);
    return { art: 'wisch', pos: pts[pts.length - 1], laufweg: weg };
  }

  // Client-Koordinaten → viewBox-Koordinaten eines SVG mit preserveAspectRatio meet
  function svgPunkt(svg, clientX, clientY, vbW, vbH) {
    const r = svg.getBoundingClientRect();
    const s = Math.min(r.width / vbW, r.height / vbH);
    const ox = (r.width - vbW * s) / 2, oy = (r.height - vbH * s) / 2;
    return { x: (clientX - r.left - ox) / s, y: (clientY - r.top - oy) / s, skala: s };
  }

  async function neueAnalyse(gegnerId) {
    const ms = await DB.alleMannschaften();
    const gegner = ms.filter(m => !m.eigene).sort((a, b) => a.name.localeCompare(b.name));
    const alle = ms.slice().sort((a, b) => (b.eigene - a.eigene) || a.name.localeCompare(b.name));
    const w = await formular('Neue Analyse', [
      { name: 'datum', label: 'Datum des Spiels', typ: 'datum', wert: SZ.UI.heute(), pflicht: true },
      { name: 'gegner', label: 'Analysierte Mannschaft (Gegner)', typ: 'auswahl', optionen: gegner.map(m => ({ wert: m.id, text: m.name })).concat([{ wert: 'neu', text: '+ Neuer Gegner …' }]), wert: gegnerId || (gegner[0] && gegner[0].id) || 'neu' },
      { name: 'zweite', label: 'Zweite Mannschaft (optional, für Würfe beider Seiten)', typ: 'auswahl', optionen: [{ wert: '', text: '– keine –' }].concat(alle.map(m => ({ wert: m.id, text: m.name + (m.eigene ? ' (eigene)' : '') }))), wert: '' },
      { name: 'quelle', label: 'Quelle (Videolink, optional)', typ: 'text' },
      { name: 'saison', label: 'Saison (optional)', typ: 'text', platzhalter: '2026/27' }
    ], { ok: 'Erfassung starten' });
    if (!w) return null;
    let g = ms.find(m => m.id === w.gegner);
    if (!g) { g = await SZ.Mehr.neueMannschaft(false); if (!g) return null; }
    const z = w.zweite ? ms.find(m => m.id === w.zweite) : null;
    const s = D.neuesSpiel({ art: 'analyse', datum: w.datum, heimId: g.id, gastId: z ? z.id : null, heimName: g.name, gastName: z ? z.name : '', saison: w.saison || '', quelle: w.quelle || '', von: DB.einstellung('von') || '' });
    await DB.speichereSpiel(s);
    SZ.UI.gehe('#/analyse/' + s.id);
    return s.id;
  }

  async function seiteErfassung({ spielId }) {
    const spiel = await DB.holeSpiel(spielId);
    if (!spiel) return SZ.UI.leer('Analyse nicht gefunden.');
    const ms = await DB.alleMannschaften();
    const heim = ms.find(m => m.id === spiel.heimId) || null, gast = ms.find(m => m.id === spiel.gastId) || null;
    if (!heim) return SZ.UI.leer('Die analysierte Mannschaft fehlt (gelöscht?).');
    const st = { werfende: heim, gewaehlt: null, offen: null, letzter: null, optionenOffen: false, frisch: null };
    const wuerfe = () => spiel.ereignisse.filter(e => e.typ === 'wurf');
    const letzterWurf = () => { const ws = wuerfe(); return ws.length ? ws[ws.length - 1] : null; };
    st.letzter = letzterWurf();
    const andere = () => st.werfende === heim ? gast : heim;
    const speichern = () => DB.speichereSpiel(spiel);

    const root = el('div', { class: 'erfassung' });
    const titel = heim.name + (gast ? ' – ' + gast.name : '') + ' · ' + SZ.UI.datum(spiel.datum);
    const zaehler = el('span', { class: 'zaehler' });
    const kopf = el('div', { class: 'erf-kopf' },
      el('button', { class: 'knopf klein still hell', on: { click: fertig } }, '‹ Fertig'),
      el('div', { class: 'erf-titel' }, titel), zaehler);
    const nummern = el('div', { class: 'nummernleiste' });
    const feldBereich = el('div', { class: 'feld-bereich' });
    const feldSeite = el('div', { class: 'feld-seite' },
      el('button', { class: 'knopf klein gelb', on: { click: () => setzeOffen({ pos: { x: 0.5, y: 0.533 }, laufweg: [], situation: '7m' }) } }, '7 m'),
      el('button', { class: 'knopf klein gelb', on: { click: () => setzeOffen({ pos: { x: 0.5, y: 0.45 }, laufweg: [], situation: 'tempo' }) } }, 'Gegenstoß'));
    const torBereich = el('div', { class: 'tor-bereich' });
    const torAktionen = el('div', { class: 'tor-aktionen' },
      el('button', { class: 'knopf klein', on: { click: () => speichereWurf(null, null, 'geblockt') } }, 'geblockt'),
      el('button', { class: 'knopf klein still', on: { click: () => speichereWurf(null, null, null) } }, 'nicht erkennbar'));
    const optionen = el('div', { class: 'optionen' });
    const fuss = el('div', { class: 'erf-fuss' },
      el('button', { class: 'knopf klein still', on: { click: rueckgaengig } }, '↶ Rückgängig'),
      el('button', { class: 'knopf klein still', on: { click: zeigeListe } }, 'Liste'),
      gast ? el('button', { class: 'knopf klein still umschalter', on: { click: () => { st.werfende = andere(); st.gewaehlt = null; st.offen = null; zeichneAlles(); } } }, 'Werfer: ') : null);
    root.append(kopf, nummern, el('div', { class: 'feld-zeile' }, feldBereich, feldSeite), el('div', { class: 'tor-zeile' }, torBereich), torAktionen, optionen, fuss);

    function fertig() { SZ.UI.gehe('#/gegner/' + heim.id); }

    // ----- Nummernleiste -----
    function zeichneNummern() {
      nummern.innerHTML = '';
      const sp = st.werfende.spieler.slice().sort((a, b) => a.nummer - b.nummer);
      const alleW = wuerfe();
      for (const s of sp) {
        const anz = alleW.filter(w => w.spielerId === s.id).length;
        nummern.appendChild(el('button', { class: 'nummer' + (st.gewaehlt && st.gewaehlt.id === s.id ? ' aktiv' : ''), title: s.name || '', on: { click: () => { st.gewaehlt = s; zeichneNummern(); zeichneTor(); } } }, anz ? el('span', { class: 'anz' }, String(anz)) : null, el('span', { class: 'n' }, String(s.nummer)), s.name ? el('small', {}, s.name.split(' ').pop()) : null));
      }
      nummern.appendChild(el('button', { class: 'nummer nummer-neu', 'aria-label': 'Spieler anlegen', on: { click: async () => {
        const vorher = st.werfende.spieler.length;
        if (await SZ.Mehr.spielerBearbeiten(st.werfende, null)) {
          const neu = st.werfende.spieler.find(s => !sp.includes(s)) || st.werfende.spieler[vorher];
          st.gewaehlt = neu || null; zeichneNummern(); zeichneTor();
        }
      } } }, '+'));
      const um = fuss.querySelector('.umschalter'); if (um) um.textContent = 'Werfer: ' + st.werfende.name;
    }

    // ----- Feld -----
    let zeigerPunkte = null;
    function zeichneFeld() {
      const alte = wuerfe().filter(w => w.mannschaftId === st.werfende.id);
      feldBereich.innerHTML = G.feld({ wuerfe: alte, laufwege: false, klasse: 'erf-feld' });
      const svg = feldBereich.firstElementChild;
      if (st.offen) {
        const q = G.feldZuSvg(st.offen.pos);
        if (st.offen.laufweg && st.offen.laufweg.length > 1) {
          const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
          pl.setAttribute('class', 'laufweg offen-weg'); pl.setAttribute('points', st.offen.laufweg.map(p => { const s = G.feldZuSvg(p); return s.x + ',' + s.y; }).join(' '));
          svg.appendChild(pl);
        }
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('class', 'offen-markierung'); c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.setAttribute('r', 11);
        svg.appendChild(c);
      }
      svg.addEventListener('pointerdown', e => { e.preventDefault(); zeigerPunkte = [punkt(e)]; try { svg.setPointerCapture(e.pointerId); } catch (x) { /* synthetisch */ } });
      svg.addEventListener('pointermove', e => { if (zeigerPunkte) zeigerPunkte.push(punkt(e)); });
      const ende = e => {
        if (!zeigerPunkte) return;
        zeigerPunkte.push(punkt(e));
        const g = erkenneGeste(zeigerPunkte, svg.getBoundingClientRect().width);
        zeigerPunkte = null;
        if (g) setzeOffen(g.art === 'tipp' ? { pos: g.pos, laufweg: [], situation: null } : { pos: g.pos, laufweg: g.laufweg, situation: null });
      };
      svg.addEventListener('pointerup', ende);
      svg.addEventListener('pointercancel', () => { zeigerPunkte = null; });
      function punkt(e) { const p = svgPunkt(svg, e.clientX, e.clientY, G.FELD.w, G.FELD.h); return G.svgZuFeld(p.x, p.y); }
    }
    function setzeOffen(o) { st.offen = o; zeichneFeld(); }

    // ----- Tor -----
    function zeichneTor() {
      const meine = st.gewaehlt ? wuerfe().filter(w => w.spielerId === st.gewaehlt.id) : [];
      torBereich.innerHTML = G.tor({ wuerfe: meine, klasse: 'erf-tor' });
      const svg = torBereich.firstElementChild;
      if (st.frisch) { const p = svg.querySelector('.punkt[data-id="' + st.frisch + '"]'); if (p) p.classList.add('neu'); st.frisch = null; }
      let down = null;
      svg.addEventListener('pointerdown', e => { e.preventDefault(); down = { x: e.clientX, y: e.clientY }; });
      svg.addEventListener('pointerup', e => {
        if (!down) return; down = null;
        const p = svgPunkt(svg, e.clientX, e.clientY, G.TOR.w + 2 * G.TOR.rand, G.TOR.h + 2 * G.TOR.rand);
        const R = G.TOR.rand;
        let alu = null;
        const imY = p.y >= R - ALU_TOLERANZ && p.y <= R + G.TOR.h, imX = p.x >= R - ALU_TOLERANZ && p.x <= R + G.TOR.w + ALU_TOLERANZ;
        if (imY && Math.abs(p.x - R) <= ALU_TOLERANZ) { alu = 'pfostenL'; p.x = R; }
        else if (imY && Math.abs(p.x - (R + G.TOR.w)) <= ALU_TOLERANZ) { alu = 'pfostenR'; p.x = R + G.TOR.w; }
        else if (imX && Math.abs(p.y - R) <= ALU_TOLERANZ) { alu = 'latte'; p.y = R; }
        const ziel = G.svgZuTor(p.x, p.y);
        speichereWurf({ x: Math.round(ziel.x * 1000) / 1000, y: Math.round(ziel.y * 1000) / 1000 }, alu, undefined);
      });
    }

    // ----- Speichern -----
    async function speichereWurf(ziel, alu, ergebnisFest) {
      if (!st.gewaehlt) { toast('Erst Werfer wählen (Nummer oben)'); return; }
      if (!st.offen) { toast('Erst Wurfposition auf dem Feld tippen'); return; }
      const w = D.neuerWurf({ mannschaftId: st.werfende.id, spielerId: st.gewaehlt.id, nummer: st.gewaehlt.nummer, name: st.gewaehlt.name, pos: { x: Math.round(st.offen.pos.x * 1000) / 1000, y: Math.round(st.offen.pos.y * 1000) / 1000 }, ziel, alu, laufweg: st.offen.laufweg || [], situation: st.offen.situation || null, ergebnis: ergebnisFest !== undefined ? ergebnisFest : D.ergebnisAusZiel(ziel, alu), wurfarm: null });
      spiel.ereignisse.push(w);
      st.letzter = w; st.offen = null; st.frisch = w.id;
      await speichern();
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (x) { /* nicht verfügbar */ } }
      root.classList.remove('blitz'); void root.offsetWidth; root.classList.add('blitz');
      zeichneNummern(); zeichneFeld(); zeichneTor(); zeichneOptionen(); zeichneZaehler();
    }
    async function rueckgaengig() {
      const l = letzterWurf();
      if (!l) { toast('Nichts rückgängig zu machen'); return; }
      spiel.ereignisse = spiel.ereignisse.filter(e => e.id !== l.id);
      st.letzter = letzterWurf();
      await speichern();
      toast('Wurf entfernt');
      zeichneNummern(); zeichneFeld(); zeichneTor(); zeichneOptionen(); zeichneZaehler();
    }
    function zeichneZaehler() { const n = wuerfe().length; zaehler.textContent = n + (n === 1 ? ' Wurf' : ' Würfe'); }

    // ----- Optionale Angaben zum letzten Wurf -----
    function zeichneOptionen() {
      optionen.innerHTML = '';
      const w = st.letzter;
      const kopfzeile = el('button', { class: 'optionen-kopf', on: { click: () => { st.optionenOffen = !st.optionenOffen; zeichneOptionen(); } } },
        el('span', {}, w ? 'Letzter Wurf: Nr. ' + w.nummer + (w.name ? ' ' + w.name : '') + ' · ' + beschreibe(w) : 'Noch kein Wurf'),
        el('span', { class: 'auf' }, st.optionenOffen ? '▾' : '▸'));
      optionen.appendChild(kopfzeile);
      if (!st.optionenOffen || !w) return;
      const chipReihe = (titel, werte, feld, mehrfach) => el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, titel),
        el('div', { class: 'chips' }, werte.map(v => el('button', { class: 'chip' + (w[feld] === v ? ' aktiv' : ''), on: { click: async () => { w[feld] = w[feld] === v ? null : v; await speichern(); zeichneOptionen(); zeichneTor(); zeichneFeld(); } } }, D.BESCHRIFTUNG[v] || String(v)))));
      const werfende = ms.find(x => x.id === w.mannschaftId) || st.werfende;
      optionen.append(
        el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Werfer'), el('div', { class: 'chips scroll werfer-chips' }, werfende.spieler.slice().sort((a, b) => a.nummer - b.nummer).map(s => el('button', { class: 'chip' + (w.spielerId === s.id ? ' aktiv' : ''), on: { click: async () => { w.spielerId = s.id; w.nummer = s.nummer; w.name = s.name; await speichern(); zeichneNummern(); zeichneOptionen(); zeichneTor(); zeichneFeld(); } } }, String(s.nummer) + (s.name ? ' ' + s.name.split(' ').pop() : ''))))),
        el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Ergebnis'), el('div', { class: 'chips' },
          ...D.ERGEBNISSE.map(v => el('button', { class: 'chip' + (w.ergebnis === v ? ' aktiv' : ''), on: { click: async () => { w.ergebnis = w.ergebnis === v ? null : v; if (w.ergebnis !== 'alu') w.alu = null; await speichern(); zeichneOptionen(); zeichneTor(); zeichneFeld(); } } }, D.BESCHRIFTUNG[v])),
          ...D.ALU.map(v => el('button', { class: 'chip' + (w.alu === v ? ' aktiv' : ''), on: { click: async () => { if (w.alu === v) { w.alu = null; if (w.ergebnis === 'alu') w.ergebnis = null; } else { w.alu = v; w.ergebnis = 'alu'; if (w.ziel) { if (v === 'pfostenL') w.ziel.x = 0; else if (v === 'pfostenR') w.ziel.x = 1; else w.ziel.y = 0; } } await speichern(); zeichneOptionen(); zeichneTor(); } } }, D.BESCHRIFTUNG[v])))),
        chipReihe('Wurfart', D.WURFARTEN, 'wurfart'),
        el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Finte / Arm'), el('div', { class: 'chips' },
          el('button', { class: 'chip' + (w.finte ? ' aktiv' : ''), on: { click: async () => { w.finte = !w.finte; await speichern(); zeichneOptionen(); zeichneTor(); } } }, 'Finte'),
          ...D.WURFARME.map(v => el('button', { class: 'chip' + (w.wurfarm === v ? ' aktiv' : ''), on: { click: async () => { w.wurfarm = w.wurfarm === v ? null : v; await speichern(); zeichneOptionen(); } } }, D.BESCHRIFTUNG[v])))),
        chipReihe('Situation', D.SITUATIONEN, 'situation'),
        el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Zeit'), el('div', { class: 'chips' },
          ...[1, 2].map(h => el('button', { class: 'chip' + (w.halbzeit === h ? ' aktiv' : ''), on: { click: async () => { w.halbzeit = w.halbzeit === h ? null : h; await speichern(); zeichneOptionen(); } } }, h + '. HZ')),
          el('input', { class: 'minute', type: 'number', inputmode: 'numeric', min: 0, max: 90, placeholder: 'Min.', value: w.minute == null ? '' : w.minute, on: { change: async e => { w.minute = e.target.value === '' ? null : Number(e.target.value); await speichern(); } } }))));
      const tws = andere() ? andere().spieler.filter(s => s.torhueter) : [];
      if (tws.length) optionen.appendChild(el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Torhüter im Tor'), el('div', { class: 'chips' }, tws.map(t => el('button', { class: 'chip gruen' + (w.torhueterId === t.id ? ' aktiv' : ''), on: { click: async () => { w.torhueterId = w.torhueterId === t.id ? null : t.id; await speichern(); zeichneOptionen(); } } }, 'Nr. ' + t.nummer + (t.name ? ' ' + t.name : ''))))));
      optionen.appendChild(el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Notiz'), el('input', { class: 'notiz', type: 'text', placeholder: 'z. B. nach Sperre, Zielpunkt geschätzt', value: w.notiz || '', on: { change: async e => { w.notiz = e.target.value; await speichern(); } } })));
    }
    function beschreibe(w) {
      const teile = [SZ.Auswertung.feldZone(w.pos, w.situation), w.ziel ? SZ.Auswertung.torZone(w.ziel) : 'ohne Zielpunkt', w.ergebnis ? D.BESCHRIFTUNG[w.ergebnis] : 'offen', w.wurfart ? D.BESCHRIFTUNG[w.wurfart] : null, w.finte ? 'Finte' : null];
      return teile.filter(Boolean).join(' · ');
    }

    // ----- Liste -----
    function zeigeListe() {
      const ws = wuerfe();
      const inhalt = el('div', { class: 'wurfliste' }, el('h2', {}, ws.length + ' Würfe'));
      if (!ws.length) inhalt.appendChild(SZ.UI.leer('Noch keine Würfe.'));
      ws.slice().reverse().forEach((w, i) => {
        const m = ms.find(x => x.id === w.mannschaftId);
        inhalt.appendChild(el('div', { class: 'zeile wurf-zeile' },
          el('div', { class: 'haupt' }, el('div', { class: 'titel' }, '#' + (ws.length - i) + ' Nr. ' + w.nummer + (w.name ? ' ' + w.name : '') + (m && m !== heim ? ' (' + m.name + ')' : '')), el('div', { class: 'neben' }, beschreibe(w) + (w.halbzeit ? ' · ' + w.halbzeit + '. HZ' + (w.minute != null ? ' ' + w.minute + "'" : '') : ''))),
          el('button', { class: 'knopf klein still', on: { click: () => { st.letzter = w; st.optionenOffen = true; dlg.schliessen(); zeichneOptionen(); optionen.scrollIntoView({ block: 'nearest' }); } } }, 'Ändern'),
          el('button', { class: 'knopf klein still gefahr-text loeschen', 'aria-label': 'Wurf löschen', on: { click: async () => {
            const ok = await frage('Diesen Wurf löschen?', [{ text: 'Löschen', wert: 1, gefahr: true }]);
            if (!ok) return;
            spiel.ereignisse = spiel.ereignisse.filter(e => e.id !== w.id); st.letzter = letzterWurf(); await speichern();
            dlg.schliessen(); zeichneNummern(); zeichneFeld(); zeichneTor(); zeichneOptionen(); zeichneZaehler();
          } } }, '✕')));
      });
      inhalt.appendChild(el('div', { class: 'dialog-knoepfe' }, el('button', { class: 'knopf', on: { click: () => dlg.schliessen() } }, 'Schließen')));
      const dlg = SZ.UI.dialog(inhalt, { onAbbruch: () => {} });
    }

    function zeichneAlles() { zeichneNummern(); zeichneFeld(); zeichneTor(); zeichneOptionen(); zeichneZaehler(); }
    zeichneAlles();
    return root;
  }

  function routen() {
    SZ.UI.route('#/analyse/:spielId', seiteErfassung, { vollbild: true, ohneKopf: true });
  }

  return { routen, erkenneGeste, glaette, neueAnalyse, svgPunkt };
})();
