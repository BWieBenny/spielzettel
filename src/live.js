'use strict';
/* Spielzettel – Live-Statistik des eigenen Spiels: Zustand (Spielstand, Uhr, Torhüter), Erfassung mit Spielerkacheln, Auswertung */
window.SZ = window.SZ || {};
SZ.Live = (() => {
  const D = SZ.Daten, DB = SZ.DB;
  const el = (...a) => SZ.UI.el(...a), toast = (...a) => SZ.UI.toast(...a), frage = (...a) => SZ.UI.frage(...a);
  const POS_TEXT = { aussen: 'Außen', rueckraum: 'Rückraum', kreis: 'Kreis', '7m': '7 m', gegenstoss: 'Gegenstoß' };
  const ERG_TEXT = { tor: 'Tor', gehalten: 'gehalten', vorbei: 'vorbei', geblockt: 'geblockt', alu: 'Pfosten/Latte' };
  const ART_TEXT = { wurf: 'Wurf', fehler: 'Technischer Fehler', zeitstrafe: '2 Minuten', gelb: 'Gelbe Karte', rot: 'Rote Karte', parade: 'Parade', gegentor: 'Gegentor', wechsel: 'Torwartwechsel', halbzeit: 'Halbzeit' };
  const CHIPS_MS = 3000;

  // ---------- reine Zustandsfunktionen ----------
  function leereUhr() { return { laeuft: false, startIso: null, summeSekunden: 0 }; }
  function gespielt(spiel, jetztMs) {
    const u = spiel.uhr || leereUhr();
    let s = u.summeSekunden || 0;
    if (u.laeuft && u.startIso) s += Math.max(0, Math.floor((jetztMs - Date.parse(u.startIso)) / 1000));
    return s;
  }
  function zustand(spiel, jetztMs = Date.now()) {
    let eigene = 0, gegner = 0, halbzeit = 1, imTor = null;
    for (const e of spiel.ereignisse || []) {
      if (e.typ !== 'live') continue;
      if (e.art === 'wurf' && e.ergebnis === 'tor') eigene++;
      else if (e.art === 'gegentor') gegner++;
      else if (e.art === 'halbzeit') halbzeit = 2;
      else if (e.art === 'wechsel') imTor = e.spielerId || null;
    }
    const u = spiel.uhr || leereUhr();
    return { eigene, gegner, halbzeit, imTor, laufend: !!u.laeuft, gespielteSekunden: gespielt(spiel, jetztMs) };
  }
  function uhrStart(spiel, jetztMs = Date.now()) {
    const u = spiel.uhr = spiel.uhr || leereUhr();
    if (u.laeuft) return;
    u.laeuft = true; u.startIso = new Date(jetztMs).toISOString();
  }
  function uhrPause(spiel, jetztMs = Date.now()) {
    const u = spiel.uhr = spiel.uhr || leereUhr();
    if (!u.laeuft) return;
    u.summeSekunden = gespielt(spiel, jetztMs); u.laeuft = false; u.startIso = null;
  }
  function uhrSetze(spiel, sekunden) { spiel.uhr = { laeuft: false, startIso: null, summeSekunden: Math.max(0, sekunden | 0) }; }
  function fuegeEreignisHinzu(spiel, { art, spielerId = null, nummer = null, ergebnis = null, position = null }, jetztMs = Date.now()) {
    const z = zustand(spiel, jetztMs);
    const rel = Math.max(0, z.gespielteSekunden - (z.halbzeit === 2 ? 1800 : 0));
    const e = D.neuesLiveEreignis({ art, spielerId, nummer, ergebnis, position, halbzeit: z.halbzeit, minute: Math.floor(rel / 60), sekunde: rel % 60 });
    spiel.ereignisse.push(e);
    return e;
  }
  function entferneLetztes(spiel) {
    for (let i = spiel.ereignisse.length - 1; i >= 0; i--) if (spiel.ereignisse[i].typ === 'live') return spiel.ereignisse.splice(i, 1)[0];
    return null;
  }
  function formatZeit(sek) { sek = Math.max(0, sek | 0); return String(Math.floor(sek / 60)).padStart(2, '0') + ':' + String(sek % 60).padStart(2, '0'); }

  // ---------- Neues Spiel ----------
  async function neuesSpiel() {
    const ms = await DB.alleMannschaften();
    const eigene = ms.filter(m => m.eigene);
    if (!eigene.length) { toast('Lege zuerst unter „Mehr“ deine eigene Mannschaft mit Kader an.', 4000); return null; }
    const w = await SZ.UI.formular('Neues Spiel', [
      { name: 'eigene', label: 'Eigene Mannschaft', typ: 'auswahl', optionen: eigene.map(m => ({ wert: m.id, text: m.name })), wert: eigene[0].id },
      { name: 'gegner', label: 'Gegner', typ: 'text', pflicht: true, platzhalter: 'z. B. HSG Musterstadt' },
      { name: 'datum', label: 'Datum', typ: 'datum', wert: SZ.UI.heute(), pflicht: true },
      { name: 'saison', label: 'Saison (optional)', typ: 'text', platzhalter: '2026/27' },
      { name: 'heimspiel', label: 'Heimspiel (sonst auswärts: Gegner steht links)', typ: 'schalter', wert: true }
    ], { ok: 'Weiter' });
    if (!w) return null;
    const m = eigene.find(x => x.id === w.eigene) || eigene[0];
    if (!m.spieler.length) { toast('Die Mannschaft hat noch keinen Kader (unter „Mehr“ anlegen).', 4000); return null; }
    const kader = await kaderWaehlen(m);
    if (!kader) return null;
    const s = D.neuesSpiel({ art: 'live', datum: w.datum, heimId: m.id, heimName: m.name, gastName: w.gegner.trim(), saison: w.saison || '', von: DB.einstellung('von') || '' });
    s.kader = kader.ids; s.uhr = leereUhr(); s.ort = w.heimspiel === false ? 'auswaerts' : 'heim';
    if (kader.imTor) s.ereignisse.push(D.neuesLiveEreignis({ art: 'wechsel', spielerId: kader.imTor, halbzeit: 1, minute: 0, sekunde: 0 }));
    await DB.speichereSpiel(s);
    SZ.UI.gehe('#/live/' + s.id);
    return s.id;
  }
  function kaderWaehlen(m) {
    return new Promise(resolve => {
      const gewaehlt = new Set(m.spieler.map(s => s.id));
      let imTor = (m.spieler.find(s => s.torhueter) || {}).id || null;
      const inhalt = el('div', { class: 'kaderwahl' }, el('h2', {}, 'Wer spielt heute?'), el('p', { class: 'hinweis' }, 'Antippen zum Abwählen. Torhüter grün.'));
      const raster = el('div', { class: 'spieler-raster' });
      const torwahl = el('div', { class: 'im-tor-wahl' });
      const zeichne = () => {
        raster.innerHTML = '';
        torwahl.innerHTML = '';
        const tws = m.spieler.filter(x => x.torhueter && gewaehlt.has(x.id)).sort((a, b) => a.nummer - b.nummer);
        if (tws.length) torwahl.append(el('span', { class: 'optionen-titel' }, 'Im Tor zu Beginn'), el('div', { class: 'chips' }, tws.map(t => el('button', { class: 'chip' + (imTor === t.id ? ' aktiv' : ''), on: { click: () => { imTor = t.id; zeichne(); } } }, 'Nr. ' + t.nummer + (t.name ? ' ' + t.name : '')))));
        for (const s of m.spieler.slice().sort((a, b) => a.nummer - b.nummer)) raster.appendChild(el('button', { class: 'kachel' + (s.torhueter ? ' tw' : '') + (gewaehlt.has(s.id) ? ' aktiv' : '') + (imTor === s.id ? ' im-tor' : ''), data: { nummer: s.nummer }, on: { click: () => {
          if (gewaehlt.has(s.id)) gewaehlt.delete(s.id); else gewaehlt.add(s.id);
          const tws = m.spieler.filter(x => x.torhueter && gewaehlt.has(x.id));
          if (!tws.some(x => x.id === imTor)) imTor = tws.length ? tws[0].id : null;
          zeichne();
        } } }, el('span', { class: 'n' }, String(s.nummer)), el('small', {}, s.name || (s.torhueter ? 'TW' : ''))));
      };
      zeichne();
      inhalt.append(raster, torwahl, el('div', { class: 'dialog-knoepfe' },
        el('button', { class: 'knopf still', on: { click: () => { dlg.schliessen(); resolve(null); } } }, 'Abbrechen'),
        el('button', { class: 'knopf', on: { click: () => { if (!gewaehlt.size) { toast('Mindestens ein Spieler'); return; } dlg.schliessen(); resolve({ ids: Array.from(gewaehlt), imTor }); } } }, 'Spiel starten')));
      const dlg = SZ.UI.dialog(inhalt, { onAbbruch: () => resolve(null) });
    });
  }

  // Heim/Auswärts: auswärts steht der Gegner links (Handball-Konvention Heim:Gast)
  function standText(spiel, z) { return spiel.ort === 'auswaerts' ? z.gegner + ':' + z.eigene : z.eigene + ':' + z.gegner; }
  function namenText(spiel, eigenerName) { const e = eigenerName || 'Eigene', g = spiel.gastName || '?'; return spiel.ort === 'auswaerts' ? g + ' – ' + e : e + ' – ' + g; }

  // ---------- Übersicht ----------
  async function seiteLive() {
    const spiele = (await DB.alleSpiele()).filter(s => s.art === 'live');
    const wrap = el('div', { class: 'live-uebersicht' });
    if (!spiele.length) { wrap.appendChild(SZ.UI.leer('Noch kein Live-Spiel. Vor dem Anpfiff anlegen, Kader ankreuzen, Torhüter wählen, los.', { knopf: 'Neues Spiel', on: neuesSpiel })); return wrap; }
    wrap.appendChild(el('div', { class: 'knopf-reihe' }, el('button', { class: 'knopf gruen', on: { click: neuesSpiel } }, 'Neues Spiel')));
    const k = el('div', { class: 'karte' });
    for (const s of spiele) {
      const z = zustand(s);
      k.appendChild(el('div', { class: 'zeile tippbar live-zeile', on: { click: () => SZ.UI.gehe('#/live/' + s.id + '/auswertung') } },
        el('span', { class: 'stand-chip' }, standText(s, z)),
        el('div', { class: 'haupt' }, el('div', { class: 'titel' }, namenText(s, s.heimName)), el('div', { class: 'neben' }, SZ.UI.datum(s.datum) + ' · ' + s.ereignisse.filter(e => e.typ === 'live').length + ' Ereignisse' + (z.laufend ? ' · läuft' : ''))),
        el('button', { class: 'knopf klein still', on: { click: e => { e.stopPropagation(); SZ.UI.gehe('#/live/' + s.id); } } }, 'Erfassen')));
    }
    wrap.appendChild(k);
    return wrap;
  }

  // ---------- Erfassung ----------
  async function seiteErfassung({ spielId }) {
    const spiel = await DB.holeSpiel(spielId);
    if (!spiel || spiel.art !== 'live') return SZ.UI.leer('Spiel nicht gefunden.');
    spiel.uhr = spiel.uhr || leereUhr();
    const ms = await DB.alleMannschaften();
    const m = ms.find(x => x.id === spiel.heimId) || { name: spiel.heimName, spieler: [] };
    const kaderIds = Array.isArray(spiel.kader) && spiel.kader.length ? spiel.kader : m.spieler.map(s => s.id);
    const kader = m.spieler.filter(s => kaderIds.includes(s.id)).sort((a, b) => a.nummer - b.nummer);
    const feld = kader.filter(s => !s.torhueter), tws = kader.filter(s => s.torhueter);
    const byId = id => m.spieler.find(s => s.id === id) || null;
    const name = s => s ? 'Nr. ' + s.nummer + (s.name ? ' ' + s.name : '') : '–';
    const speichern = () => DB.speichereSpiel(spiel);
    let gewaehlt = null, chipsTimer = null;

    const root = el('div', { class: 'live-erfassung' });
    const spielstand = el('div', { class: 'spielstand' }), uhr = el('button', { class: 'uhr', on: { click: uhrStellen } }), hz = el('span', { class: 'halbzeit-anzeige' });
    const startKnopf = el('button', { class: 'knopf klein gelb', on: { click: async () => { const z = zustand(spiel); if (z.laufend) uhrPause(spiel); else uhrStart(spiel); await speichern(); zeichneKopf(); } } });
    const kopf = el('div', { class: 'live-kopf' },
      el('button', { class: 'knopf klein still hell', on: { click: async () => { uhrPause(spiel); await speichern(); SZ.UI.gehe('#/live/' + spiel.id + '/auswertung'); } } }, 'Fertig'),
      el('div', { class: 'mitte' }, el('div', { class: 'namen' }, namenText(spiel, m.name)), spielstand, el('div', { class: 'zeit' }, hz, uhr)),
      el('div', { class: 'rechts' }, startKnopf, el('button', { class: 'knopf klein still hell', on: { click: halbzeitWechsel } }, '2. Halbzeit')));
    const twBlock = el('div', { class: 'torhueter-block' });
    const raster = el('div', { class: 'spieler-raster' });
    const aktionen = el('div', { class: 'aktions-platz' });
    const chips = el('div', { class: 'chips-platz' });
    const zuletzt = el('div', { class: 'zuletzt-platz' });
    const fuss = el('div', { class: 'erf-fuss' },
      el('button', { class: 'knopf klein still', on: { click: rueckgaengig } }, '↶ Rückgängig'),
      el('button', { class: 'knopf klein still', on: { click: () => zeigeEreignisse() } }, 'Ereignisse'));
    root.append(kopf, twBlock, raster, aktionen, chips, zuletzt, fuss);

    function zeichneKopf() {
      const z = zustand(spiel);
      spielstand.textContent = standText(spiel, z);
      hz.textContent = z.halbzeit + '. HZ';
      uhr.textContent = formatZeit(z.gespielteSekunden);
      startKnopf.textContent = z.laufend ? 'Pause' : 'Start';
      uhr.classList.toggle('laeuft', z.laufend);
    }
    const tick = setInterval(() => { if (!document.body.contains(root)) { clearInterval(tick); return; } if (zustand(spiel).laufend) zeichneKopf(); }, 250);
    async function uhrStellen() {
      const z = zustand(spiel);
      const w = await SZ.UI.formular('Spieluhr stellen', [{ name: 'min', label: 'Minute (gesamt, 2. HZ ab 30)', typ: 'zahl', wert: Math.floor(z.gespielteSekunden / 60), pflicht: true }, { name: 'sek', label: 'Sekunde', typ: 'zahl', wert: z.gespielteSekunden % 60 }], { ok: 'Stellen' });
      if (!w) return;
      const lief = z.laufend; uhrSetze(spiel, Number(w.min) * 60 + Number(w.sek || 0)); if (lief) uhrStart(spiel);
      await speichern(); zeichneKopf();
    }
    async function halbzeitWechsel() {
      const z = zustand(spiel);
      if (z.halbzeit === 2) { toast('Die 2. Halbzeit läuft schon'); return; }
      if (!await frage('Erste Halbzeit beenden? Die Uhr wird auf 30:00 gestellt und pausiert.', [{ text: 'Ja', wert: 1 }])) return;
      uhrPause(spiel); fuegeEreignisHinzu(spiel, { art: 'halbzeit' }); uhrSetze(spiel, 1800);
      await speichern(); toast('2. Halbzeit – Start drücken, wenn es weitergeht'); zeichneAlles();
    }
    function zeichneTw() {
      const z = zustand(spiel); const tw = byId(z.imTor);
      twBlock.innerHTML = '';
      twBlock.append(
        el('div', { class: 'tw-name' }, el('span', { class: 'optionen-titel' }, 'Im Tor'), el('b', {}, tw ? name(tw) : 'kein Torhüter gewählt'), tw ? el('span', { class: 'tw-stat' }, twStatistik(tw)) : null),
        el('button', { class: 'knopf gruen gross', on: { click: () => ereignis({ art: 'parade', spielerId: z.imTor, nummer: tw ? tw.nummer : null }, true) } }, 'Parade'),
        el('button', { class: 'knopf gefahr gross', on: { click: () => ereignis({ art: 'gegentor', spielerId: z.imTor, nummer: tw ? tw.nummer : null }, true) } }, 'Gegentor'),
        el('button', { class: 'knopf still wechsel', on: { click: async () => {
          const opt = tws.filter(t => t.id !== z.imTor).map(t => ({ text: name(t), wert: t.id }));
          if (!opt.length) { toast('Kein zweiter Torhüter im Kader'); return; }
          const w = await frage('Wer geht ins Tor?', opt); if (!w) return;
          fuegeEreignisHinzu(spiel, { art: 'wechsel', spielerId: w, nummer: byId(w).nummer }); await speichern(); zeichneAlles();
        } } }, 'Wechsel'));
    }
    function twStatistik(tw) {
      let p = 0, g = 0;
      for (const e of spiel.ereignisse) { if (e.typ !== 'live' || e.spielerId !== tw.id) continue; if (e.art === 'parade') p++; else if (e.art === 'gegentor') g++; }
      return p + ' Paraden · ' + g + ' Gegentore' + (p + g ? ' · ' + Math.round(p / (p + g) * 100) + ' %' : '');
    }
    function statistik(s) {
      const o = { w: 0, t: 0, f: 0, z: 0, g: 0, r: 0 };
      for (const e of spiel.ereignisse) {
        if (e.typ !== 'live' || e.spielerId !== s.id) continue;
        if (e.art === 'wurf') { o.w++; if (e.ergebnis === 'tor') o.t++; } else if (e.art === 'fehler') o.f++; else if (e.art === 'zeitstrafe') o.z++; else if (e.art === 'gelb') o.g++; else if (e.art === 'rot') o.r++;
      }
      return o;
    }
    function zeichneRaster() {
      raster.innerHTML = '';
      if (!feld.length) raster.appendChild(SZ.UI.leer('Keine Feldspieler im Kader.'));
      for (const s of feld) {
        const st = statistik(s);
        raster.appendChild(el('button', { class: 'kachel' + (gewaehlt === s ? ' aktiv' : '') + (st.r ? ' raus' : ''), data: { nummer: s.nummer }, on: { click: () => { gewaehlt = gewaehlt === s ? null : s; zeichneRaster(); zeichneAktionen(); } } },
          el('span', { class: 'n' }, String(s.nummer)), el('small', {}, s.name || ''),
          el('span', { class: 'stat' }, st.t + '/' + st.w, st.f ? el('em', {}, 'F ' + st.f) : null, st.z ? el('em', { class: 'zwei' }, '2′' + (st.z > 1 ? '×' + st.z : '')) : null, st.g ? el('em', { class: 'gelb' }, '▮') : null, st.r ? el('em', { class: 'rot' }, '▮') : null)));
      }
    }
    function zeichneAktionen() {
      aktionen.innerHTML = '';
      if (!gewaehlt) return;
      const s = gewaehlt;
      const e = (art, ergebnis) => () => ereignis({ art, spielerId: s.id, nummer: s.nummer, ergebnis }, art === 'wurf');
      aktionen.appendChild(el('div', { class: 'aktionsleiste' },
        el('div', { class: 'wer' }, name(s)),
        el('div', { class: 'reihe' }, el('button', { class: 'knopf gruen', on: { click: e('wurf', 'tor') } }, 'Tor'), el('button', { class: 'knopf', on: { click: e('wurf', 'gehalten') } }, 'gehalten'), el('button', { class: 'knopf', on: { click: e('wurf', 'vorbei') } }, 'vorbei'), el('button', { class: 'knopf', on: { click: e('wurf', 'alu') } }, 'Pfosten'), el('button', { class: 'knopf', on: { click: e('wurf', 'geblockt') } }, 'geblockt')),
        el('div', { class: 'reihe' }, el('button', { class: 'knopf still', on: { click: e('fehler') } }, 'Fehler'), el('button', { class: 'knopf still', on: { click: e('zeitstrafe') } }, '2 min'), el('button', { class: 'knopf still karte-gelb', on: { click: e('gelb') } }, 'gelb'), el('button', { class: 'knopf still karte-rot', on: { click: e('rot') } }, 'rot'), el('button', { class: 'knopf still', on: { click: () => { gewaehlt = null; zeichneRaster(); zeichneAktionen(); } } }, 'Abbrechen'))));
    }
    async function ereignis(daten, mitPosition) {
      if ((daten.art === 'parade' || daten.art === 'gegentor') && !daten.spielerId && tws.length) { toast('Erst Torhüter per „Wechsel“ wählen'); if (daten.art === 'parade') return; }
      const ev = fuegeEreignisHinzu(spiel, daten);
      await speichern();
      gewaehlt = null;
      zeichneKopf(); zeichneTw(); zeichneRaster(); zeichneAktionen(); zeichneZuletzt();
      if (mitPosition) zeigeChips(ev); else versteckeChips();
    }
    // Letzte erfasste Aktion (ohne Wechsel/Halbzeit) als Zeile mit „Ändern“
    function zeichneZuletzt() {
      zuletzt.innerHTML = '';
      const evs = spiel.ereignisse.filter(e => e.typ === 'live' && e.art !== 'wechsel' && e.art !== 'halbzeit');
      const e = evs[evs.length - 1]; if (!e) return;
      zuletzt.appendChild(el('div', { class: 'zuletzt' }, el('span', { class: 'optionen-titel' }, 'Zuletzt'), el('div', { class: 'haupt' }, beschreibe(e)),
        el('button', { class: 'knopf klein still', on: { click: () => aendern(e) } }, 'Ändern')));
    }
    // Ergebnis, Position oder Löschen eines Ereignisses; schließt nach jeder Änderung und zeichnet neu
    function aendern(e, nachher) {
      const inhalt = el('div', { class: 'ereignis-aendern' }, el('h2', {}, 'Ändern'), el('p', { class: 'hinweis' }, beschreibe(e)));
      const fertig = async () => { await speichern(); versteckeChips(); dlg.schliessen(); zeichneAlles(); if (nachher) nachher(); };
      const zurueck = () => { dlg.schliessen(); if (nachher) nachher(); };
      if (e.art === 'wurf') inhalt.appendChild(el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Ergebnis'), el('div', { class: 'chips' }, D.ERGEBNISSE.map(x => el('button', { class: 'chip' + (e.ergebnis === x ? ' aktiv' : ''), on: { click: () => { e.ergebnis = x; fertig(); } } }, ERG_TEXT[x])))));
      if (e.art === 'wurf' || e.art === 'parade' || e.art === 'gegentor') inhalt.appendChild(el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Woher?'), el('div', { class: 'chips' }, D.LIVE_POSITIONEN.map(p => el('button', { class: 'chip' + (e.position === p ? ' aktiv' : ''), on: { click: () => { e.position = e.position === p ? null : p; fertig(); } } }, POS_TEXT[p])))));
      if (e.art === 'wurf' || e.art === 'fehler' || e.art === 'zeitstrafe' || e.art === 'gelb' || e.art === 'rot') {
        const andere = feld.filter(s => s.id !== e.spielerId);
        if (andere.length) inhalt.appendChild(el('div', { class: 'optionen-gruppe' }, el('span', { class: 'optionen-titel' }, 'Anderer Spieler'), el('div', { class: 'chips scroll' }, andere.map(s => el('button', { class: 'chip', on: { click: () => { e.spielerId = s.id; e.nummer = s.nummer; fertig(); } } }, String(s.nummer) + (s.name ? ' ' + s.name : ''))))));
      }
      inhalt.appendChild(el('div', { class: 'dialog-knoepfe' },
        el('button', { class: 'knopf still gefahr-text', on: { click: async () => { if (!await frage('„' + beschreibe(e) + '“ löschen?', [{ text: 'Löschen', wert: 1, gefahr: true }])) return; spiel.ereignisse = spiel.ereignisse.filter(x => x.id !== e.id); fertig(); } } }, 'Löschen'),
        el('button', { class: 'knopf', on: { click: zurueck } }, 'Schließen')));
      const dlg = SZ.UI.dialog(inhalt, { onAbbruch: () => { if (nachher) nachher(); } });
    }
    function zeigeChips(ev) {
      versteckeChips();
      chips.appendChild(el('div', { class: 'positionschips' }, el('span', { class: 'optionen-titel' }, 'Woher? (optional)'), el('div', { class: 'chips' }, D.LIVE_POSITIONEN.map(p => el('button', { class: 'chip', on: { click: async () => { ev.position = p; await speichern(); versteckeChips(); toast(ART_TEXT[ev.art] + ' · ' + POS_TEXT[p], 1200); } } }, POS_TEXT[p])))));
      chipsTimer = setTimeout(versteckeChips, CHIPS_MS);
    }
    function versteckeChips() { if (chipsTimer) clearTimeout(chipsTimer); chipsTimer = null; chips.innerHTML = ''; }
    async function rueckgaengig() {
      const e = entferneLetztes(spiel);
      if (!e) { toast('Nichts rückgängig zu machen'); return; }
      if (e.art === 'halbzeit') uhrSetze(spiel, Math.min(zustand(spiel).gespielteSekunden, 1799));
      await speichern(); versteckeChips(); toast(ART_TEXT[e.art] + ' entfernt'); zeichneAlles();
    }
    function beschreibe(e) {
      const s = byId(e.spielerId);
      return [e.halbzeit + '. HZ ' + formatZeit((e.minute || 0) * 60 + (e.sekunde || 0)), ART_TEXT[e.art] || e.art, e.ergebnis ? ERG_TEXT[e.ergebnis] || e.ergebnis : null, s ? name(s) : (e.nummer != null ? 'Nr. ' + e.nummer : null), e.position ? POS_TEXT[e.position] : null].filter(Boolean).join(' · ');
    }
    function zeigeEreignisse() {
      const evs = spiel.ereignisse.filter(e => e.typ === 'live');
      const inhalt = el('div', { class: 'ereignisliste' }, el('h2', {}, evs.length + ' Ereignisse'));
      if (!evs.length) inhalt.appendChild(SZ.UI.leer('Noch nichts erfasst.'));
      for (const e of evs.slice().reverse()) inhalt.appendChild(el('div', { class: 'zeile ereignis-zeile' }, el('div', { class: 'haupt' }, beschreibe(e)),
        e.art !== 'halbzeit' && e.art !== 'wechsel' ? el('button', { class: 'knopf klein still', on: { click: () => { dlg.schliessen(); aendern(e, zeigeEreignisse); } } }, 'Ändern') : null,
        el('button', { class: 'knopf klein still gefahr-text loeschen', 'aria-label': 'Ereignis löschen', on: { click: async () => {
          if (!await frage('„' + beschreibe(e) + '“ löschen?', [{ text: 'Löschen', wert: 1, gefahr: true }])) return;
          spiel.ereignisse = spiel.ereignisse.filter(x => x.id !== e.id); await speichern(); dlg.schliessen(); zeichneAlles();
        } } }, '✕')));
      inhalt.appendChild(el('div', { class: 'dialog-knoepfe' }, el('button', { class: 'knopf', on: { click: () => dlg.schliessen() } }, 'Schließen')));
      const dlg = SZ.UI.dialog(inhalt, { onAbbruch: () => {} });
    }
    function zeichneAlles() { zeichneKopf(); zeichneTw(); zeichneRaster(); zeichneAktionen(); zeichneZuletzt(); }
    zeichneAlles();
    return root;
  }

  // ---------- Auswertung ----------
  async function seiteAuswertung({ spielId }) {
    const spiel = await DB.holeSpiel(spielId);
    if (!spiel || spiel.art !== 'live') return SZ.UI.leer('Spiel nicht gefunden.');
    const ms = await DB.alleMannschaften();
    const m = ms.find(x => x.id === spiel.heimId) || { name: spiel.heimName, spieler: [] };
    const a = SZ.Auswertung.liveAuswertung(spiel, m);
    const z = zustand(spiel);
    const wrap = el('div', { class: 'auswertung' });
    wrap.appendChild(el('div', { class: 'karte endstand' },
      el('div', { class: 'namen' }, namenText(spiel, m.name)),
      el('div', { class: 'stand' }, standText(spiel, z)),
      el('div', { class: 'neben' }, SZ.UI.datum(spiel.datum) + ' · ' + a.gesamt.wuerfe + ' Würfe · Quote ' + SZ.UI.prozent(a.gesamt.quote) + ' · ' + a.gesamt.fehler + ' technische Fehler'),
      el('div', { html: SZ.Grafik.verlauf(a.verlauf) }),
      el('div', { class: 'knopf-reihe' }, el('button', { class: 'knopf still', on: { click: () => SZ.UI.gehe('#/live/' + spiel.id) } }, 'Weiter erfassen'), el('button', { class: 'knopf still', on: { click: () => window.print() } }, 'Drucken'), el('button', { class: 'knopf', on: { click: () => SZ.Spiele.teile([spiel.id]) } }, 'Teilen'))));
    const posZeile = jp => D.LIVE_POSITIONEN.some(p => jp[p].wuerfe || jp[p].paraden || jp[p].gegentore) ? el('div', { class: 'neben' }, D.LIVE_POSITIONEN.filter(p => jp[p].wuerfe || jp[p].paraden || jp[p].gegentore).map(p => POS_TEXT[p] + ' ' + (jp[p].wuerfe ? jp[p].tore + '/' + jp[p].wuerfe : jp[p].paraden + '/' + (jp[p].paraden + jp[p].gegentore))).join(' · ')) : null;
    const twK = el('div', { class: 'karte auswertung-torhueter' }, el('h2', {}, 'Torhüter'));
    if (!a.torhueter.length) twK.appendChild(SZ.UI.leer('Keine Paraden oder Gegentore erfasst.'));
    for (const t of a.torhueter) twK.appendChild(el('div', { class: 'zeile' }, el('div', { class: 'haupt' }, el('div', { class: 'titel' }, 'Nr. ' + t.nummer + (t.name ? ' ' + t.name : '')), el('div', { class: 'neben' }, t.paraden + ' Paraden · ' + t.gegentore + ' Gegentore'), posZeile(t.jePosition)), el('span', { class: 'quote gruen' }, SZ.UI.prozent(t.quote))));
    wrap.appendChild(twK);
    const spK = el('div', { class: 'karte auswertung-spieler' }, el('h2', {}, 'Feldspieler'));
    if (!a.spieler.length) spK.appendChild(SZ.UI.leer('Keine Würfe erfasst.'));
    for (const s of a.spieler) spK.appendChild(el('div', { class: 'zeile' }, el('div', { class: 'haupt' }, el('div', { class: 'titel' }, 'Nr. ' + s.nummer + (s.name ? ' ' + s.name : '')), el('div', { class: 'neben' }, s.tore + '/' + s.wuerfe + ' Tore · ' + s.fehler + ' Fehler' + (s.zeitstrafen ? ' · ' + s.zeitstrafen + '× 2 min' : '') + (s.gelb ? ' · gelb' : '') + (s.rot ? ' · rot' : '')), posZeile(s.jePosition)), el('span', { class: 'quote' }, s.wuerfe ? SZ.UI.prozent(s.quote) : '–')));
    wrap.appendChild(spK);
    return wrap;
  }

  function routen() {
    SZ.UI.route('#/live', seiteLive, { titel: 'Live' });
    SZ.UI.route('#/live/:spielId', seiteErfassung, { vollbild: true, ohneKopf: true });
    SZ.UI.route('#/live/:spielId/auswertung', seiteAuswertung, { titel: 'Spielbericht', zurueck: '#/live' });
  }
  return { routen, zustand, uhrStart, uhrPause, uhrSetze, fuegeEreignisHinzu, entferneLetztes, formatZeit, neuesSpiel, standText, namenText, POS_TEXT };
})();
