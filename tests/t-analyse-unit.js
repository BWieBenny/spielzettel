'use strict';
// Wurfbild-Erfassung: Gestenerkennung (reine Funktionen)
test('erkenneGeste: 3 Punkte innerhalb 5 px → tipp', () => {
  const g = SZ.Analyse.erkenneGeste([{ x: 0.5, y: 0.5 }, { x: 0.502, y: 0.501 }, { x: 0.503, y: 0.503 }], 400);
  eq(g.art, 'tipp'); deep(g.pos, { x: 0.5, y: 0.5 });
});
test('erkenneGeste: 40 Punkte über 200 px → wisch mit ≤ 24 Laufwegpunkten, pos = letzter', () => {
  const pts = []; for (let i = 0; i < 40; i++) pts.push({ x: 0.2 + i * 0.0125, y: 0.3 + i * 0.01 });
  const g = SZ.Analyse.erkenneGeste(pts, 400);
  eq(g.art, 'wisch'); ok(g.laufweg.length <= 24 && g.laufweg.length >= 2, 'Länge ' + g.laufweg.length);
  deep(g.pos, pts[39]); deep(g.laufweg[0], pts[0]); deep(g.laufweg[g.laufweg.length - 1], pts[39]);
});
test('erkenneGeste: Strecke knapp unter 12 px bleibt tipp, knapp darüber wisch', () => {
  eq(SZ.Analyse.erkenneGeste([{ x: 0, y: 0 }, { x: 11 / 400, y: 0 }], 400).art, 'tipp');
  eq(SZ.Analyse.erkenneGeste([{ x: 0, y: 0 }, { x: 13 / 400, y: 0 }], 400).art, 'wisch');
});
test('erkenneGeste: Punkt außerhalb wird auf 0–1 begrenzt', () => {
  const g = SZ.Analyse.erkenneGeste([{ x: -0.2, y: 0.5 }, { x: 0.5, y: 1.3 }], 400);
  deep(g.pos, { x: 0.5, y: 1 }); deep(g.laufweg[0], { x: 0, y: 0.5 });
  deep(SZ.Analyse.erkenneGeste([{ x: 1.4, y: -1 }], 400).pos, { x: 1, y: 0 });
});
test('glaette behält Anfang und Ende', () => {
  const pts = []; for (let i = 0; i < 100; i++) pts.push({ x: i / 100, y: 0 });
  const g = SZ.Analyse.glaette(pts, 24);
  ok(g.length <= 24, 'max'); deep(g[0], pts[0]); deep(g[g.length - 1], pts[99]);
  eq(SZ.Analyse.glaette(pts.slice(0, 5), 24).length, 5);
});
test('erkenneGeste: leere Liste → null', () => eq(SZ.Analyse.erkenneGeste([], 400), null));
