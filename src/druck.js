'use strict';
/* Spielzettel – Spickzettel: Druckansicht (Übersicht + eine Seite je Werfer), PDF über den Druckdialog, PNG-Export zum Teilen */
window.SZ = window.SZ || {};
SZ.Druck = (() => {
  const D = SZ.Daten, DB = SZ.DB, G = SZ.Grafik, A = SZ.Auswertung;
  const el = (...a) => SZ.UI.el(...a), toast = (...a) => SZ.UI.toast(...a);
  let auswahl = null; // { gegnerId, spielIds, filter } für die Ansicht #/druck/:gegnerId

  function notizText(sp) {
    if (!sp || !sp.notizen || !sp.notizen.length) return '';
    const von = DB.einstellung('von') || '';
    const eigene = sp.notizen.find(n => n.von === von);
    return (eigene ? [eigene] : []).concat(sp.notizen.filter(n => n !== eigene)).map(n => (n.von ? n.von + ': ' : '') + n.text).join(' · ');
  }

  function spickzettelHtml(gegner, spiele, filter = {}) {
    const ueb = A.werferUebersicht(spiele, gegner.id, filter);
    const wrap = el('div', { class: 'spickzettel' });
    const filterText = Object.entries(filter || {}).filter(([, v]) => v && v.length).map(([k, v]) => v.map(x => D.BESCHRIFTUNG[x] || (k === 'halbzeit' ? x + '. HZ' : x)).join('/')).join(', ');
    const kopfzeile = () => el('div', { class: 'druck-kopf' }, el('h1', {}, 'Spickzettel ' + gegner.name), el('div', { class: 'neben' }, spiele.length + (spiele.length === 1 ? ' Spiel: ' : ' Spiele: ') + spiele.map(s => SZ.UI.datum(s.datum)).join(', ') + (filterText ? ' · Filter: ' + filterText : '')));
    // Seite 1: Übersicht
    const tabelle = el('table', { class: 'uebersicht-tabelle' }, el('thead', {}, el('tr', {}, ['Nr.', 'Name', 'Würfe', 'Tore', 'Quote', 'Tor', 'Meist', 'Notiz'].map(t => el('th', {}, t)))),
      el('tbody', {}, ueb.map(w => {
        const sp = gegner.spieler.find(s => s.id === w.spielerId);
        return el('tr', {}, el('td', { class: 'nr' }, String(w.nummer)), el('td', {}, (w.name || '') + (sp && sp.position ? ' (' + sp.position + ')' : '') + (sp && sp.wurfarm === 'links' ? ' L' : '')), el('td', { class: 'zahl' }, String(w.bild.anzahl)), el('td', { class: 'zahl' }, String(w.bild.tore)), el('td', { class: 'zahl' }, SZ.UI.prozent(w.bild.quote)), el('td', { class: 'mini', html: G.tor({ wuerfe: w.wuerfe }) }), el('td', {}, SZ.Gegner.hauptZone(w.bild) || '–'), el('td', { class: 'notiz' }, notizText(sp).slice(0, 90)));
      })));
    wrap.appendChild(el('section', { class: 'druck-seite uebersicht' }, kopfzeile(), ueb.length ? tabelle : SZ.UI.leer('Keine Würfe für diese Auswahl.'), el('div', { html: G.legende('ergebnis') })));
    // Je Werfer eine Seite
    for (const w of ueb) {
      const sp = gegner.spieler.find(s => s.id === w.spielerId) || null;
      const b = w.bild;
      const zt = el('table', { class: 'zonen-tabelle' });
      for (const reihe of [['ol', 'om', 'or'], ['ml', 'mm', 'mr'], ['ul', 'um', 'ur']]) zt.appendChild(el('tr', {}, reihe.map(z => el('td', { class: b.zonenProzent[z] >= 34 ? 'heiss' : b.zonenProzent[z] >= 20 ? 'warm' : '' }, b.zonenProzent[z] + ' %'))));
      const anteile = (obj, gesamt) => Object.entries(obj).filter(([, n]) => n).sort((a, c) => c[1] - a[1]).map(([k, n]) => (D.BESCHRIFTUNG[k] || k) + ' ' + Math.round(n / gesamt * 100) + ' %').join(', ') || '–';
      wrap.appendChild(el('section', { class: 'druck-seite werfer' },
        el('div', { class: 'druck-kopf' }, el('h1', {}, 'Nr. ' + w.nummer + (w.name ? ' ' + w.name : '') + (sp && sp.position ? ' · ' + (D.BESCHRIFTUNG[sp.position] || sp.position) : '') + (sp && sp.wurfarm ? ' · ' + D.BESCHRIFTUNG[sp.wurfarm] : '')), el('div', { class: 'neben' }, gegner.name + ' · ' + b.anzahl + ' Würfe · ' + b.tore + ' Tore · Quote ' + SZ.UI.prozent(b.quote) + (b.ohneZiel ? ' · ' + b.ohneZiel + ' ohne Zielpunkt' : ''))),
        el('div', { class: 'druck-grafiken' }, el('div', { class: 'druck-tor', html: G.tor({ wuerfe: w.wuerfe, raster: true }) }), el('div', { class: 'druck-feld', html: G.feld({ wuerfe: w.wuerfe, laufwege: true }) })),
        el('div', { html: G.legende('ergebnis') + G.legende('wurfart') }),
        el('div', { class: 'druck-kennzahlen' },
          el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Zielbereiche'), zt),
          el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Wurfarten'), anteile(b.wurfarten, b.anzahl)),
          el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Finte vorher'), Math.round(b.finten / Math.max(1, b.anzahl) * 100) + ' %'),
          el('div', { class: 'kz-block' }, el('span', { class: 'optionen-titel' }, 'Situationen'), anteile(b.situationen, b.anzahl))),
        notizText(sp) ? el('div', { class: 'druck-notiz' }, el('span', { class: 'optionen-titel' }, 'Notizen'), el('p', {}, notizText(sp))) : null));
    }
    return wrap;
  }

  function stylesText() {
    let css = '';
    for (const sh of document.styleSheets) { let regeln; try { regeln = sh.cssRules; } catch (e) { continue; } for (const r of regeln) css += r.cssText + '\n'; }
    return css;
  }
  function alsBild(element, { breite = 1080 } = {}) {
    return new Promise((resolve, reject) => {
      const r = element.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)) || 800, h = Math.max(1, Math.round(r.height)) || 600;
      const klon = element.cloneNode(true);
      klon.querySelectorAll('textarea,input,button').forEach(x => x.remove());
      const huelle = document.createElement('div');
      huelle.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
      huelle.setAttribute('style', 'width:' + w + 'px;background:#fff;color:#000;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif');
      huelle.appendChild(klon);
      const style = document.createElement('style'); style.textContent = stylesText() + '\n.druck-seite{break-after:auto;box-shadow:none;margin:0}';
      huelle.insertBefore(style, klon);
      const xml = new XMLSerializer().serializeToString(huelle);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`;
      const img = new Image();
      img.onload = () => {
        try {
          const skala = breite / w;
          const c = document.createElement('canvas'); c.width = Math.round(w * skala); c.height = Math.round(h * skala);
          const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.scale(skala, skala); ctx.drawImage(img, 0, 0);
          c.toBlob(b => b ? resolve(b) : reject(new Error('Bild konnte nicht erzeugt werden')), 'image/png');
        } catch (e) { reject(new Error('Bild konnte nicht erzeugt werden (' + (e && e.name || e) + ')')); }
      };
      img.onerror = () => reject(new Error('Bild konnte nicht gezeichnet werden'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  function spickzettel(gegnerId, spielIds, filter) {
    auswahl = { gegnerId, spielIds: spielIds ? spielIds.slice() : null, filter: filter ? JSON.parse(JSON.stringify(filter)) : {} };
    SZ.UI.gehe('#/druck/' + gegnerId);
  }

  async function seiteDruck({ gegnerId }) {
    const ms = await DB.alleMannschaften();
    const g = ms.find(m => m.id === gegnerId);
    if (!g) return SZ.UI.leer('Gegner nicht gefunden.');
    let spiele = (await DB.alleSpiele()).filter(s => s.art === 'analyse' && (s.heimId === g.id || s.gastId === g.id || (s.ereignisse || []).some(e => e.mannschaftId === g.id)));
    const a = auswahl && auswahl.gegnerId === gegnerId ? auswahl : { spielIds: null, filter: {} };
    if (a.spielIds) spiele = spiele.filter(s => a.spielIds.includes(s.id));
    const wrap = el('div', { class: 'druckansicht' });
    const seiten = spickzettelHtml(g, spiele, a.filter);
    wrap.appendChild(el('div', { class: 'druck-knoepfe' },
      el('button', { class: 'knopf still', on: { click: () => SZ.UI.gehe('#/gegner/' + g.id) } }, 'Zurück'),
      el('button', { class: 'knopf', on: { click: () => window.print() } }, 'Drucken / Als PDF'),
      el('button', { class: 'knopf gelb', on: { click: async () => {
        // Zweistufig: erst alle Bilder erzeugen (dauert), dann teilt ein eigener Tipp – iOS verlangt die Nutzeraktion direkt vor navigator.share.
        toast('Bilder werden erzeugt …');
        let files;
        try {
          files = [];
          let i = 1;
          for (const s of seiten.querySelectorAll('.druck-seite')) { const b = await alsBild(s, { breite: 1080 }); files.push(new File([b], 'Spickzettel-' + g.name.replace(/[^\wäöüÄÖÜß-]+/g, '_') + '-' + (i++) + '.png', { type: 'image/png' })); }
        } catch (e) { toast('Bild-Export fehlgeschlagen: ' + e.message, 4000); return; }
        const inhalt = el('div', {}, el('h2', {}, files.length + (files.length === 1 ? ' Bild' : ' Bilder') + ' fertig'),
          el('p', { class: 'hinweis' }, 'Übersicht und je Werfer eine Seite, 1080 px breit.'),
          el('div', { class: 'dialog-knoepfe' },
            el('button', { class: 'knopf still', on: { click: () => dlg.schliessen() } }, 'Abbrechen'),
            el('button', { class: 'knopf gelb', on: { click: () => {
              dlg.schliessen();
              SZ.Mehr.teileDateien(files).then(r => { if (r === 'heruntergeladen') toast(files.length + ' Bilder heruntergeladen'); else if (r === 'geteilt') toast('Geteilt'); else if (r === 'nicht-moeglich') toast('Teilen geht hier nicht – bitte „Drucken / Als PDF“ nutzen', 4000); }, e => toast('Teilen fehlgeschlagen: ' + e.message, 4000));
            } } }, 'Jetzt teilen')));
        const dlg = SZ.UI.dialog(inhalt, { onAbbruch: () => {} });
      } } }, 'Als Bild teilen')));
    wrap.appendChild(seiten);
    return wrap;
  }

  function routen() { SZ.UI.route('#/druck/:gegnerId', seiteDruck, { vollbild: true, ohneKopf: true }); }
  return { routen, spickzettelHtml, spickzettel, alsBild };
})();
