'use strict';
/* Spielzettel – Speicher: IndexedDB (Stores mannschaften, spiele), Rückfall auf Arbeitsspeicher; Einstellungen in localStorage */
window.SZ = window.SZ || {};
SZ.DB = (() => {
  let db = null;
  let speicher = null; // Rückfall: { mannschaften: Map, spiele: Map }
  const api = { nurSpeicher: false };

  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = (store, modus, fn) => new Promise((res, rej) => {
    const t = db.transaction(store, modus);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);
    t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });

  api.oeffne = async function (name = 'spielzettel') {
    if (db && db.name === name) return;
    if (db) { db.close(); db = null; }
    try {
      if (!window.indexedDB) throw new Error('kein IndexedDB');
      db = await new Promise((res, rej) => {
        const r = indexedDB.open(name, 1);
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains('mannschaften')) d.createObjectStore('mannschaften', { keyPath: 'id' });
          if (!d.objectStoreNames.contains('spiele')) { const s = d.createObjectStore('spiele', { keyPath: 'id' }); s.createIndex('datum', 'datum'); s.createIndex('art', 'art'); }
        };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blockiert'));
      });
      api.nurSpeicher = false;
    } catch (e) {
      db = null; speicher = { mannschaften: new Map(), spiele: new Map() }; api.nurSpeicher = true;
    }
  };
  api.verfuegbar = () => !!db;

  const alle = async store => db ? (await tx(store, 'readonly', s => s.getAll())) : Array.from(speicher[store].values());
  const put = async (store, obj) => { if (db) await tx(store, 'readwrite', s => s.put(obj)); else speicher[store].set(obj.id, SZ.Daten.klon(obj)); return obj; };
  const del = async (store, id) => { if (db) await tx(store, 'readwrite', s => s.delete(id)); else speicher[store].delete(id); };
  const get = async (store, id) => { if (db) return (await tx(store, 'readonly', s => s.get(id))) || null; const v = speicher[store].get(id); return v ? SZ.Daten.klon(v) : null; };
  const clear = async store => { if (db) await tx(store, 'readwrite', s => s.clear()); else speicher[store].clear(); };

  api.alleMannschaften = () => alle('mannschaften');
  api.speichereMannschaft = m => put('mannschaften', m);
  api.loescheMannschaft = id => del('mannschaften', id);
  api.alleSpiele = async () => (await alle('spiele')).sort((a, b) => (b.datum || '').localeCompare(a.datum || '') || (b.angelegt || '').localeCompare(a.angelegt || ''));
  api.holeSpiel = id => get('spiele', id);
  api.speichereSpiel = s => { s.geaendert = SZ.Daten.jetzt(); return put('spiele', s); };
  api.loescheSpiel = id => del('spiele', id);
  api.leere = async () => { await clear('mannschaften'); await clear('spiele'); };
  api.ersetzeAlles = async ({ mannschaften, spiele }) => {
    await api.leere();
    for (const m of mannschaften) await put('mannschaften', m);
    for (const s of spiele) await put('spiele', s);
  };

  api.einstellung = function (key, wert) {
    const k = 'sz.' + key;
    if (arguments.length < 2) { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
    try { if (wert == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(wert)); } catch (e) { /* voll oder gesperrt */ }
    return wert;
  };

  api.speicherStatus = async () => {
    let bestaendig = null, belegt = null;
    try { if (navigator.storage && navigator.storage.persisted) bestaendig = await navigator.storage.persisted(); } catch (e) { /* unbekannt */ }
    try { if (navigator.storage && navigator.storage.estimate) belegt = (await navigator.storage.estimate()).usage || 0; } catch (e) { /* unbekannt */ }
    const spiele = (await alle('spiele')).length;
    return { bestaendig, belegt, spiele };
  };

  return api;
})();
