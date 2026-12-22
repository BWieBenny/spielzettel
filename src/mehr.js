'use strict';
/* Spielzettel – Mehr: Mannschaften und Kader, Spieler zusammenführen, Kurzname, Speicherstatus, Sicherung, Dateien teilen/lesen */
window.SZ = window.SZ || {};
SZ.Mehr = (() => {
  const { el, frage, formular, toast, leer } = SZ.UI;
  const D = SZ.Daten, DB = SZ.DB;

  // ---------- Dateien ----------
  async function teileDateien(files) {
    try {
      if (navigator.canShare && navigator.share && navigator.canShare({ files })) { await navigator.share({ files }); return 'geteilt'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'abgebrochen'; }
    for (const f of files) {
      const url = URL.createObjectURL(f);
      const a = el('a', { href: url, download: f.name, style: { display: 'none' } });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    return 'heruntergeladen';
  }
  function teileDatei(obj, name) {
    return SZ.Mehr.teileDateien([new File([JSON.stringify(obj, null, 1)], name, { type: 'application/json' })]);
  }
  async function leseDatei(file) {
    const text = await file.text();
    let obj;
    try { obj = JSON.parse(text); } catch (e) { throw new Error('Die Datei ist kein lesbares JSON: ' + (e && e.message || e)); }
    const p = D.pruefeDatei(obj);
    if (!p.ok) throw new Error(p.fehler.slice(0, 8).join('\n') + (p.fehler.length > 8 ? '\n… und ' + (p.fehler.length - 8) + ' weitere' : ''));
    return obj;
  }
  function dateiWaehlen({ mehrere = false } = {}) {
    return new Promise(res => {
      const inp = el('input', { type: 'file', accept: '.json,application/json', multiple: mehrere, style: { display: 'none' } });
      inp.addEventListener('change', () => { const fs = Array.from(inp.files || []); inp.remove(); res(fs); });
      document.body.appendChild(inp); inp.click();
    });
  }

  // ---------- Zusammenführen ----------
  function fuehreSpielerZusammen(mannschaft, spiele, behaltenId, wegId) {
    const m = D.klon(mannschaft);
    const behalten = m.spieler.find(s => s.id === behaltenId), weg = m.spieler.find(s => s.id === wegId);
    if (!behalten || !weg) return { mannschaft: m, spiele: D.klon(spiele), geaenderteSpiele: [] };
    if (!behalten.name && weg.name) behalten.name = weg.name;
    if (!behalten.position && weg.position) behalten.position = weg.position;
    if (!behalten.wurfarm && weg.wurfarm) behalten.wurfarm = weg.wurfarm;
    behalten.torhueter = behalten.torhueter || weg.torhueter;
    for (const n of weg.notizen || []) {
      const alt = behalten.notizen.find(x => x.von === n.von);
      if (!alt) behalten.notizen.push(n); else if ((n.geaendert || '') > (alt.geaendert || '')) { alt.text = n.text; alt.geaendert = n.geaendert; }
    }
    m.spieler = m.spieler.filter(s => s.id !== wegId);
    const geaenderteSpiele = [];
    const neueSpiele = D.klon(spiele).map(s => {
      let dirty = false;
      for (const e of s.ereignisse || []) {
        if (e.spielerId === wegId) { e.spielerId = behaltenId; dirty = true; }
        if (e.torhueterId === wegId) { e.torhueterId = behaltenId; dirty = true; }
      }
      if (Array.isArray(s.kader) && s.kader.includes(wegId)) { s.kader = Array.from(new Set(s.kader.map(x => x === wegId ? behaltenId : x))); dirty = true; }
      if (dirty) geaenderteSpiele.push(s.id);
      return s;
    });
    return { mannschaft: m, spiele: neueSpiele, geaenderteSpiele };
  }

  // ---------- Sicherung ----------
  async function sicherungTeilen() {
    const [mannschaften, spiele] = [await DB.alleMannschaften(), await DB.alleSpiele()];
    const obj = D.exportiere({ mannschaften, spiele, von: DB.einstellung('von') || '', sicherung: true });
    const r = await teileDatei(obj, D.dateiname(spiele, true));
    if (r !== 'abgebrochen') toast(r === 'geteilt' ? 'Sicherung geteilt' : 'Sicherung heruntergeladen');
  }
  // Musterspiel: zuerst die von build.sh in index.html eingebettete Fassung (läuft auch als Einzeldatei ohne Server), sonst die Datei aus docs/
  function musterspielEingebettet() {
    const tag = document.getElementById('musterspiel-daten');
    if (!tag) return null;
    try { return JSON.parse(tag.textContent); } catch (e) { return null; }
  }
  async function musterspielLaden() {
    let obj = musterspielEingebettet();
    if (!obj) {
      try { const r = await fetch(SZ.Mehr.musterspielUrl); if (!r.ok) throw new Error('HTTP ' + r.status); obj = await r.json(); }
      catch (e) { toast('Musterspiel nicht ladbar (' + e.message + ') – einmal mit Netz öffnen', 4000); return null; }
    }
    return SZ.Spiele.einlesen(obj);
  }
  async function sicherungEinlesen(file) {
    let obj;
    try { obj = await leseDatei(file); } catch (e) { await frage('Datei kann nicht gelesen werden:\n' + e.message, [{ text: 'OK', wert: 1 }], { abbrechen: false }); return null; }
    const wahl = await frage('Sicherung mit ' + obj.spiele.length + ' Spielen und ' + obj.mannschaften.length + ' Mannschaften.\nWie einlesen?', [{ text: 'Hinzufügen', wert: 'plus' }, { text: 'Alles ersetzen', wert: 'ersetzen', gefahr: true }]);
    if (!wahl) return null;
    if (wahl === 'ersetzen') {
      const sicher = await frage('Wirklich alle vorhandenen Spiele und Mannschaften auf diesem Gerät löschen und durch die Sicherung ersetzen? Das lässt sich nicht rückgängig machen.', [{ text: 'Ja, alles ersetzen', wert: 'ja', gefahr: true }]);
      if (!sicher) return null;
      const erg = D.wendeImportAn({ mannschaften: [], spiele: [] }, obj, alleEntscheidungen(D.planeImport({ mannschaften: [], spiele: [] }, obj)));
      await DB.ersetzeAlles({ mannschaften: erg.mannschaften, spiele: erg.spiele });
      toast('Sicherung eingespielt: ' + erg.spiele.length + ' Spiele');
      SZ.UI.neu();
      return erg.bericht;
    }
    if (SZ.Spiele && SZ.Spiele.einlesen) return SZ.Spiele.einlesen(obj);
    const lokal = { mannschaften: await DB.alleMannschaften(), spiele: await DB.alleSpiele() };
    const erg = D.wendeImportAn(lokal, obj, alleEntscheidungen(D.planeImport(lokal, obj)));
    for (const m of erg.mannschaften) await DB.speichereMannschaft(m);
    for (const s of erg.spiele) if (!lokal.spiele.some(x => x.id === s.id && x.geaendert === s.geaendert)) await DB.speichereSpiel(s);
    toast('Eingelesen: ' + erg.bericht.neu + ' neu, ' + erg.bericht.kopiert + ' Kopien');
    SZ.UI.neu();
    return erg.bericht;
  }
  function alleEntscheidungen(plan) {
    const e = { spiele: {}, mannschaften: {} };
    for (const s of plan.spiele) e.spiele[s.spiel.id] = s.status === 'vorhanden' ? 'kopie' : 'neu';
    for (const m of plan.mannschaften) e.mannschaften[m.dateiMannschaft.id] = m.zuordnung === 'gefunden' ? m.kandidaten[0].id : 'neu';
    return e;
  }

  // ---------- Seiten ----------
  const POS_OPT = [{ wert: '', text: '–' }].concat(D.POSITIONEN.map(p => ({ wert: p, text: D.BESCHRIFTUNG[p] })));
  const ARM_OPT = [{ wert: '', text: 'unbekannt' }, { wert: 'rechts', text: 'Rechtshänder' }, { wert: 'links', text: 'Linkshänder' }];

  async function neueMannschaft(eigeneVorgabe = false) {
    const w = await formular('Neue Mannschaft', [{ name: 'name', label: 'Name', typ: 'text', pflicht: true, platzhalter: 'z. B. HSG Beispielhausen' }, { name: 'eigene', label: 'Eigene Mannschaft (Kader für Live-Spiele)', typ: 'schalter', wert: eigeneVorgabe }]);
    if (!w || !w.name.trim()) return null;
    const m = D.neueMannschaft({ name: w.name, eigene: w.eigene });
    await DB.speichereMannschaft(m);
    return m;
  }
  async function spielerBearbeiten(m, s) {
    const w = await formular(s ? 'Spieler ändern' : 'Spieler hinzufügen', [
      { name: 'nummer', label: 'Rückennummer', typ: 'zahl', wert: s ? s.nummer : '', pflicht: true },
      { name: 'name', label: 'Name (optional)', typ: 'text', wert: s ? s.name : '' },
      { name: 'torhueter', label: 'Torhüter', typ: 'schalter', wert: s ? s.torhueter : false },
      { name: 'position', label: 'Position', typ: 'auswahl', optionen: POS_OPT, wert: s ? s.position || '' : '' },
      { name: 'wurfarm', label: 'Wurfarm', typ: 'auswahl', optionen: ARM_OPT, wert: s ? s.wurfarm || '' : '' }
    ]);
    if (!w || w.nummer == null) return false;
    if (s) { s.nummer = Number(w.nummer); s.name = w.name.trim(); s.torhueter = w.torhueter; s.position = w.position || null; s.wurfarm = w.wurfarm || null; }
    else m.spieler.push(D.neuerSpieler({ nummer: w.nummer, name: w.name, torhueter: w.torhueter, position: w.position || null, wurfarm: w.wurfarm || null }));
    m.spieler.sort((a, b) => a.nummer - b.nummer);
    await DB.speichereMannschaft(m);
    return true;
  }

  async function seiteMehr() {
    const ms = (await DB.alleMannschaften()).sort((a, b) => (b.eigene - a.eigene) || a.name.localeCompare(b.name));
    const st = await DB.speicherStatus();
    const wrap = el('div', { class: 'mehr' });
    wrap.appendChild(el('div', { class: 'karte' }, el('h2', {}, 'Ich'),
      el('label', { class: 'feld' }, el('span', {}, 'Mein Kurzname (steht in geteilten Dateien und Notizen)'),
        el('input', { name: 'kurzname', type: 'text', value: DB.einstellung('von') || '', placeholder: 'z. B. Benny', on: { change: e => { DB.einstellung('von', e.target.value.trim()); toast('Gespeichert'); } } }))));
    const THEME_TEXT = { system: 'System', hell: 'Hell', dunkel: 'Dunkel' };
    wrap.appendChild(el('div', { class: 'karte' }, el('h2', {}, 'Darstellung'),
      el('div', { class: 'chips' }, SZ.UI.THEMES.map(t => el('button', { class: 'chip' + (SZ.UI.theme() === t ? ' aktiv' : ''), on: { click: () => { SZ.UI.theme(t); SZ.UI.neu(); } } }, THEME_TEXT[t]))),
      el('p', { class: 'hinweis' }, '„System“ folgt der Einstellung des Handys. Spickzettel werden immer hell gedruckt.')));
    const liste = el('div', { class: 'karte' }, el('h2', {}, 'Mannschaften'),
      ms.length ? ms.map(m => el('div', { class: 'zeile tippbar mannschaft-zeile', on: { click: () => SZ.UI.gehe('#/mehr/mannschaft/' + m.id) } },
        el('div', { class: 'haupt' }, el('div', { class: 'titel' }, m.name), el('div', { class: 'neben' }, (m.eigene ? 'Eigene · ' : 'Gegner · ') + m.spieler.length + ' Spieler')), el('span', { class: 'pfeil' }, '›'))) : leer('Noch keine Mannschaft. Lege deine eigene Mannschaft an, dann die Gegner.'),
      el('button', { class: 'knopf breit', on: { click: async () => { if (await neueMannschaft(ms.length === 0)) SZ.UI.neu(); } } }, 'Neue Mannschaft'));
    wrap.appendChild(liste);
    wrap.appendChild(el('div', { class: 'karte' }, el('h2', {}, 'Musterspiel'),
      el('p', { class: 'hinweis' }, 'Das echte Spiel HSG Schönbuch – HC Schmiden vom 19.12.2026 aus einer Videoanalyse (93 Torwürfe, nur Rückennummern, keine Namen), zum Ausprobieren von Gegner-Ansicht und Spickzettel. Lässt sich unter „Spiele“ wieder löschen.'),
      el('div', { class: 'knopf-reihe' },
        el('button', { class: 'knopf still', on: { click: musterspielLaden } }, 'Musterspiel laden'))));
    wrap.appendChild(el('div', { class: 'karte' }, el('h2', {}, 'Sicherung'),
      el('p', { class: 'hinweis' }, 'Alle Mannschaften und Spiele als eine Datei. Hebe sie regelmäßig irgendwo auf (Dateien, Cloud, Mail an dich selbst).'),
      el('div', { class: 'knopf-reihe' },
        el('button', { class: 'knopf', on: { click: sicherungTeilen } }, 'Sicherung teilen'),
        el('button', { class: 'knopf still', on: { click: async () => { const [f] = await dateiWaehlen(); if (f) sicherungEinlesen(f); } } }, 'Sicherung einlesen'))));
    const mb = st.belegt == null ? 'unbekannt' : (st.belegt / 1048576).toFixed(1).replace('.', ',') + ' MB';
    const best = DB.nurSpeicher ? 'kein dauerhafter Speicher' : st.bestaendig === true ? 'beständig' : st.bestaendig === false ? 'nicht als beständig markiert' : 'unbekannt';
    wrap.appendChild(el('div', { class: 'karte speicherstatus' }, el('h2', {}, 'Speicher'),
      (DB.nurSpeicher || st.bestaendig === false) ? el('div', { class: 'warnung' }, DB.nurSpeicher ? 'Dieser Browser bietet keinen dauerhaften Speicher (privater Modus?). Alles geht beim Schließen verloren – teile vorher eine Sicherung.' : 'Der Browser könnte den Speicher bei Platzmangel leeren. Installiere die App auf dem Home-Bildschirm und teile regelmäßig eine Sicherung.') : null,
      el('div', { class: 'zeile' }, el('div', { class: 'haupt' }, el('div', { class: 'titel' }, st.spiele + (st.spiele === 1 ? ' Spiel' : ' Spiele')), el('div', { class: 'neben' }, 'Belegt: ' + mb + ' · Speicher: ' + best))),
      el('p', { class: 'hinweis' }, 'Installation auf dem iPhone: Seite in Safari öffnen, Teilen, „Zum Home-Bildschirm“. Android: Menü, „App installieren“.'),
      el('p', { class: 'hinweis' }, 'Spielzettel ' + (SZ.VERSION && SZ.VERSION !== '__VERSION__' ? SZ.VERSION : 'Entwicklungsstand') + ' · Dateiformat v' + D.VERSION + ' · Anleitung für Claude-Analysen siehe LIESMICH.md')));
    return wrap;
  }

  async function seiteMannschaft({ id }) {
    const m = (await DB.alleMannschaften()).find(x => x.id === id);
    if (!m) return leer('Mannschaft nicht gefunden.');
    const spiele = await DB.alleSpiele();
    const betroffen = spiele.filter(s => s.heimId === id || s.gastId === id || (s.ereignisse || []).some(e => e.mannschaftId === id));
    const gewaehlt = new Set();
    const wrap = el('div', { class: 'mannschaft' });
    const kopf = el('div', { class: 'karte' },
      el('div', { class: 'zeile' }, el('div', { class: 'haupt' }, el('div', { class: 'titel' }, m.name), el('div', { class: 'neben' }, (m.eigene ? 'Eigene Mannschaft' : 'Gegner') + ' · ' + betroffen.length + (betroffen.length === 1 ? ' Spiel' : ' Spiele'))),
        el('button', { class: 'knopf klein still', on: { click: async () => {
          const w = await formular('Mannschaft ändern', [{ name: 'name', label: 'Name', typ: 'text', wert: m.name, pflicht: true }, { name: 'eigene', label: 'Eigene Mannschaft', typ: 'schalter', wert: m.eigene }]);
          if (!w) return; m.name = w.name.trim() || m.name; m.eigene = w.eigene; await DB.speichereMannschaft(m); SZ.UI.neu();
        } } }, 'Ändern')));
    wrap.appendChild(kopf);
    const zfKnopf = el('button', { class: 'knopf still', disabled: true, on: { click: async () => {
      const [a, b] = m.spieler.filter(s => gewaehlt.has(s.id));
      const name = s => 'Nr. ' + s.nummer + (s.name ? ' ' + s.name : '');
      const wahl = await frage('Welchen Eintrag behalten? Alle Würfe des anderen werden ihm zugeordnet.', [{ text: name(a) + ' behalten', wert: a.id }, { text: name(b) + ' behalten', wert: b.id }]);
      if (!wahl) return;
      const weg = wahl === a.id ? b.id : a.id;
      const r = fuehreSpielerZusammen(m, betroffen, wahl, weg);
      await DB.speichereMannschaft(r.mannschaft);
      for (const s of r.spiele) if (r.geaenderteSpiele.includes(s.id)) await DB.speichereSpiel(s);
      toast('Zusammengeführt'); SZ.UI.neu();
    } } }, 'Zusammenführen');
    const aktualisiere = () => { zfKnopf.disabled = gewaehlt.size !== 2; };
    const kader = el('div', { class: 'karte' }, el('h2', {}, 'Kader'),
      m.spieler.length ? m.spieler.map(s => el('div', { class: 'zeile spieler-zeile' },
        el('input', { type: 'checkbox', 'aria-label': 'auswählen', on: { change: e => { if (e.target.checked) gewaehlt.add(s.id); else gewaehlt.delete(s.id); aktualisiere(); } } }),
        el('div', { class: 'haupt tippbar', on: { click: async () => { if (await spielerBearbeiten(m, s)) SZ.UI.neu(); } } },
          el('div', { class: 'titel' }, 'Nr. ' + s.nummer + (s.name ? ' · ' + s.name : ''), s.torhueter ? el('span', { class: 'marke gruen' }, 'TW') : null),
          el('div', { class: 'neben' }, [s.position ? D.BESCHRIFTUNG[s.position] : null, s.wurfarm ? D.BESCHRIFTUNG[s.wurfarm] : null, s.notizen && s.notizen.length ? s.notizen.length + ' Notiz(en)' : null].filter(Boolean).join(' · ') || 'keine Angaben')),
        el('button', { class: 'knopf klein still gefahr-text', 'aria-label': 'Spieler löschen', on: { click: async () => {
          const w = await frage('Nr. ' + s.nummer + (s.name ? ' ' + s.name : '') + ' löschen? Seine Würfe bleiben unter der Nummer erhalten.', [{ text: 'Löschen', wert: 1, gefahr: true }]);
          if (!w) return; m.spieler = m.spieler.filter(x => x.id !== s.id); await DB.speichereMannschaft(m); SZ.UI.neu();
        } } }, '✕'))) : leer('Noch keine Spieler.'),
      el('p', { class: 'hinweis' }, 'Zwei Einträge ankreuzen und zusammenführen, wenn es doch dieselbe Person ist.'),
      el('div', { class: 'knopf-reihe' }, el('button', { class: 'knopf', on: { click: async () => { if (await spielerBearbeiten(m, null)) SZ.UI.neu(); } } }, 'Spieler hinzufügen'), zfKnopf));
    wrap.appendChild(kader);
    wrap.appendChild(el('div', { class: 'karte' }, el('button', { class: 'knopf still gefahr-text breit', on: { click: async () => {
      if (betroffen.length) { toast('Nicht möglich: ' + betroffen.length + (betroffen.length === 1 ? ' Spiel verweist' : ' Spiele verweisen') + ' auf diese Mannschaft. Lösche zuerst die Spiele.', 3000); return; }
      const w = await frage('Mannschaft „' + m.name + '“ mit ' + m.spieler.length + ' Spielern löschen?', [{ text: 'Löschen', wert: 1, gefahr: true }]);
      if (!w) return; await DB.loescheMannschaft(m.id); toast('Gelöscht'); SZ.UI.gehe('#/mehr');
    } } }, 'Mannschaft löschen')));
    return wrap;
  }

  function routen() {
    SZ.UI.route('#/mehr', seiteMehr, { titel: 'Mehr' });
    SZ.UI.route('#/mehr/mannschaft/:id', seiteMannschaft, { titel: 'Mannschaft', zurueck: '#/mehr' });
  }

  return { routen, musterspielUrl: './docs/musterspiel.spielzettel.json', teileDateien, teileDatei, leseDatei, dateiWaehlen, musterspielLaden, fuehreSpielerZusammen, sicherungTeilen, sicherungEinlesen, neueMannschaft, spielerBearbeiten, alleEntscheidungen };
})();
