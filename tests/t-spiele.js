'use strict';
// Spiele: Datenbankansicht, Suche, Teilen, Einlesen mit Nachfragen, Mehrfachauswahl
async function spieleStart() {
  await appStart('#/mehr');
  const g = SZ.Daten.neueMannschaft({ name: 'HSG Beispielhausen' }); g.spieler.push(SZ.Daten.neuerSpieler({ nummer: 7, name: 'Max' }));
  const e = SZ.Daten.neueMannschaft({ name: 'TSV Musterstadt', eigene: true });
  await SZ.DB.speichereMannschaft(g); await SZ.DB.speichereMannschaft(e);
  const a = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-11-12', heimId: g.id, heimName: g.name, von: 'Benny', saison: '2026/27' });
  a.ereignisse.push(SZ.Daten.neuerWurf({ mannschaftId: g.id, spielerId: g.spieler[0].id, nummer: 7, pos: { x: .3, y: .6 }, ziel: { x: .2, y: .2 } }));
  const l = SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-12-05', heimId: e.id, heimName: e.name, gastName: 'TV Irgendwo' });
  await SZ.DB.speichereSpiel(a); await SZ.DB.speichereSpiel(l);
  SZ.UI.gehe('#/spiele'); await sleep(120);
  return { g, e, a, l };
}
async function beispielDatei() { return (await fetch('../docs/beispiel.spielzettel.json')).json(); }
function mitAbgefangenemTeilen(fn) {
  const alt = SZ.Mehr.teileDateien; const gefangen = [];
  SZ.Mehr.teileDateien = async files => { for (const f of files) gefangen.push(JSON.parse(await f.text())); return 'geteilt'; };
  return fn(gefangen).finally(() => { SZ.Mehr.teileDateien = alt; });
}

test('Spiele: Liste zeigt Analyse und Live mit Datum', async () => {
  await spieleStart();
  const z = $$('.spiel-zeile'); eq(z.length, 2);
  ok(z[0].textContent.includes('05.12.2026') && z[0].textContent.includes('Live'), z[0].textContent);
  ok(z[1].textContent.includes('12.11.2026') && z[1].textContent.includes('Analyse') && z[1].textContent.includes('Benny'), z[1].textContent);
});

test('Spiele: Suche filtert nach Gegnername', async () => {
  await spieleStart();
  const inp = $('.spiele input[name=suche]'); inp.value = 'irgendwo'; inp.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(80);
  eq($$('.spiel-zeile').length, 1); ok($('.spiel-zeile').textContent.includes('Irgendwo'));
});

test('Spiele: Chips filtern nach Art', async () => {
  await spieleStart();
  klick($$('.spiele .chip').find(c => c.textContent.trim() === 'Analyse')); await sleep(80);
  eq($$('.spiel-zeile').length, 1); ok($('.spiel-zeile').textContent.includes('Beispielhausen'));
});

test('Spiele: Tipp öffnet Analyse bzw. Live-Auswertung', async () => {
  const { a, l } = await spieleStart();
  klick($$('.spiel-zeile')[1]); await until(() => location.hash === '#/analyse/' + a.id, 1000, 'Analyse');
  SZ.UI.gehe('#/spiele'); await sleep(100);
  klick($$('.spiel-zeile')[0]); await until(() => location.hash === '#/live/' + l.id + '/auswertung', 1000, 'Live-Auswertung');
});

test('Spiele: teile erzeugt Datei mit nur beteiligten Mannschaften', async () => {
  const { a } = await spieleStart();
  await mitAbgefangenemTeilen(async gefangen => {
    await SZ.Spiele.teile([a.id]);
    eq(gefangen.length, 1); eq(gefangen[0].format, 'spielzettel'); eq(gefangen[0].spiele.length, 1); eq(gefangen[0].mannschaften.length, 1); eq(gefangen[0].mannschaften[0].name, 'HSG Beispielhausen');
  });
});

test('Spiele: einlesen Beispiel in leere DB → 1 Spiel, 2 Mannschaften', async () => {
  await appStart('#/spiele');
  const b = await SZ.Spiele.einlesen(await beispielDatei());
  eq(b.neu, 1);
  eq((await SZ.DB.alleSpiele()).length, 1); eq((await SZ.DB.alleMannschaften()).length, 2);
  eq((await SZ.DB.alleSpiele())[0].eingelesenVon, 'Benny');
});

test('Spiele: zweites Einlesen → Frage erscheint; „Beide behalten“ → 2 Spiele, Spieleranzahl gleich', async () => {
  await appStart('#/spiele');
  await SZ.Spiele.einlesen(await beispielDatei());
  const sp = (await SZ.DB.alleSpiele())[0];
  const datei = SZ.Daten.exportiere({ mannschaften: await SZ.DB.alleMannschaften(), spiele: [sp], von: 'Benny' });
  const p = SZ.Spiele.einlesen(JSON.parse(JSON.stringify(datei)));
  await dialogWahl('Beide behalten');
  await p;
  eq((await SZ.DB.alleSpiele()).length, 2);
  eq((await SZ.DB.alleMannschaften()).find(m => m.name === 'HSG Beispielhausen').spieler.length, 3);
});

test('Spiele: zweites Einlesen mit „Ersetzen“ → 1 Spiel mit neuen Ereignissen', async () => {
  await appStart('#/spiele');
  await SZ.Spiele.einlesen(await beispielDatei());
  const sp = (await SZ.DB.alleSpiele())[0];
  const datei = SZ.Daten.exportiere({ mannschaften: await SZ.DB.alleMannschaften(), spiele: [sp], von: 'Kollege' });
  datei.spiele[0].ereignisse.pop();
  const p = SZ.Spiele.einlesen(JSON.parse(JSON.stringify(datei)));
  await dialogWahl('Ersetzen');
  await p;
  const alle = await SZ.DB.alleSpiele(); eq(alle.length, 1); eq(alle[0].ereignisse.length, 3); eq(alle[0].eingelesenVon, 'Kollege');
});

test('Spiele: Einlesen mit unklarer Mannschaft fragt mit Kandidaten', async () => {
  await appStart('#/spiele');
  await SZ.DB.speichereMannschaft(SZ.Daten.neueMannschaft({ name: 'HSG Beispielhausen' }));
  await SZ.DB.speichereMannschaft(SZ.Daten.neueMannschaft({ name: 'HSG Beispielhausen' }));
  const p = SZ.Spiele.einlesen(await beispielDatei());
  await until(() => $('.dialog'), 1000, 'Frage');
  const d = $$('.dialog').pop();
  ok(d.textContent.includes('HSG Beispielhausen'), 'nennt die Mannschaft');
  eq($$('button', d).filter(b => b.textContent.includes('HSG Beispielhausen')).length, 2, 'zwei Kandidaten');
  ok(knopf('Neu anlegen', d), 'Neu anlegen');
  klick(knopf('Neu anlegen', d));
  await p;
  eq((await SZ.DB.alleMannschaften()).filter(m => m.name === 'HSG Beispielhausen').length, 3);
});

test('Spiele: Einlesen kaputter Datei → Fehlerdialog, DB unverändert', async () => {
  await spieleStart();
  const p = SZ.Spiele.einlesenDateien([new File(['{"format":"spielzettel","version":1,"mannschaften":[],"spiele":[{"art":"analyse","datum":"x","ereignisse":[]}]}'], 'k.json')]);
  await until(() => $('.dialog'), 1000, 'Fehlerdialog');
  ok($$('.dialog').pop().textContent.includes('Spiel 1'), $$('.dialog').pop().textContent);
  await dialogWahl('OK');
  await p;
  eq((await SZ.DB.alleSpiele()).length, 2);
});

test('Spiele: Mehrfachauswahl löschen entfernt beide', async () => {
  await spieleStart();
  klick(knopf('Auswählen')); await sleep(60);
  $$('.spiel-zeile input[type=checkbox]').forEach(c => { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(40);
  klick(knopf('Löschen (2)'));
  await dialogWahl('Löschen');
  await sleep(100);
  eq((await SZ.DB.alleSpiele()).length, 0);
});

test('Spiele: Mehrfachauswahl teilen → eine Datei mit 2 Spielen', async () => {
  await spieleStart();
  await mitAbgefangenemTeilen(async gefangen => {
    klick(knopf('Auswählen')); await sleep(60);
    $$('.spiel-zeile input[type=checkbox]').forEach(c => { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
    await sleep(40);
    klick(knopf('Teilen (2)')); await sleep(150);
    eq(gefangen.length, 1); eq(gefangen[0].spiele.length, 2); eq(gefangen[0].mannschaften.length, 2);
  });
});
