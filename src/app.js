'use strict';
/* Spielzettel – Start: Speicher öffnen, Beständigkeit anfordern, Router starten */
window.SZ = window.SZ || {};
SZ.VERSION = '__VERSION__';
SZ.app = async function () {
  await SZ.DB.oeffne(window.SZ_TEST ? 'spielzettel-test' : 'spielzettel');
  if (!window.SZ_TEST && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  for (const k of ['Gegner', 'Analyse', 'Live', 'Spiele', 'Mehr', 'Druck']) if (SZ[k] && SZ[k].routen) SZ[k].routen();
  await SZ.UI.start();
};
if (!window.SZ_TEST) window.addEventListener('load', () => { SZ.app().catch(e => { console.error(e); document.getElementById('app').textContent = 'Start fehlgeschlagen: ' + (e && e.message || e); }); });
