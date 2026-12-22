'use strict';
// Mehr: Mannschaften, Kader, Zusammenführen, Sicherung, Dateien lesen/teilen
async function formAusfuellen(werte, knopfText = 'Speichern') {
  await until(() => $$('.dialog form').length, 1000, 'Formular');
  const d = $$('.dialog').filter(x => x.querySelector('form')).pop();
  for (const [k, v] of Object.entries(werte)) {
    const inp = $(`[name=${k}]`, d); ok(inp, 'Feld ' + k);
    if (inp.type === 'checkbox') inp.checked = !!v; else inp.value = v;
  }
  klick(knopf(knopfText, d));
  await sleep(60);
}
async function dialogWahl(text) {
  await until(() => $('.dialog'), 1000, 'Dialog');
  klick(knopf(text, $$('.dialog').pop())); await sleep(60);
}

test('Mehr: neue Mannschaft anlegen erscheint in Liste', async () => {
  await appStart('#/mehr');
  klick(knopf('Neue Mannschaft'));
  await formAusfuellen({ name: 'HSG Test', eigene: false });
  await until(() => $$('.mannschaft-zeile').some(z => z.textContent.includes('HSG Test')), 1000, 'Zeile');
  eq((await SZ.DB.alleMannschaften()).length, 1);
});

test('Mehr: Spieler hinzufügen und in Kaderliste sehen', async () => {
  await appStart('#/mehr');
  const m = SZ.Daten.neueMannschaft({ name: 'TSV Eigene', eigene: true }); await SZ.DB.speichereMannschaft(m);
  SZ.UI.gehe('#/mehr/mannschaft/' + m.id); await sleep(80);
  klick(knopf('Spieler hinzufügen'));
  await formAusfuellen({ nummer: 12, name: 'Tim Test', torhueter: true, position: 'LA' });
  await until(() => $$('.spieler-zeile').some(z => z.textContent.includes('Tim Test')), 1000, 'Spielerzeile');
  const g = (await SZ.DB.alleMannschaften())[0];
  eq(g.spieler.length, 1); eq(g.spieler[0].nummer, 12); eq(g.spieler[0].torhueter, true); eq(g.spieler[0].position, 'LA');
});

test('Mehr: fuehreSpielerZusammen schreibt spielerId in Würfen um und vereint Notizen', () => {
  const m = SZ.Daten.neueMannschaft({ name: 'HSG' });
  const a = SZ.Daten.neuerSpieler({ nummer: 7, name: 'Max' }), b = SZ.Daten.neuerSpieler({ nummer: 7, name: 'M. Mustermann' });
  a.notizen.push({ von: 'Benny', text: 'A', geaendert: '2026-01-01' }); b.notizen.push({ von: 'Kollege', text: 'B', geaendert: '2026-01-02' });
  m.spieler.push(a, b);
  const s = SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-01-01', heimId: m.id });
  s.ereignisse = [SZ.Daten.neuerWurf({ mannschaftId: m.id, spielerId: b.id, nummer: 7, pos: { x: .5, y: .5 } }), SZ.Daten.neuerWurf({ mannschaftId: m.id, spielerId: a.id, nummer: 7, pos: { x: .5, y: .5 }, torhueterId: b.id })];
  const r = SZ.Mehr.fuehreSpielerZusammen(m, [s], a.id, b.id);
  eq(r.mannschaft.spieler.length, 1); eq(r.mannschaft.spieler[0].id, a.id);
  eq(r.mannschaft.spieler[0].notizen.length, 2);
  ok(r.spiele[0].ereignisse.every(e => e.spielerId === a.id)); eq(r.spiele[0].ereignisse[1].torhueterId, a.id);
  deep(r.geaenderteSpiele, [s.id]);
});

test('Mehr: Zusammenführen über die Oberfläche', async () => {
  await appStart('#/mehr');
  const m = SZ.Daten.neueMannschaft({ name: 'HSG' });
  m.spieler.push(SZ.Daten.neuerSpieler({ nummer: 7, name: 'Max' }), SZ.Daten.neuerSpieler({ nummer: 7, name: 'Maxi' }));
  await SZ.DB.speichereMannschaft(m);
  SZ.UI.gehe('#/mehr/mannschaft/' + m.id); await sleep(80);
  $$('.spieler-zeile input[type=checkbox]').forEach(c => { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(30);
  klick(knopf('Zusammenführen'));
  await dialogWahl('Max behalten');
  await until(async () => true, 10, '');
  await sleep(80);
  eq((await SZ.DB.alleMannschaften())[0].spieler.length, 1);
});

test('Mehr: Mannschaft mit Spiel lässt sich nicht löschen', async () => {
  await appStart('#/mehr');
  const m = SZ.Daten.neueMannschaft({ name: 'HSG' }); await SZ.DB.speichereMannschaft(m);
  await SZ.DB.speichereSpiel(SZ.Daten.neuesSpiel({ art: 'analyse', datum: '2026-01-01', heimId: m.id, heimName: 'HSG' }));
  SZ.UI.gehe('#/mehr/mannschaft/' + m.id); await sleep(80);
  klick(knopf('Mannschaft löschen'));
  await sleep(60);
  ok($('.toast') && $('.toast').textContent.includes('Spiel'), 'Hinweis');
  eq((await SZ.DB.alleMannschaften()).length, 1);
});

test('Mehr: Mannschaft ohne Spiel löschen mit Nachfrage', async () => {
  await appStart('#/mehr');
  const m = SZ.Daten.neueMannschaft({ name: 'HSG' }); await SZ.DB.speichereMannschaft(m);
  SZ.UI.gehe('#/mehr/mannschaft/' + m.id); await sleep(80);
  klick(knopf('Mannschaft löschen'));
  await dialogWahl('Löschen');
  await sleep(60);
  eq((await SZ.DB.alleMannschaften()).length, 0);
});

test('Mehr: leseDatei mit kaputtem JSON wirft verständlichen Fehler', async () => {
  let fehler = null;
  try { await SZ.Mehr.leseDatei(new File(['{kaputt'], 'x.spielzettel.json', { type: 'application/json' })); } catch (e) { fehler = e; }
  ok(fehler && /JSON|lesbar/.test(fehler.message), 'Fehler: ' + (fehler && fehler.message));
  fehler = null;
  try { await SZ.Mehr.leseDatei(new File(['{"format":"anders"}'], 'x.json')); } catch (e) { fehler = e; }
  ok(fehler && fehler.message.includes('Unbekanntes Format'), 'Formatfehler');
});

test('Mehr: teileDatei ohne Teilen-Funktion lädt herunter', async () => {
  const alt = navigator.canShare;
  try {
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    const r = await SZ.Mehr.teileDatei({ a: 1 }, 'probe.spielzettel.json');
    eq(r, 'heruntergeladen');
  } finally { Object.defineProperty(navigator, 'canShare', { value: alt, configurable: true }); }
});

test('Mehr: Speicherstatus zeigt Anzahl Spiele', async () => {
  await appStart('#/mehr');
  await SZ.DB.speichereSpiel(SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01' }));
  SZ.UI.neu(); await sleep(100);
  ok($('.speicherstatus').textContent.includes('1 Spiel'), $('.speicherstatus').textContent);
});

test('Mehr: Kurzname speichern', async () => {
  await appStart('#/mehr');
  const inp = $('input[name=kurzname]'); inp.value = 'Benny'; inp.dispatchEvent(new Event('change', { bubbles: true }));
  await sleep(30);
  eq(SZ.DB.einstellung('von'), 'Benny');
});

test('Mehr: Sicherung einlesen (Hinzufügen) erhöht Spielezahl', async () => {
  await appStart('#/mehr');
  await SZ.DB.speichereSpiel(SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01' }));
  const b = await (await fetch('../docs/beispiel.spielzettel.json')).json(); b.sicherung = true;
  const file = new File([JSON.stringify(b)], 'Sicherung.spielzettel.json', { type: 'application/json' });
  const p = SZ.Mehr.sicherungEinlesen(file);
  await dialogWahl('Hinzufügen');
  await p;
  eq((await SZ.DB.alleSpiele()).length, 2); eq((await SZ.DB.alleMannschaften()).length, 2);
});

test('Mehr: Sicherung einlesen (Alles ersetzen) mit doppelter Nachfrage', async () => {
  await appStart('#/mehr');
  await SZ.DB.speichereSpiel(SZ.Daten.neuesSpiel({ art: 'live', datum: '2026-01-01' }));
  const b = await (await fetch('../docs/beispiel.spielzettel.json')).json(); b.sicherung = true;
  const p = SZ.Mehr.sicherungEinlesen(new File([JSON.stringify(b)], 's.json'));
  await dialogWahl('Alles ersetzen');
  await dialogWahl('Ja, alles ersetzen');
  await p;
  eq((await SZ.DB.alleSpiele()).length, 1); eq((await SZ.DB.alleSpiele())[0].art, 'analyse');
});

test('Mehr: Musterspiel laden legt das Spiel vom 19.12.2026 mit 93 Würfen und zwei Mannschaften an', async () => {
  await appStart('#/mehr');
  SZ.Mehr.musterspielUrl = '../docs/musterspiel.spielzettel.json'; // Testseite liegt unter /tests/
  klick(knopf('Musterspiel laden'));
  let spiele = []; for (let i = 0; i < 60 && spiele.length === 0; i++) { await sleep(100); spiele = await SZ.DB.alleSpiele(); }
  eq(spiele.length, 1);
  const [s] = spiele;
  eq(s.ereignisse.filter(e => e.typ === 'wurf').length, 93);
  eq(s.datum, '2026-12-19'); eq(s.endstand, '27:26');
  eq((await SZ.DB.alleMannschaften()).length, 2);
  ok(s.ereignisse.every(e => e.mannschaftId), 'mannschaftId fehlt');
});

test('Mehr: Darstellung mit Chips System/Hell/Dunkel, Dunkel schaltet um', async () => {
  await appStart('#/mehr');
  const karte = () => $$('.karte').find(x => x.querySelector('h2') && x.querySelector('h2').textContent === 'Darstellung');
  const k = karte(); ok(k, 'Karte Darstellung');
  deep($$('.chip', k).map(c => c.textContent.trim()), ['System', 'Hell', 'Dunkel']);
  ok($$('.chip', k)[0].classList.contains('aktiv'), 'System aktiv');
  klick($$('.chip', k)[2]); await sleep(80);
  eq(document.documentElement.dataset.theme, 'dunkel');
  ok($$('.chip', karte())[2].classList.contains('aktiv'), 'Dunkel aktiv');
  SZ.UI.theme('system');
});

test('Gegner: leere Liste zeigt Hinweis mit Knöpfen „Neue Analyse“ und „Neuer Gegner“', async () => {
  await appStart('#/gegner');
  const l = $('.gegner .leer'); ok(l, 'Leer-Hinweis');
  ok(knopf('Neue Analyse', l) && knopf('Neuer Gegner', l), 'Knöpfe im Hinweis');
});

test('Live: leere Übersicht zeigt Hinweis mit Knopf „Neues Spiel“', async () => {
  await appStart('#/live');
  const l = $('.live-uebersicht .leer'); ok(l, 'Leer-Hinweis'); ok(knopf('Neues Spiel', l), 'Knopf im Hinweis');
});

test('Spiele: leere Liste zeigt Hinweis mit Knopf „Musterspiel laden“', async () => {
  await appStart('#/spiele');
  const l = $('.spiele .leer'); ok(l, 'Leer-Hinweis'); ok(knopf('Musterspiel laden', l), 'Knopf im Hinweis');
});

test('Mehr: Musterspiel laden nimmt eingebettete Daten, wenn die Datei nicht erreichbar ist (Einzeldatei ohne Server)', async () => {
  await appStart('#/mehr');
  const alteUrl = SZ.Mehr.musterspielUrl;
  SZ.Mehr.musterspielUrl = '../docs/gibt-es-nicht.json';
  const daten = await (await fetch('../docs/beispiel.spielzettel.json')).json();
  const tag = document.createElement('script'); tag.type = 'application/json'; tag.id = 'musterspiel-daten'; tag.textContent = JSON.stringify(daten);
  document.head.appendChild(tag);
  try {
    klick(knopf('Musterspiel laden'));
    let spiele = []; for (let i = 0; i < 60 && spiele.length === 0; i++) { await sleep(100); spiele = await SZ.DB.alleSpiele(); }
    eq(spiele.length, daten.spiele.length);
    eq(spiele.reduce((n, s) => n + s.ereignisse.length, 0), daten.spiele.reduce((n, s) => n + s.ereignisse.length, 0));
  } finally { tag.parentNode.removeChild(tag); SZ.Mehr.musterspielUrl = alteUrl; }
});
