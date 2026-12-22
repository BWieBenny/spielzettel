'use strict';
/* Spielzettel – Gegner: Liste der Gegner, Vorbereitungsansicht (Spielauswahl, Filter, Werferliste), Werferkarte mit Punktewolke, Feld, Kennzahlen und Notizen */
window.SZ = window.SZ || {};
SZ.Gegner = (() => {
  const D = SZ.Daten, DB = SZ.DB, G = SZ.Grafik, A = SZ.Auswertung;
  const el = (...a) => SZ.UI.el(...a), toast = (...a) => SZ.UI.toast(...a);
  const ZONEN_NAMEN = { ol: 'oben links', om: 'oben Mitte', or: 'oben rechts', ml: 'Mitte links', mm: 'Mitte', mr: 'Mitte rechts', ul: 'unten links', um: 'unten Mitte', ur: 'unten rechts' };

  async function seiteGegner() {
    const ms = (await DB.alleMannschaften()).filter(m => !m.eigene).sort((a, b) => a.name.localeCompare(b.name));
    const spiele = (await DB.alleSpiele()).filter(s => s.art === 'analyse');
    const wrap = el('div', { class: 'gegner' });
    const neueAnalyse = () => SZ.Analyse.neueAnalyse(null), neuerGegner = async () => { if (await SZ.Mehr.neueMannschaft(false)) SZ.UI.neu(); };
    if (!ms.length) { wrap.appendChild(SZ.UI.leer('Noch kein Gegner. Starte eine Analyse aus einem Spielvideo oder lege den Gegner erst einmal an.', { knoepfe: [{ text: 'Neue Analyse', on: neueAnalyse }, { text: 'Neuer Gegner', on: neuerGegner, still: true }] })); return wrap; }
    wrap.appendChild(el('div', { class: 'knopf-reihe' },
      el('button', { class: 'knopf', on: { click: neueAnalyse } }, 'Neue Analyse'),
      el('button', { class: 'knopf still', on: { click: neuerGegner } }, 'Neuer Gegner')));
    const liste = el('div', { class: 'karte' });
    for (const m of ms) {
      const sp = spiele.filter(s => s.heimId === m.id || s.gastId === m.id || (s.ereignisse || []).some(e => e.mannschaftId === m.id));
      const letztes = sp.length ? sp[0].datum : null;
      const n = sp.reduce((a, s) => a + (s.ereignisse || []).filter(e => e.typ === 'wurf' && e.mannschaftId === m.id).length, 0);
      liste.appendChild(el('div', { class: 'zeile tippbar gegner-zeile', on: { click: () => SZ.UI.gehe('#/gegner/' + m.id) } },
        el('div', { class: 'haupt' }, el('div', { class: 'titel' }, m.name), el('div', { class: 'neben' }, sp.length + (sp.length === 1 ? ' Analyse' : ' Analysen') + ' · ' + n + ' Würfe' + (letztes ? ' · zuletzt ' + SZ.UI.datum(letztes) : ''))),
        el('span', { class: 'pfeil' }, '›')));
    }
    wrap.appendChild(liste);
    return wrap;
  }

  // Filterzustand je Gegner nur im Speicher der Seite; Spielauswahl bleibt in den Einstellungen.
  const filterZustand = {};

  async function seiteGegnerDetail({ id }) {
    const ms = await DB.alleMannschaften();
    const m = ms.find(x => x.id === id);
    if (!m) return SZ.UI.leer('Gegner nicht gefunden.');
    const analysen = (await DB.alleSpiele()).filter(s => s.art === 'analyse' && (s.heimId === id || s.gastId === id || (s.ereignisse || []).some(e => e.mannschaftId === id)));
    const key = 'gegner.' + id + '.spiele';
    let auswahl = DB.einstellung(key);
    if (!Array.isArray(auswahl) || !auswahl.every(x => analysen.some(s => s.id === x))) auswahl = analysen.map(s => s.id);
    if (!auswahl.length && analysen.length) auswahl = analysen.map(s => s.id);
    const filter = filterZustand[id] || (filterZustand[id] = { ergebnis: [], situation: [], wurfart: [], halbzeit: [], zone: [] });
    let offen = filterZustand[id + ':offen'] || null;

    const wrap = el('div', { class: 'gegner-detail' });
    const gewaehlte = () => analysen.filter(s => auswahl.includes(s.id));

    // Spielauswahl
    const sa = el('div', { class: 'karte spielauswahl' }, el('h2', {}, 'Spiele (' + auswahl.length + ' von ' + analysen.length + ')'),
      analysen.length ? el('div', { class: 'chips' }, analysen.map(s => el('button', { class: 'chip' + (auswahl.includes(s.id) ? ' aktiv' : ''), on: { click: () => {
        auswahl = auswahl.includes(s.id) ? auswahl.filter(x => x !== s.id) : auswahl.concat([s.id]);
        DB.einstellung(key, auswahl); neu();
      } } }, SZ.UI.datum(s.datum) + (s.gastName && s.gastId !== id ? ' vs. ' + kurz(s.gastName) : s.heimId !== id && s.heimName ? ' vs. ' + kurz(s.heimName) : '')))) : SZ.UI.leer('Noch keine Analyse zu diesem Gegner.'),
      el('div', { class: 'knopf-reihe' },
        el('button', { class: 'knopf', on: { click: () => SZ.Analyse.neueAnalyse(id) } }, 'Neue Analyse'),
        analysen.length ? el('button', { class: 'knopf gelb', on: { click: () => SZ.Druck && SZ.Druck.spickzettel ? SZ.Druck.spickzettel(id, auswahl, filter) : toast('Spickzettel folgt') } }, 'Spickzettel') : null));
    wrap.appendChild(sa);

    // Filter
    // Zugeklappt, damit die Werfer sofort sichtbar sind; der Kopf zählt aktive Filter.
    const aktiv = Object.values(filter).reduce((a, x) => a + x.length, 0);
    const fiOffen = !!filterZustand[id + ':filterOffen'];
    const fi = el('div', { class: 'karte filter' + (fiOffen ? ' offen' : '') },
      el('div', { class: 'filter-kopfzeile' },
        el('button', { class: 'filter-kopf', 'aria-expanded': fiOffen ? 'true' : 'false', on: { click: () => { filterZustand[id + ':filterOffen'] = !fiOffen; neu(); } } },
          el('span', { class: 'titel' }, 'Filter'), aktiv ? el('span', { class: 'marke' }, aktiv + ' aktiv') : el('span', { class: 'hinweis' }, 'alle Würfe'), el('span', { class: 'auf' }, fiOffen ? '▾' : '▸')),
        aktiv ? el('button', { class: 'knopf klein still filter-loeschen', 'aria-label': 'Filter löschen', on: { click: () => { for (const k of Object.keys(filter)) filter[k] = []; neu(); } } }, '✕ löschen') : null));
    const gruppe = (titel, werte, feld, text) => fi.appendChild(el('div', { class: 'filter-gruppe' }, el('span', { class: 'optionen-titel' }, titel), el('div', { class: 'chips scroll' }, werte.map(v => el('button', { class: 'chip' + (filter[feld].includes(v) ? ' aktiv' : ''), on: { click: () => { filter[feld] = filter[feld].includes(v) ? filter[feld].filter(x => x !== v) : filter[feld].concat([v]); neu(); } } }, text ? text(v) : D.BESCHRIFTUNG[v])))));
    if (fiOffen) {
      gruppe('Ergebnis', D.ERGEBNISSE, 'ergebnis');
      gruppe('Situation', D.SITUATIONEN, 'situation');
      gruppe('Wurfart', D.WURFARTEN, 'wurfart');
      gruppe('Halbzeit', [1, 2], 'halbzeit', h => h + '. HZ');
      gruppe('Wurfposition', ['LA', 'RL', 'RM', 'RR', 'RA', 'KM', '7m'], 'zone', z => D.BESCHRIFTUNG[z] || z);
    }
    wrap.appendChild(fi);

    // Werferliste
    const ueb = A.werferUebersicht(gewaehlte(), id, filter);
    const liste = el('div', { class: 'karte werferliste' }, el('h2', {}, 'Werfer (' + ueb.length + ')'));
    if (!ueb.length) liste.appendChild(SZ.UI.leer('Keine Würfe für diese Auswahl.'));
    for (const w of ueb) {
      const sp = m.spieler.find(s => s.id === w.spielerId) || null;
      const istOffen = offen === (w.spielerId || 'nr:' + w.nummer);
      const zeile = el('div', { class: 'werfer-zeile' + (istOffen ? ' offen' : ''), data: { nummer: w.nummer } });
      zeile.appendChild(el('div', { class: 'werfer-kopf', on: { click: () => { offen = istOffen ? null : (w.spielerId || 'nr:' + w.nummer); filterZustand[id + ':offen'] = offen; neu(); } } },
        el('div', { class: 'mini-tor', html: G.tor({ wuerfe: w.wuerfe }) }),
        el('div', { class: 'haupt' }, el('div', { class: 'titel' }, 'Nr. ' + w.nummer + (w.name ? ' ' + w.name : ''), sp && sp.position ? el('span', { class: 'marke' }, sp.position) : null, sp && sp.wurfarm === 'links' ? el('span', { class: 'marke gelb' }, 'L') : null),
          el('div', { class: 'kz-kacheln' },
            el('span', { class: 'kz-kachel' }, el('b', {}, String(w.bild.anzahl)), el('small', {}, w.bild.anzahl === 1 ? 'Wurf' : 'Würfe')),
            el('span', { class: 'kz-kachel' }, el('b', {}, String(w.bild.tore)), el('small', {}, w.bild.tore === 1 ? 'Tor' : 'Tore')),
            el('span', { class: 'kz-kachel' }, el('b', {}, SZ.UI.prozent(w.bild.quote)), el('small', {}, 'Quote'))),
          hauptZone(w.bild) ? el('div', { class: 'neben' }, 'meist ' + hauptZone(w.bild)) : null),
        el('span', { class: 'pfeil' }, istOffen ? '▾' : '›')));
      if (istOffen) zeile.appendChild(werferkarte(m, sp, w, gewaehlte(), { ansicht: filterZustand[id + ':ansicht'] || 'tor', onAnsicht: a => { filterZustand[id + ':ansicht'] = a; neu(); } }));
      liste.appendChild(zeile);
    }
    wrap.appendChild(liste);

    function neu() { SZ.UI.neu(); }
    return wrap;
  }

  function kurz(name) { return name.length > 18 ? name.slice(0, 17) + '…' : name; }
  function hauptZone(bild) {
    let best = null;
    for (const z of A.TORZONEN) if (bild.zonen[z] && (!best || bild.zonen[z] > bild.zonen[best])) best = z;
    return best ? ZONEN_NAMEN[best] + ' (' + bild.zonenProzent[best] + ' %)' : null;
  }

  // ansicht 'tor' (Punktewolke) oder 'feld' (Wurfpositionen mit Laufwegen); onAnsicht meldet den Wechsel an die Seite
  function werferkarte(m, sp, w, spiele, { ansicht = 'tor', onAnsicht = null } = {}) {
    const b = w.bild;
    const k = el('div', { class: 'werferkarte' });
    // Tipp auf einen Punkt; daneben getippt gilt der nächste Punkt im Umkreis von 18 px (Wurfpositionen im Feld sind klein)
    const punktInfo = e => {
      let p = e.target.closest('.punkt, .wurf');
      if (!p) {
        let best = 18 * 18;
        for (const k of e.currentTarget.querySelectorAll('.punkt, .wurf')) { const r = k.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY, d = dx * dx + dy * dy; if (d < best) { best = d; p = k; } }
        if (!p) return;
      }
      const wurf = w.wuerfe.find(x => x.id === p.dataset.id); if (!wurf) return;
      const s = spiele.find(x => x.id === wurf.spielId);
      toast([s ? 'Spiel vom ' + SZ.UI.datum(s.datum) : null, wurf.halbzeit ? wurf.halbzeit + '. HZ' + (wurf.minute != null ? ' ' + wurf.minute + "'" : '') : null, A.feldZone(wurf.pos, wurf.situation), wurf.wurfart ? D.BESCHRIFTUNG[wurf.wurfart] : null, wurf.finte ? 'Finte' : null, wurf.situation ? D.BESCHRIFTUNG[wurf.situation] : null, D.BESCHRIFTUNG[wurf.ergebnis] || 'offen', wurf.notiz || null].filter(Boolean).join(' · '), 3500);
    };
    if (onAnsicht) k.appendChild(el('div', { class: 'ansicht-umschalter', role: 'tablist' },
      el('button', { class: 'chip' + (ansicht === 'tor' ? ' aktiv' : ''), on: { click: () => onAnsicht('tor') } }, 'Tor'),
      el('button', { class: 'chip' + (ansicht === 'feld' ? ' aktiv' : ''), on: { click: () => onAnsicht('feld') } }, 'Feld')));
    const vorhanden = { ergebnis: w.wuerfe.map(x => x.ergebnis || 'offen'), wurfart: w.wuerfe.map(x => x.wurfart || 'keine') };
    if (ansicht === 'feld') {
      const feldDiv = el('div', { class: 'karte-feld', html: G.feld({ wuerfe: w.wuerfe, laufwege: true }) });
      feldDiv.addEventListener('click', punktInfo);
      k.appendChild(feldDiv);
      k.appendChild(el('div', { html: G.legende('ergebnis', vorhanden.ergebnis) }));
    } else {
      const torDiv = el('div', { class: 'karte-tor', html: G.tor({ wuerfe: w.wuerfe, raster: true }) });
      torDiv.addEventListener('click', punktInfo);
      k.appendChild(torDiv);
      k.appendChild(el('div', { html: G.legende('ergebnis', vorhanden.ergebnis) + G.legende('wurfart', vorhanden.wurfart) }));
    }
    // Kennzahlen
    const zt = el('table', { class: 'zonen-tabelle' });
    for (const reihe of [['ol', 'om', 'or'], ['ml', 'mm', 'mr'], ['ul', 'um', 'ur']]) zt.appendChild(el('tr', {}, reihe.map(z => el('td', { class: b.zonenProzent[z] >= 34 ? 'heiss' : b.zonenProzent[z] >= 20 ? 'warm' : '', title: ZONEN_NAMEN[z] }, b.zonenProzent[z] + ' %'))));
    const anteile = (obj, gesamt) => Object.entries(obj).filter(([, n]) => n).sort((a, c) => c[1] - a[1]).map(([kk, n]) => (D.BESCHRIFTUNG[kk] || kk) + ' ' + Math.round(n / gesamt * 100) + ' %').join(', ') || '–';
    k.appendChild(el('div', { class: 'kennzahlen' },
      el('div', { class: 'kz-zeile' }, el('b', {}, b.anzahl + ' Würfe'), ' · ', b.tore + ' Tore', ' · ', 'Quote ' + SZ.UI.prozent(b.quote), b.ohneZiel ? ' · ' + b.ohneZiel + ' ohne Zielpunkt' : '', b.alu ? ' · ' + b.alu + '× Pfosten/Latte' : ''),
      el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Zielbereiche (Anteil der Würfe mit Zielpunkt)'), zt),
      el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Wurfarten'), anteile(b.wurfarten, b.anzahl)),
      el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Finte vorher'), Math.round(b.finten / Math.max(1, b.anzahl) * 100) + ' % (' + b.finten + ')'),
      el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Situationen'), anteile(b.situationen, b.anzahl)),
      el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Wurfarm'), (b.arm.links || b.arm.rechts) ? anteile({ links: b.arm.links, rechts: b.arm.rechts }, b.arm.links + b.arm.rechts) : (sp && sp.wurfarm ? D.BESCHRIFTUNG[sp.wurfarm] + ' (Stammdaten)' : 'unbekannt'))));
    // Notizen
    const von = DB.einstellung('von') || '';
    const notizen = el('div', { class: 'notizen' }, el('span', { class: 'optionen-titel' }, 'Notizen'));
    if (sp) {
      for (const n of sp.notizen.filter(n => n.von !== von)) notizen.appendChild(el('div', { class: 'notiz-fremd' }, el('b', {}, n.von || 'Unbekannt'), ': ', n.text));
      const eigene = sp.notizen.find(n => n.von === von);
      notizen.appendChild(el('textarea', { class: 'notiz-eigene', rows: 2, placeholder: 'Deine Notiz' + (von ? ' (' + von + ')' : '') + ', z. B. „wirft nach Finte immer nach außen“', on: { change: async e => {
        const text = e.target.value.trim();
        const idx = sp.notizen.findIndex(n => n.von === von);
        if (!text) { if (idx >= 0) sp.notizen.splice(idx, 1); }
        else if (idx >= 0) { sp.notizen[idx].text = text; sp.notizen[idx].geaendert = D.jetzt(); }
        else sp.notizen.push({ von, text, geaendert: D.jetzt() });
        await DB.speichereMannschaft(m); toast('Notiz gespeichert');
      } } }, eigene ? eigene.text : ''));
      if (!von) notizen.appendChild(el('p', { class: 'hinweis' }, 'Tipp: Unter „Mehr“ deinen Kurznamen eintragen, damit dein Kollege weiß, von wem die Notiz ist.'));
    } else notizen.appendChild(el('p', { class: 'hinweis' }, 'Dieser Werfer ist nicht im Kader angelegt (nur Nummer aus der Datei). Notizen gibt es erst, wenn er im Kader steht.'));
    k.appendChild(notizen);
    return k;
  }

  function routen() {
    SZ.UI.route('#/gegner', seiteGegner, { titel: 'Gegner' });
    SZ.UI.route('#/gegner/:id', seiteGegnerDetail, { titel: 'Vorbereitung', zurueck: '#/gegner' });
  }
  return { routen, werferkarte, ZONEN_NAMEN, hauptZone };
})();
