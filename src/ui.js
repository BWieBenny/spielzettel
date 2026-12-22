'use strict';
/* Spielzettel – Oberflächengerüst: Elementbau, Hash-Router mit Tableiste, Toast, Frage- und Formulardialog */
window.SZ = window.SZ || {};
SZ.UI = (() => {
  const routen = [];
  const TABS = [['#/gegner', 'Gegner', 'gegner'], ['#/live', 'Live', 'live'], ['#/spiele', 'Spiele', 'spiele'], ['#/mehr', 'Mehr', 'mehr']];
  const TAB_FUER = { gegner: 'gegner', analyse: 'gegner', druck: 'gegner', live: 'live', spiele: 'spiele', mehr: 'mehr' };

  function el(tag, attrs = {}, ...kinder) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
      else if (k === 'data') for (const [dk, dv] of Object.entries(v)) e.dataset[dk] = dv;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k in e && typeof v !== 'string') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kind of kinder.flat()) {
      if (kind == null || kind === false) continue;
      e.appendChild(typeof kind === 'string' || typeof kind === 'number' ? document.createTextNode(String(kind)) : kind);
    }
    return e;
  }

  function route(muster, render, opts = {}) {
    const keys = [];
    const re = new RegExp('^' + muster.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    const i = routen.findIndex(r => r.muster === muster);
    const eintrag = { muster, re, keys, render, opts };
    if (i >= 0) routen[i] = eintrag; else routen.push(eintrag);
  }

  function finde(hash) {
    const pfad = (hash || '').split('?')[0];
    for (const r of routen) {
      const m = pfad.match(r.re);
      if (m) { const params = {}; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1])); return { r, params }; }
    }
    return null;
  }

  let rendering = 0, letzterHash = null;
  async function render() {
    const app = document.getElementById('app');
    if (!app) return;
    if (!location.hash || location.hash === '#' || location.hash === '#/') { location.replace('#/gegner'); return; }
    const t = finde(location.hash);
    const meins = ++rendering;
    const gleicheSeite = letzterHash === location.hash, scrollY = window.scrollY; // neu() auf derselben Seite behält die Scrollposition
    letzterHash = location.hash;
    const seg = location.hash.replace(/^#\//, '').split('/')[0];
    const tab = TAB_FUER[seg] || null;
    let inhalt, opts = t ? t.r.opts : {};
    try { inhalt = t ? await t.r.render(t.params) : el('div', { class: 'leer' }, 'Seite nicht gefunden: ' + location.hash); }
    catch (e) { console.error(e); inhalt = el('div', { class: 'leer fehler' }, 'Fehler: ' + (e && e.message || e)); }
    if (meins !== rendering) return; // inzwischen weiter navigiert
    const titel = typeof opts.titel === 'function' ? opts.titel(t && t.params) : (opts.titel || 'Spielzettel');
    const wurzel = TABS.some(x => x[0] === location.hash.split('?')[0]);
    app.innerHTML = '';
    app.className = opts.vollbild ? 'vollbild' : '';
    if (!opts.ohneKopf) app.appendChild(el('header', { class: 'kopf' },
      !wurzel ? el('button', { class: 'zurueck', 'aria-label': 'Zurück', on: { click: () => zurueck(opts.zurueck, t && t.params) } }, '‹') : null,
      el('h1', {}, titel),
      opts.aktionen ? el('div', { class: 'kopf-aktionen' }, opts.aktionen(t && t.params)) : null));
    const main = el('main', { class: 'inhalt' + (gleicheSeite ? '' : ' wechsel') }, inhalt);
    app.appendChild(main);
    if (!opts.vollbild) app.appendChild(el('nav', { class: 'tabs' }, TABS.map(([h, text, key]) =>
      el('a', { class: 'tab' + (tab === key ? ' aktiv' : ''), href: h, data: { tab: key } }, el('span', { class: 'tab-symbol ' + key }), text))));
    window.scrollTo(0, gleicheSeite ? scrollY : 0);
  }

  function zurueck(ziel, params) {
    if (typeof ziel === 'function') ziel = ziel(params);
    if (ziel) { gehe(ziel); return; }
    const seg = location.hash.replace(/^#\//, '').split('/')[0];
    const tab = TAB_FUER[seg];
    const tabHash = tab ? '#/' + tab : '#/gegner';
    if (history.length > 1 && document.referrer !== '') history.back(); else gehe(tabHash);
    setTimeout(() => { if (!finde(location.hash)) gehe(tabHash); }, 60);
  }

  function gehe(hash) {
    if (location.hash === hash) render(); else location.hash = hash;
  }
  function neu() { return render(); }

  let gestartet = false;
  function start() {
    theme(theme());
    // iOS Safari zeigt :active beim Tippen nur, wenn irgendwo ein touchstart-Handler hängt
    if (!gestartet) { window.addEventListener('hashchange', render); document.addEventListener('touchstart', () => {}, { passive: true }); gestartet = true; }
    return render();
  }

  // Darstellung: 'system' folgt dem Gerät, 'hell'/'dunkel' erzwingen (html[data-theme]); gespeichert unter sz.theme
  const THEMES = ['system', 'hell', 'dunkel'];
  function theme(wert) {
    if (wert === undefined) { const t = SZ.DB.einstellung('theme'); return THEMES.includes(t) ? t : 'system'; }
    if (!THEMES.includes(wert)) wert = 'system';
    SZ.DB.einstellung('theme', wert === 'system' ? null : wert);
    if (wert === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = wert;
    return wert;
  }

  let toastTimer = null;
  function toast(text, ms = 1800) {
    let t = document.querySelector('.toast');
    if (!t) { t = el('div', { class: 'toast', role: 'status' }); document.body.appendChild(t); }
    t.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), ms);
  }

  function dialog(inhalt, { onAbbruch } = {}) {
    const hinter = el('div', { class: 'dialog-hinter' });
    const d = el('div', { class: 'dialog', role: 'dialog' }, inhalt);
    hinter.appendChild(d);
    document.body.appendChild(hinter);
    const schliessen = () => hinter.remove();
    hinter.addEventListener('click', e => { if (e.target === hinter && onAbbruch) { schliessen(); onAbbruch(); } });
    return { d, schliessen };
  }

  function frage(text, optionen, { abbrechen = true } = {}) {
    return new Promise(res => {
      const knoepfe = optionen.map(o => el('button', { class: 'knopf' + (o.gefahr ? ' gefahr' : ''), on: { click: () => { dlg.schliessen(); res(o.wert); } } }, o.text));
      if (abbrechen) knoepfe.push(el('button', { class: 'knopf still', on: { click: () => { dlg.schliessen(); res(null); } } }, 'Abbrechen'));
      const dlg = dialog([el('p', { class: 'dialog-text' }, text), el('div', { class: 'dialog-knoepfe' }, knoepfe)], { onAbbruch: () => res(null) });
    });
  }

  function formular(titel, felder, { ok = 'Speichern' } = {}) {
    return new Promise(res => {
      const eingaben = {};
      const zeilen = felder.map(f => {
        let inp;
        if (f.typ === 'auswahl') inp = el('select', { name: f.name }, (f.optionen || []).map(o => el('option', { value: o.wert == null ? '' : o.wert, selected: String(o.wert) === String(f.wert) }, o.text)));
        else if (f.typ === 'schalter') inp = el('input', { type: 'checkbox', name: f.name, checked: !!f.wert });
        else if (f.typ === 'mehrzeilig') inp = el('textarea', { name: f.name, rows: 3 }, f.wert == null ? '' : String(f.wert));
        else inp = el('input', { type: f.typ === 'datum' ? 'date' : f.typ === 'zahl' ? 'number' : 'text', name: f.name, value: f.wert == null ? '' : String(f.wert), placeholder: f.platzhalter || '', inputmode: f.typ === 'zahl' ? 'numeric' : null, autocomplete: 'off' });
        eingaben[f.name] = { inp, f };
        return el('label', { class: 'feld' + (f.typ === 'schalter' ? ' schalter' : '') }, f.typ === 'schalter' ? [inp, el('span', {}, f.label)] : [el('span', {}, f.label), inp]);
      });
      const lesen = () => {
        const out = {};
        for (const [n, { inp, f }] of Object.entries(eingaben)) {
          if (f.typ === 'schalter') out[n] = inp.checked;
          else if (f.typ === 'zahl') out[n] = inp.value === '' ? null : Number(inp.value);
          else out[n] = inp.value;
        }
        return out;
      };
      const form = el('form', { class: 'formular', on: { submit: e => { e.preventDefault(); for (const { inp, f } of Object.values(eingaben)) if (f.pflicht && !String(inp.value).trim()) { inp.focus(); return; } dlg.schliessen(); res(lesen()); } } },
        el('h2', {}, titel), zeilen,
        el('div', { class: 'dialog-knoepfe' }, el('button', { class: 'knopf', type: 'submit' }, ok), el('button', { class: 'knopf still', type: 'button', on: { click: () => { dlg.schliessen(); res(null); } } }, 'Abbrechen')));
      const dlg = dialog(form, { onAbbruch: () => res(null) });
      const erst = form.querySelector('input,select,textarea'); if (erst && erst.type !== 'checkbox') setTimeout(() => erst.focus(), 30);
    });
  }

  // Leerer Zustand: Hinweis plus optional ein Knopf ({knopf, on}) oder mehrere ({knoepfe: [{text, on, still}]})
  function leer(text, { knopf = null, on = null, knoepfe = null } = {}) {
    const liste = knoepfe || (knopf ? [{ text: knopf, on }] : []);
    return el('div', { class: 'leer' }, el('p', {}, text),
      liste.length ? el('div', { class: 'leer-knoepfe' }, liste.map(k => el('button', { class: 'knopf' + (k.still ? ' still' : ''), on: { click: k.on } }, k.text))) : null);
  }
  function datum(iso) {
    if (!iso || typeof iso !== 'string') return '';
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
  }
  const heute = () => new Date().toISOString().slice(0, 10);
  const prozent = q => Math.round((q || 0) * 100) + ' %';
  // Anzeigename eines Werfers: „Nr. 7 Max“; ohne lesbare Rückennummer (z. B. aus einer Videoanalyse) „Ohne Nummer“
  const werferName = w => (w.nummer == null ? 'Ohne Nummer' : 'Nr. ' + w.nummer) + (w.name ? ' ' + w.name : '');

  return { el, route, gehe, neu, start, toast, frage, formular, dialog, leer, theme, THEMES, datum, heute, prozent, werferName, TABS };
})();
