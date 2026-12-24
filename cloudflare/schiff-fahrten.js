// Cloudflare-Worker „schiff-fahrten“: gemeinsamer Speicher für die Fahrlinien der Rhein-Navigation.
// Braucht eine D1-Datenbank, eingebunden unter dem Namen DB. Die Tabelle legt er selbst an.
// Alle Apps senden dieselbe Kennung s; gespeichert werden Richtung, Weg und Wasserstand, keine Angabe zum Schiff. Die Eingangszeit dient nur
// dem Erkennen doppelter Fahrten und wird nach 2 Tagen gelöscht.
const HERKUNFT = 'https://benjamintoben-gif.github.io';
const KOPF = {'Access-Control-Allow-Origin': HERKUNFT, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Vary': 'Origin'};
const antwort = (daten, status = 200) => new Response(typeof daten === 'string' ? daten : JSON.stringify(daten), {status, headers: {...KOPF, 'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const SEITE = 10, NEUESTE = 400, JE_TAG = 300, DOPPELT_MS = 6 * 36e5;
let bereit = false;
function meter(p, i, q, j){
  const y = (p[i] - q[j]) * 1.11195, x = (p[i + 1] - q[j + 1]) * 1.11195 * Math.cos(p[i] / 1e5 * Math.PI / 180);
  return Math.sqrt(x * x + y * y);
}
function pruefe(f){
  if (!f || !/^[0-9a-f]{32}$/.test(f.s) || (f.r !== 'Berg' && f.r !== 'Tal')) return null;
  const p = f.p; if (!Array.isArray(p) || p.length % 2 || p.length < 40 || p.length > 40000) return null;
  let weg = 0, luecken = 0;
  for (let i = 0; i < p.length; i += 2){
    if (!Number.isInteger(p[i]) || !Number.isInteger(p[i + 1]) || p[i] < 4700000 || p[i] > 5400000 || p[i + 1] < 300000 || p[i + 1] > 1000000) return null;
    if (i){ const d = meter(p, i, p, i - 2); if (d > 300) luecken++; else weg += d; }
  }
  if (weg < 1500 || luecken > p.length / 20) return null;
  const pegel = Array.isArray(f.pegel) ? f.pegel.slice(0, 60).map(x => Array.isArray(x) && Number.isInteger(x[0]) && Array.isArray(x[2])
    ? [x[0], 0, x[2].slice(0, 20).map(w => [Number(w[0]) || 0, typeof w[1] === 'number' && Math.abs(w[1]) < 20 ? w[1] : null])] : null).filter(Boolean) : [];
  return {s: f.s, r: f.r, p, pegel, weg: Math.round(weg)};
}
export default {
  async fetch(anfrage, env){
    if (anfrage.method === 'OPTIONS') return new Response(null, {status: 204, headers: KOPF});
    try {
      if (!bereit){
        await env.DB.batch([
          env.DB.prepare('CREATE TABLE IF NOT EXISTS fahrten (id INTEGER PRIMARY KEY AUTOINCREMENT, s TEXT NOT NULL, r TEXT NOT NULL, weg INTEGER NOT NULL, enden TEXT NOT NULL, zeit INTEGER, d TEXT NOT NULL)'),
          env.DB.prepare('CREATE INDEX IF NOT EXISTS fahrten_s ON fahrten (s, id)'),
          env.DB.prepare('CREATE INDEX IF NOT EXISTS fahrten_zeit ON fahrten (zeit)')]);
        bereit = true;
      }
      if (anfrage.method === 'GET'){
        const u = new URL(anfrage.url).searchParams, s = u.get('s') || '';
        if (!/^[0-9a-f]{32}$/.test(s)) return antwort({fehler: 'Kennung fehlt'}, 400);
        let ab = Math.max(0, parseInt(u.get('ab'), 10) || 0);
        if (!ab){ const x = await env.DB.prepare('SELECT id FROM fahrten WHERE s = ? ORDER BY id DESC LIMIT 1 OFFSET ?').bind(s, NEUESTE).first(); if (x) ab = x.id; }
        const {results} = await env.DB.prepare('SELECT id, r, d FROM fahrten WHERE s = ? AND id > ? ORDER BY id LIMIT ?').bind(s, ab, SEITE).all();
        return antwort('{"mehr":' + (results.length === SEITE) + ',"fahrten":[' + results.map(z => '{"sid":' + z.id + ',"r":"' + z.r + '",' + z.d.slice(1)).join(',') + ']}');
      }
      if (anfrage.method === 'POST'){
        if (anfrage.headers.get('Origin') !== HERKUNFT) return antwort({fehler: 'nicht erlaubt'}, 403);
        const text = await anfrage.text(); if (text.length > 600000) return antwort({fehler: 'zu groß'}, 413);
        let f = null; try { f = pruefe(JSON.parse(text)); } catch(e) {}
        if (!f) return antwort({fehler: 'ungültig'}, 422);
        const jetzt = Date.now(), n = f.p.length, enden = [f.p[0], f.p[1], f.p[n - 2], f.p[n - 1]];
        // Zwei Handys an Bord zeichnen dieselbe Fahrt auf: nur einmal zählen (trifft auch ein anderes Schiff mit gleichem Start und Ziel in 6 Stunden)
        const {results} = await env.DB.prepare('SELECT id, weg, enden FROM fahrten WHERE s = ? AND r = ? AND zeit > ?').bind(f.s, f.r, jetzt - DOPPELT_MS).all();
        for (const z of results){
          const e = JSON.parse(z.enden);
          if (meter(enden, 0, e, 0) < 1500 && meter(enden, 2, e, 2) < 1500 && Math.abs(z.weg - f.weg) < 0.15 * Math.max(z.weg, f.weg)) return antwort({sid: z.id, doppelt: true});
        }
        const tag = await env.DB.prepare('SELECT COUNT(*) AS n FROM fahrten WHERE zeit > ?').bind(jetzt - 864e5).first();
        if (tag.n >= JE_TAG) return antwort({fehler: 'heute voll'}, 429);
        const [neu] = await env.DB.batch([
          env.DB.prepare('INSERT INTO fahrten (s, r, weg, enden, zeit, d) VALUES (?, ?, ?, ?, ?, ?)').bind(f.s, f.r, f.weg, JSON.stringify(enden), jetzt, JSON.stringify({pegel: f.pegel, p: f.p})),
          env.DB.prepare('UPDATE fahrten SET zeit = NULL WHERE zeit < ?').bind(jetzt - 2 * 864e5)]);
        return antwort({sid: neu.meta.last_row_id});
      }
      return antwort({fehler: 'nicht erlaubt'}, 405);
    } catch(e){ return antwort({fehler: 'Speicher nicht erreichbar'}, 503); }
  }
};
