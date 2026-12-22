'use strict';
// Druck: Spickzettel als Seiten, PNG-Export, Druck-Stylesheet
async function druckDaten() {
  await appStart('#/mehr');
  const g = SZ.Daten.neueMannschaft({ name: 'HSG Beispielhausen' });
  const s7 = SZ.Daten.neuerSpieler({ nummer: 7, name: 'Max' }), s9 = SZ.Daten.neuerSpieler({ nummer: 9, name: 'Nico' });
  s7.notizen.push({ von: 'Benny', text: 'Wirft nach Finte oben links', geaendert: '2026-12-01T00:00:00.000Z' });
  g.spieler.push(s7, s9);
  await SZ.DB.speichereMannschaft(g);
  const W = (sp, o) => SZ.Daten.neuerWurf(Object.assign({ mannschaftId: g.id, spielerId: sp.id, nummer: sp.nummer, name: sp.name, pos: { x: 0.3, y: 0.6 }, ziel: { x: 0.2, y: 0.2 } }, o));
  const a = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimId: g.id, heimName: g.name });
  a.ereignisse = [W(s7, { ergebnis: 'tor' }), W(s7, { ergebnis: 'gehalten', ziel: { x: 0.8, y: 0.8 } }), W(s7, { ergebnis: 'tor' }), W(s9, { ergebnis: 'vorbei', ziel: { x: 1.1, y: 0.5 } })];
  await SZ.DB.speichereSpiel(a);
  return { g, a, s7, s9 };
}

test('Druck: spickzettelHtml hat Übersicht plus eine Seite je Werfer', async () => {
  const { g, a } = await druckDaten();
  const html = SZ.Druck.spickzettelHtml(g, [a], {});
  eq($$('.druck-seite', html).length, 3);
  ok($('.druck-seite.uebersicht', html), 'Übersicht');
  eq($$('.druck-seite.werfer', html).length, 2);
  ok(html.textContent.includes('HSG Beispielhausen') && html.textContent.includes('12.11.2026'));
  ok($$('.druck-seite.werfer', html)[0].textContent.includes('Wirft nach Finte'), 'Notiz auf der Werferseite');
});

test('Druck: Übersichtstabelle enthält Quote in Prozent und Mini-Tor', async () => {
  const { g, a } = await druckDaten();
  const html = SZ.Druck.spickzettelHtml(g, [a], {});
  const zeilen = $$('.uebersicht table tbody tr', html);
  eq(zeilen.length, 2);
  ok(zeilen[0].textContent.includes('67 %'), zeilen[0].textContent);
  ok(zeilen[0].querySelector('svg.tor'), 'Mini-Tor');
});

test('Druck: Filter wirkt auf den Spickzettel', async () => {
  const { g, a } = await druckDaten();
  const html = SZ.Druck.spickzettelHtml(g, [a], { ergebnis: ['tor'] });
  eq($$('.druck-seite.werfer', html).length, 1);
});

test('Druck: alsBild liefert PNG-Blob > 1000 Bytes', async () => {
  const { g, a } = await druckDaten();
  const html = SZ.Druck.spickzettelHtml(g, [a], {});
  document.body.appendChild(html);
  try {
    const blob = await SZ.Druck.alsBild($('.druck-seite.uebersicht', html), { breite: 600 });
    ok(blob instanceof Blob, 'Blob'); eq(blob.type, 'image/png'); ok(blob.size > 1000, 'Größe ' + blob.size);
  } finally { html.remove(); }
});

test('Druck: Ansicht #/druck zeigt Seiten und Knöpfe', async () => {
  const { g } = await druckDaten();
  SZ.UI.gehe('#/druck/' + g.id); await sleep(150);
  ok($$('.druck-seite').length >= 3, 'Seiten'); ok(knopf('Drucken / Als PDF'), 'Drucken'); ok(knopf('Als Bild teilen'), 'Bild'); ok(knopf('Zurück'), 'Zurück');
});

test('Druck: Druck-Stylesheet blendet Tableiste aus', () => {
  let gefunden = false;
  for (const sh of document.styleSheets) {
    let regeln; try { regeln = sh.cssRules; } catch (e) { continue; }
    for (const r of regeln) if (r.media && /print/.test(r.media.mediaText)) for (const rr of r.cssRules) if (/\.tabs/.test(rr.selectorText || '') && /none/.test(rr.style.display)) gefunden = true;
  }
  ok(gefunden, 'Regel @media print .tabs{display:none}');
});

test('Druck: „Als Bild teilen“ erzeugt die Bilder und teilt erst auf „Jetzt teilen“ (Nutzeraktion)', async () => {
  const { g } = await druckDaten();
  SZ.UI.gehe('#/druck/' + g.id); await sleep(150);
  const alt = SZ.Mehr.teileDateien; const gefangen = [];
  SZ.Mehr.teileDateien = async files => { gefangen.push(files); return 'geteilt'; };
  try {
    klick(knopf('Als Bild teilen'));
    await until(() => knopf('Jetzt teilen'), 8000, 'Knopf Jetzt teilen');
    eq(gefangen.length, 0, 'noch nicht geteilt');
    klick(knopf('Jetzt teilen')); await sleep(100);
    eq(gefangen.length, 1); eq(gefangen[0].length, 3); ok(gefangen[0][0].name.endsWith('.png'));
  } finally { SZ.Mehr.teileDateien = alt; }
});

test('Druck: Werferseite ohne Rückennummer trägt „Ohne Nummer“ statt „Nr. null“', async () => {
  const { g, a } = await druckDaten();
  a.ereignisse.push(SZ.Daten.neuerWurf({ mannschaftId: g.id, spielerId: null, nummer: null, name: '', pos: { x: 0.5, y: 0.5 }, ziel: { x: 0.5, y: 0.5 }, ergebnis: 'gehalten' }));
  const html = SZ.Druck.spickzettelHtml(g, [a], {});
  const seiten = $$('.druck-seite.werfer', html);
  eq(seiten.length, 3);
  ok(seiten.some(s => s.querySelector('h1').textContent.startsWith('Ohne Nummer')), seiten.map(s => s.querySelector('h1').textContent).join('|'));
  ok(!html.textContent.includes('null'), 'kein „null“ im Spickzettel');
});
