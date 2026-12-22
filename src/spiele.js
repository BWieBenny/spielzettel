'use strict';
/* Spielzettel – Spiele: Datenbankansicht mit Suche und Filtern, Teilen als Datei, Einlesen mit Nachfragen, Mehrfachauswahl */
window.SZ = window.SZ || {};
SZ.Spiele = (() => {
  const D = SZ.Daten, DB = SZ.DB;
  const el = (...a) => SZ.UI.el(...a), toast = (...a) => SZ.UI.toast(...a), frage = (...a) => SZ.UI.frage(...a);
  const zustand = { suche: '', art: null, saison: null, auswahl: false, gewaehlt: new Set() };

  // ---------- Teilen ----------
  async function teile(spielIds) {
    const alle = await DB.alleSpiele();
    const spiele = alle.filter(s => spielIds.includes(s.id));
    if (!spiele.length) return null;
    const obj = D.exportiere({ mannschaften: await DB.alleMannschaften(), spiele, von: DB.einstellung('von') || '' });
    const r = await SZ.Mehr.teileDatei(obj, D.dateiname(spiele, false));
    if (r === 'heruntergeladen') toast('Datei heruntergeladen'); else if (r === 'geteilt') toast('Geteilt');
    return r;
  }

  // ---------- Einlesen ----------
  async function einlesen(obj) {
    const p = D.pruefeDatei(obj);
    if (!p.ok) { await frage('Datei fehlerhaft:\n' + p.fehler.slice(0, 8).join('\n'), [{ text: 'OK', wert: 1 }], { abbrechen: false }); return null; }
    const lokal = { mannschaften: await DB.alleMannschaften(), spiele: await DB.alleSpiele() };
    const plan = D.planeImport(lokal, obj);
    const ent = { spiele: {}, mannschaften: {} };
    for (const m of plan.mannschaften) {
      if (m.zuordnung === 'gefunden') { ent.mannschaften[m.dateiMannschaft.id] = m.kandidaten[0].id; continue; }
      if (m.zuordnung === 'neu') { ent.mannschaften[m.dateiMannschaft.id] = 'neu'; continue; }
      const name = m.dateiMannschaft.name || '(ohne Namen)';
      const wahl = await frage('Zu welcher vorhandenen Mannschaft gehört „' + name + '“ aus der Datei?', m.kandidaten.map(k => ({ text: k.name + ' (' + anzahlSpieler(lokal, k.id) + ' Spieler)', wert: k.id })).concat([{ text: 'Neu anlegen', wert: 'neu' }]));
      if (!wahl) return null;
      ent.mannschaften[m.dateiMannschaft.id] = wahl;
    }
    for (const s of plan.spiele) {
      if (s.status === 'neu') { ent.spiele[s.spiel.id] = 'neu'; continue; }
      const alt = lokal.spiele.find(x => x.id === s.spiel.id);
      const wahl = await frage('Das Spiel ' + (alt.heimName || '?') + ' – ' + (alt.gastName || '?') + ' vom ' + SZ.UI.datum(alt.datum) + ' ist schon vorhanden (' + (alt.ereignisse || []).length + ' Einträge, Datei: ' + (s.spiel.ereignisse || []).length + ').', [{ text: 'Ersetzen', wert: 'ersetzen', gefahr: true }, { text: 'Beide behalten', wert: 'kopie' }, { text: 'Überspringen', wert: 'ueberspringen' }]);
      if (!wahl) return null;
      ent.spiele[s.spiel.id] = wahl;
    }
    const erg = D.wendeImportAn(lokal, obj, ent);
    for (const m of erg.mannschaften) await DB.speichereMannschaft(m);
    const vorherIds = new Map(lokal.spiele.map(s => [s.id, s]));
    for (const s of erg.spiele) {
      const alt = vorherIds.get(s.id);
      if (!alt || JSON.stringify(alt) !== JSON.stringify(s)) await DB.speichereSpiel(s);
    }
    const b = erg.bericht;
    toast([b.neu ? b.neu + ' neu' : null, b.ersetzt ? b.ersetzt + ' ersetzt' : null, b.kopiert ? b.kopiert + (b.kopiert === 1 ? ' Kopie' : ' Kopien') : null, b.spielerNeu ? b.spielerNeu + ' Spieler neu' : null, b.spielerZugeordnet ? b.spielerZugeordnet + ' zugeordnet' : null].filter(Boolean).join(', ') || 'Nichts eingelesen', 3500);
    if (location.hash.startsWith('#/spiele') || location.hash.startsWith('#/gegner') || location.hash.startsWith('#/mehr')) SZ.UI.neu();
    return b;
  }
  function anzahlSpieler(lokal, id) { const m = lokal.mannschaften.find(x => x.id === id); return m ? m.spieler.length : 0; }
  async function einlesenDateien(files) {
    const berichte = [];
    for (const f of files) {
      let obj;
      try { obj = await SZ.Mehr.leseDatei(f); } catch (e) { await frage('„' + f.name + '“ kann nicht eingelesen werden:\n' + e.message, [{ text: 'OK', wert: 1 }], { abbrechen: false }); continue; }
      if (obj.sicherung) { berichte.push(await SZ.Mehr.sicherungEinlesen(f)); continue; }
      berichte.push(await einlesen(obj));
    }
    return berichte;
  }

  // ---------- Seite ----------
  async function seiteSpiele() {
    const ms = await DB.alleMannschaften();
    const alle = await DB.alleSpiele();
    const name = id => { const m = ms.find(x => x.id === id); return m ? m.name : ''; };
    const saisons = Array.from(new Set(alle.map(s => s.saison).filter(Boolean))).sort().reverse();
    const wrap = el('div', { class: 'spiele' });
    wrap.addEventListener('dragover', e => { e.preventDefault(); wrap.classList.add('drop'); });
    wrap.addEventListener('dragleave', () => wrap.classList.remove('drop'));
    wrap.addEventListener('drop', e => { e.preventDefault(); wrap.classList.remove('drop'); const fs = Array.from(e.dataTransfer.files || []); if (fs.length) einlesenDateien(fs); });

    const kopf = el('div', { class: 'karte' },
      el('div', { class: 'knopf-reihe' },
        el('button', { class: 'knopf', on: { click: async () => { const fs = await SZ.Mehr.dateiWaehlen({ mehrere: true }); if (fs.length) einlesenDateien(fs); } } }, 'Datei einlesen'),
        el('button', { class: 'knopf still', on: { click: () => { zustand.auswahl = !zustand.auswahl; zustand.gewaehlt.clear(); SZ.UI.neu(); } } }, zustand.auswahl ? 'Fertig' : 'Auswählen')),
      el('input', { name: 'suche', type: 'search', placeholder: 'Mannschaft suchen', value: zustand.suche, on: { input: e => { zustand.suche = e.target.value; zeichneListe(); } } }),
      el('div', { class: 'chips' },
        ['analyse', 'live'].map(a => el('button', { class: 'chip' + (zustand.art === a ? ' aktiv' : ''), on: { click: () => { zustand.art = zustand.art === a ? null : a; zeichneListe(); } } }, a === 'analyse' ? 'Analyse' : 'Live')),
        saisons.map(sa => el('button', { class: 'chip' + (zustand.saison === sa ? ' aktiv' : ''), on: { click: () => { zustand.saison = zustand.saison === sa ? null : sa; zeichneListe(); } } }, sa))),
      el('p', { class: 'hinweis' }, 'Dateien eines Kollegen (.spielzettel.json) hier einlesen; am Laptop auch per Ziehen und Ablegen.'));
    wrap.appendChild(kopf);
    const liste = el('div', { class: 'karte liste' });
    wrap.appendChild(liste);
    const aktionen = el('div', { class: 'auswahl-leiste' });
    wrap.appendChild(aktionen);

    function gefiltert() {
      const q = D.normName(zustand.suche);
      return alle.filter(s => {
        if (zustand.art && s.art !== zustand.art) return false;
        if (zustand.saison && s.saison !== zustand.saison) return false;
        if (q) { const text = D.normName([s.heimName, s.gastName, name(s.heimId), name(s.gastId), s.von].join(' ')); if (!text.includes(q)) return false; }
        return true;
      });
    }
    function zeichneListe() {
      liste.innerHTML = '';
      const sp = gefiltert();
      if (!sp.length) { liste.appendChild(alle.length ? SZ.UI.leer('Kein Spiel passt zur Suche.') : SZ.UI.leer('Noch keine Spiele. Starte unter „Gegner“ eine Analyse oder unter „Live“ ein Spiel – oder schau dir erst das Musterspiel an.', { knopf: 'Musterspiel laden', on: () => SZ.Mehr.musterspielLaden() })); zeichneAktionen(); return; }
      for (const s of sp) {
        const n = (s.ereignisse || []).length;
        const ziel = s.art === 'analyse' ? '#/analyse/' + s.id : '#/live/' + s.id + '/auswertung';
        liste.appendChild(el('div', { class: 'zeile tippbar spiel-zeile', on: { click: e => { if (e.target.closest('input')) return; if (zustand.auswahl) { const c = e.currentTarget.querySelector('input'); c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); return; } SZ.UI.gehe(ziel); } } },
          zustand.auswahl ? el('input', { type: 'checkbox', checked: zustand.gewaehlt.has(s.id), on: { change: e => { if (e.target.checked) zustand.gewaehlt.add(s.id); else zustand.gewaehlt.delete(s.id); zeichneAktionen(); } } }) : el('span', { class: 'art-symbol ' + s.art }, s.art === 'analyse' ? 'A' : 'L'),
          el('div', { class: 'haupt' },
            el('div', { class: 'titel' }, s.art === 'live' ? SZ.Live.namenText(s, s.heimName || name(s.heimId)) : (s.heimName || name(s.heimId) || '?') + (s.gastName || name(s.gastId) ? ' – ' + (s.gastName || name(s.gastId)) : '')),
            el('div', { class: 'neben' }, [s.art === 'analyse' ? 'Analyse' : 'Live', SZ.UI.datum(s.datum), n + (n === 1 ? ' Eintrag' : ' Einträge'), s.von || null, s.eingelesenVon ? 'eingelesen von ' + s.eingelesenVon : null, s.saison || null].filter(Boolean).join(' · '))),
          !zustand.auswahl ? el('button', { class: 'knopf klein still', 'aria-label': 'Teilen', on: { click: e => { e.stopPropagation(); teile([s.id]); } } }, '⇪') : null,
          !zustand.auswahl ? el('button', { class: 'knopf klein still gefahr-text', 'aria-label': 'Löschen', on: { click: async e => { e.stopPropagation(); if (await frage('Spiel vom ' + SZ.UI.datum(s.datum) + ' mit ' + n + ' Einträgen löschen?', [{ text: 'Löschen', wert: 1, gefahr: true }])) { await DB.loescheSpiel(s.id); toast('Gelöscht'); SZ.UI.neu(); } } } }, '✕') : null));
      }
      zeichneAktionen();
    }
    function zeichneAktionen() {
      aktionen.innerHTML = '';
      if (!zustand.auswahl) return;
      const n = zustand.gewaehlt.size;
      aktionen.append(
        el('button', { class: 'knopf', disabled: !n, on: { click: () => teile(Array.from(zustand.gewaehlt)) } }, 'Teilen (' + n + ')'),
        el('button', { class: 'knopf gefahr', disabled: !n, on: { click: async () => {
          if (!await frage(n + (n === 1 ? ' Spiel' : ' Spiele') + ' löschen?', [{ text: 'Löschen', wert: 1, gefahr: true }])) return;
          for (const id of zustand.gewaehlt) await DB.loescheSpiel(id);
          zustand.gewaehlt.clear(); zustand.auswahl = false; toast('Gelöscht'); SZ.UI.neu();
        } } }, 'Löschen (' + n + ')'));
    }
    zeichneListe();
    return wrap;
  }

  function zuruecksetzen() { zustand.suche = ''; zustand.art = null; zustand.saison = null; zustand.auswahl = false; zustand.gewaehlt.clear(); }
  function routen() { SZ.UI.route('#/spiele', seiteSpiele, { titel: 'Spiele' }); }
  return { routen, teile, einlesen, einlesenDateien, zuruecksetzen };
})();
