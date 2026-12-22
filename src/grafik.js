'use strict';
/* Spielzettel – SVG-Grafik: Halbfeld (Draufsicht), Tor mit Rand, Punktewolke, Laufwege, Verlaufslinie, Legende.
   Maßstab Feld: 20 px je Meter, Torlinie unten (y = 1), oben y = 0 entspricht 15 m vor dem Tor. */
window.SZ = window.SZ || {};
SZ.Grafik = (() => {
  const FELD = { w: 400, h: 300 };
  const TOR = { w: 300, h: 200, rand: 40 };
  const PXM = 20; // Pixel je Meter
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f = n => Math.round(n * 10) / 10;

  const feldZuSvg = p => ({ x: p.x * FELD.w, y: p.y * FELD.h });
  const svgZuFeld = (x, y) => ({ x: x / FELD.w, y: y / FELD.h });
  const torZuSvg = z => ({ x: TOR.rand + z.x * TOR.w, y: TOR.rand + z.y * TOR.h });
  const svgZuTor = (x, y) => ({ x: (x - TOR.rand) / TOR.w, y: (y - TOR.rand) / TOR.h });

  function feld({ wuerfe = [], laufwege = true, klasse = '' } = {}) {
    const gl = FELD.h, cx = FELD.w / 2, pl = cx - 1.5 * PXM, pr = cx + 1.5 * PXM; // Torlinie, Pfosten
    const r6 = 6 * PXM, r9 = 9 * PXM;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FELD.w} ${FELD.h}" class="feld ${esc(klasse)}" preserveAspectRatio="xMidYMid meet">`;
    s += `<rect class="feld-boden" x="0" y="0" width="${FELD.w}" height="${FELD.h}"/>`;
    s += `<path class="freiwurf" d="M ${f(pl - r9)} ${gl} A ${r9} ${r9} 0 0 1 ${pl} ${gl - r9} L ${pr} ${gl - r9} A ${r9} ${r9} 0 0 1 ${f(pr + r9)} ${gl}"/>`;
    s += `<path class="torraum" d="M ${pl - r6} ${gl} A ${r6} ${r6} 0 0 1 ${pl} ${gl - r6} L ${pr} ${gl - r6} A ${r6} ${r6} 0 0 1 ${pr + r6} ${gl} Z"/>`;
    s += `<line class="siebenmeter" x1="${cx - 10}" y1="${gl - 7 * PXM}" x2="${cx + 10}" y2="${gl - 7 * PXM}"/>`;
    s += `<line class="vierlinie" x1="${cx - 2}" y1="${gl - 4 * PXM}" x2="${cx + 2}" y2="${gl - 4 * PXM}"/>`;
    s += `<rect class="tor-symbol" x="${pl}" y="${gl - 6}" width="${pr - pl}" height="6"/>`;
    if (laufwege) for (const w of wuerfe) {
      if (!w.laufweg || w.laufweg.length < 2) continue;
      const pts = w.laufweg.map(p => { const q = feldZuSvg(p); return f(q.x) + ',' + f(q.y); }).join(' ');
      s += `<polyline class="laufweg" data-id="${esc(w.id)}" points="${pts}"/>`;
    }
    for (const w of wuerfe) {
      if (!w.pos) continue;
      const q = feldZuSvg(w.pos);
      s += `<circle class="wurf wurf-${esc(w.ergebnis || 'offen')}" data-id="${esc(w.id)}" cx="${f(q.x)}" cy="${f(q.y)}" r="6"/>`;
    }
    return s + '</svg>';
  }

  function form(wurfart) {
    switch (wurfart) {
      case 'dreher': return '<polygon points="0,-8 8,0 0,8 -8,0"/>';
      case 'heber': return '<polygon points="0,-8 8,6 -8,6"/>';
      case 'aufsetzer': return '<rect x="-6.5" y="-6.5" width="13" height="13"/>';
      case 'sprung': return '<circle r="7"/><circle class="kern" r="2.2"/>';
      case 'unterarm': return '<polygon points="0,8 8,-6 -8,-6"/>';
      case 'fall': return '<polygon points="-7,-7 7,-7 7,7 -7,7" transform="rotate(45)"/>';
      default: return '<circle r="7"/>';
    }
  }

  function tor({ wuerfe = [], raster = false, klasse = '' } = {}) {
    const W = TOR.w + 2 * TOR.rand, H = TOR.h + 2 * TOR.rand, R = TOR.rand;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="tor ${esc(klasse)}" preserveAspectRatio="xMidYMid meet">`;
    s += `<rect class="tor-rand" x="0" y="0" width="${W}" height="${H}"/>`;
    s += `<rect class="tor-innen" x="${R}" y="${R}" width="${TOR.w}" height="${TOR.h}"/>`;
    s += `<rect class="tor-boden" x="0" y="${R + TOR.h}" width="${W}" height="${R}"/>`;
    if (raster) {
      for (let i = 1; i < 3; i++) {
        s += `<line class="raster" x1="${R + i * TOR.w / 3}" y1="${R}" x2="${R + i * TOR.w / 3}" y2="${R + TOR.h}"/>`;
        s += `<line class="raster" x1="${R}" y1="${R + i * TOR.h / 3}" x2="${R + TOR.w}" y2="${R + i * TOR.h / 3}"/>`;
      }
    }
    s += `<path class="tor-rahmen" d="M ${R} ${R + TOR.h} L ${R} ${R} L ${R + TOR.w} ${R} L ${R + TOR.w} ${R + TOR.h}"/>`;
    for (const w of wuerfe) {
      if (!w.ziel) continue;
      const q = torZuSvg(w.ziel);
      s += `<g class="punkt punkt-${esc(w.ergebnis || 'offen')} form-${esc(w.wurfart || 'keine')}${w.finte ? ' finte' : ''}" data-id="${esc(w.id)}" transform="translate(${f(q.x)},${f(q.y)})">${form(w.wurfart)}</g>`;
    }
    return s + '</svg>';
  }

  function verlauf(punkte = []) {
    const W = 600, H = 200, m = 24;
    const maxT = Math.max(1, ...punkte.map(p => Math.max(p.eigene, p.gegner)));
    const x = min => m + Math.min(60, Math.max(0, min)) / 60 * (W - 2 * m);
    const y = t => H - m - t / maxT * (H - 2 * m);
    const linie = (k, cls) => `<polyline class="${cls}" fill="none" points="${[[x(0), y(0)], ...punkte.map(p => [x(p.minute), y(p[k])])].map(q => f(q[0]) + ',' + f(q[1])).join(' ')}"/>`;
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="verlauf" preserveAspectRatio="none">`;
    s += `<line class="achse" x1="${m}" y1="${H - m}" x2="${W - m}" y2="${H - m}"/><line class="achse halbzeit" x1="${x(30)}" y1="${m}" x2="${x(30)}" y2="${H - m}"/>`;
    s += linie('eigene', 'linie-eigene') + linie('gegner', 'linie-gegner');
    return s + '</svg>';
  }

  // nur: optional Liste vorkommender Werte ('offen' bzw. 'keine' für fehlende Angabe); ohne nur = alle Einträge
  function legende(art, nur = null) {
    const B = SZ.Daten.BESCHRIFTUNG;
    const mini = inner => `<svg viewBox="-10 -10 20 20" class="legende-symbol">${inner}</svg>`;
    const zeige = v => !nur || nur.includes(v);
    if (art === 'wurfart') return '<div class="legende">' + SZ.Daten.WURFARTEN.filter(zeige).map(w => `<span class="legende-eintrag form-${w}">${mini(form(w))} ${esc(B[w])}</span>`).join('') + (zeige('keine') ? `<span class="legende-eintrag">${mini('<circle r="7"/>')} ohne Angabe</span>` : '') + '</div>';
    return '<div class="legende">' + SZ.Daten.ERGEBNISSE.filter(zeige).map(e => `<span class="legende-eintrag punkt-${e}">${mini('<circle r="7"/>')} ${esc(B[e])}</span>`).join('') + (zeige('offen') ? `<span class="legende-eintrag punkt-offen">${mini('<circle r="7"/>')} offen</span>` : '') + '</div>';
  }

  return { FELD, TOR, PXM, feld, tor, verlauf, legende, feldZuSvg, svgZuFeld, torZuSvg, svgZuTor, form };
})();
