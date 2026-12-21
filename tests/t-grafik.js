'use strict';
// SVG-Grafik: Feld, Tor, Punktewolke, Laufwege, Verlauf, Umrechnungen
const G = () => SZ.Grafik;
function svgDoc(s) { const d = new DOMParser().parseFromString(s, 'image/svg+xml'); ok(!d.querySelector('parsererror'), 'SVG gültig'); return d; }
function wg(o) { return SZ.Daten.neuerWurf(Object.assign({ mannschaftId: 'm', nummer: 7, pos: { x: 0.5, y: 0.6 }, ziel: { x: 0.5, y: 0.5 } }, o)); }

test('feld: enthält Torraum und 7-m-Marke', () => {
  const d = svgDoc(G().feld({}));
  ok(d.querySelector('.torraum'), 'Torraum'); ok(d.querySelector('.freiwurf'), 'Freiwurflinie'); ok(d.querySelector('.siebenmeter'), '7-m-Marke'); ok(d.querySelector('.tor-symbol'), 'Tor');
});
test('feld: ein Wurf → ein circle.wurf-tor mit data-id', () => {
  const w = wg({ ergebnis: 'tor' });
  const d = svgDoc(G().feld({ wuerfe: [w] }));
  const c = d.querySelectorAll('circle.wurf'); eq(c.length, 1); ok(c[0].classList.contains('wurf-tor')); eq(c[0].getAttribute('data-id'), w.id);
});
test('feld: Laufweg → polyline mit 4 Punkten', () => {
  const w = wg({ laufweg: [{ x: 0.2, y: 0.3 }, { x: 0.25, y: 0.45 }, { x: 0.3, y: 0.55 }, { x: 0.32, y: 0.62 }] });
  const d = svgDoc(G().feld({ wuerfe: [w] }));
  const p = d.querySelectorAll('polyline.laufweg'); eq(p.length, 1);
  eq(p[0].getAttribute('points').trim().split(/\s+/).length, 4);
  eq(svgDoc(G().feld({ wuerfe: [w], laufwege: false })).querySelectorAll('polyline.laufweg').length, 0);
});
test('tor: Wurf ohne ziel erzeugt keinen Punkt', () => {
  const d = svgDoc(G().tor({ wuerfe: [wg({ ziel: null, ergebnis: 'geblockt' }), wg({ ergebnis: 'tor' })] }));
  eq(d.querySelectorAll('.punkt').length, 1);
});
test('tor: Klassen je Ergebnis und Form je Wurfart', () => {
  const d = svgDoc(G().tor({ wuerfe: [wg({ ergebnis: 'gehalten', wurfart: 'dreher' })] }));
  const p = d.querySelector('.punkt'); ok(p.classList.contains('punkt-gehalten')); ok(p.classList.contains('form-dreher'));
  ok(d.querySelector('.punkt polygon'), 'Raute für Dreher');
});
test('tor: ziel außerhalb liegt im Rand', () => {
  const T = G().TOR;
  const d = svgDoc(G().tor({ wuerfe: [wg({ ziel: { x: 1.1, y: 0.5 }, ergebnis: 'vorbei' })] }));
  const p = d.querySelector('.punkt'); const tr = p.getAttribute('transform'); const x = parseFloat(tr.match(/translate\(([-\d.]+)/)[1]);
  ok(x > T.rand + T.w, 'x ' + x + ' rechts vom Tor'); ok(x <= T.rand * 2 + T.w, 'innerhalb der Grafik');
});
test('tor: raster zeichnet 3×3-Hilfslinien', () => {
  eq(svgDoc(G().tor({ raster: true })).querySelectorAll('.raster').length, 4);
  eq(svgDoc(G().tor({})).querySelectorAll('.raster').length, 0);
});
test('svgZuTor ∘ torZuSvg ist Identität (±0.001)', () => {
  for (const z of [{ x: 0, y: 0 }, { x: 0.37, y: 0.81 }, { x: 1.2, y: -0.1 }]) {
    const s = G().torZuSvg(z), r = G().svgZuTor(s.x, s.y);
    ok(Math.abs(r.x - z.x) < 0.001 && Math.abs(r.y - z.y) < 0.001, JSON.stringify([z, r]));
  }
});
test('svgZuFeld ∘ feldZuSvg ist Identität', () => {
  for (const p of [{ x: 0, y: 0 }, { x: 0.5, y: 0.72 }, { x: 1, y: 1 }]) {
    const s = G().feldZuSvg(p), r = G().svgZuFeld(s.x, s.y);
    ok(Math.abs(r.x - p.x) < 0.001 && Math.abs(r.y - p.y) < 0.001, JSON.stringify([p, r]));
  }
});
test('torZuSvg: Tor-Innenraum liegt innerhalb des Rands', () => {
  const T = G().TOR; const a = G().torZuSvg({ x: 0, y: 0 }), b = G().torZuSvg({ x: 1, y: 1 });
  eq(a.x, T.rand); eq(a.y, T.rand); eq(b.x, T.rand + T.w); eq(b.y, T.rand + T.h);
});
test('verlauf: zwei polyline', () => {
  const d = svgDoc(G().verlauf([{ minute: 3, eigene: 1, gegner: 0 }, { minute: 15, eigene: 1, gegner: 1 }]));
  eq(d.querySelectorAll('polyline').length, 2);
  ok(svgDoc(G().verlauf([])), 'leer ohne Fehler');
});
test('legende: Ergebnisse und Wurfarten als HTML', () => {
  const e = G().legende('ergebnis'); ok(e.includes('Tor') && e.includes('Gehalten'));
  const w = G().legende('wurfart'); ok(w.includes('Dreher') && w.includes('<svg'));
});
