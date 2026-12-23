'use strict';
test('Testbibliothek läuft', () => eq(1 + 1, 2));

// Ohne JavaScript (z. B. iPhone-Schnellansicht einer HTML-Datei) darf nicht nur eine leere blaue Seite stehen:
// die gebaute index.html trägt im App-Container einen statischen Hinweis mit dem Weg zur installierbaren Fassung.
test('index.html: App-Container enthält Starthinweis mit Link zur Pages-Adresse', async () => {
  const html = await (await fetch('../index.html')).text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const app = doc.getElementById('app');
  ok(app, '#app fehlt');
  const hinweis = app.querySelector('.start-hinweis');
  ok(hinweis, 'Starthinweis fehlt im App-Container');
  ok(hinweis.textContent.includes('wird geladen'), 'Ladetext');
  ok(hinweis.textContent.includes('Schnellansicht'), 'Nennt die Schnellansicht als Ursache');
  const a = hinweis.querySelector('a[href="https://bwiebenny.github.io/spielzettel/"]');
  ok(a, 'Link zur Pages-Adresse fehlt');
  ok(html.includes('.start-hinweis{'), 'Stil für den Hinweis fehlt');
});
