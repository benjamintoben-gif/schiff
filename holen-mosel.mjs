// Holt die Mosel (Koblenz – Apach) einmal pro Woche aus OpenStreetMap und speichert sie in mosel.json:
// Fahrwasser-Linie, Tonnen, Tafeln, Kilometertafeln. Läuft per GitHub-Workflow (mosel.yml). netz.json und zeichen.json bleiben davon unberührt.
import fs from 'fs';
const SERVER = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const GEBIET = '49.44,6.33,50.38,7.62';   // Süd, West, Nord, Ost
const ARTEN = new Set(['beacon_lateral', 'buoy_lateral', 'beacon_cardinal', 'buoy_cardinal', 'beacon_special_purpose', 'buoy_special_purpose',
  'beacon_isolated_danger', 'buoy_isolated_danger', 'buoy_safe_water', 'notice', 'distance_mark']);
const warte = ms => new Promise(r => setTimeout(r, ms));
async function hole(q){
  for (let runde = 0; runde < 5; runde++){
    if (runde) await warte(runde * 30000);
    for (const url of SERVER){
      try {
        const r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Rhein-Navigation (GitHub Actions)'}, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(240000)});
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        if (!j.elements || !j.elements.length) throw new Error('leer ' + (j.remark || ''));
        return j.elements;
      } catch(e){ console.log(url, e.message); }
    }
  }
  throw new Error('kein Server');
}
// bild() und zusatz() wie in holen-zeichen.py
function bild(t){
  const typ = t['seamark:type'] || '', farbe = (t['seamark:' + typ + ':colour'] || '').split(';')[0];
  if (typ === 'notice') return ['information', 'recommendation'].includes(t['seamark:notice:function']) ? 'z_tafel_blau' : 'z_tafel_rot';
  if (typ === 'distance_mark') return 'z_km';
  const art = typ.startsWith('buoy') ? 'tonne' : 'bake', f = {red: 'rot', green: 'gruen', yellow: 'gelb'}[farbe];
  if (typ.includes('cardinal')) return 'z_' + art + '_gelbschwarz';
  if (typ.includes('isolated_danger')) return 'z_' + art + '_rotschwarz';
  return 'z_' + art + '_' + (f || (typ.includes('special') ? 'gelb' : 'rot'));
}
function zusatz(t){
  if (t['seamark:type'] === 'distance_mark'){
    const km = parseFloat((t['seamark:distance_mark:distance'] || t.distance || '').replace(',', '.'));
    return isNaN(km) ? '' : String(km).replace('.', ',');
  }
  return t['seamark:type'] === 'notice' ? (t['seamark:notice:category'] || '').split(';')[0] : '';
}
const wege = await hole('[out:json][timeout:200];(way["waterway"~"^(river|canal|fairway)$"]["name"~"(Mosel|Moselle|Musel)"](' + GEBIET + ');way["waterway"~"^(canal|fairway)$"](' + GEBIET + '););out tags geom;');
await warte(5000);
const knoten = await hole('[out:json][timeout:200][bbox:' + GEBIET + '];(node["seamark:type"];node["waterway"="milestone"];);out;');
await warte(5000);
const bauwerke = await hole('[out:json][timeout:200][bbox:' + GEBIET + '];(nwr["lock"="yes"];nwr["waterway"="lock_gate"];nwr["seamark:type"~"gate|lock|radio|harbour|bridge"];nwr["harbour"];nwr["vhf"];);out tags center;');
const mosel = wege.filter(w => /Mosel|Musel/.test((w.tags || {}).name || ''));
const punkte = mosel.flatMap(w => w.geometry);
const nah = (lat, lon, m) => { const c = Math.cos(lat * Math.PI / 180); return punkte.some(p => Math.hypot((p.lat - lat) * 111195, (p.lon - lon) * 111195 * c) < m); };
// nur die Großschifffahrtsrinne (Klasse Vb) mit den großen Schleusen, keine Wehrarme und Bootsschleusen
const linien = mosel.filter(w => (w.tags || {}).CEMT === 'Vb');
const z = [];
// Mosel-km: volle Kilometer aus den Kilometerpunkten auf dem Fluss (auch die gedachten ohne Tafel)
const km = new Map();
for (const e of knoten){
  const t = e.tags || {}, k = parseFloat(String(t['seamark:distance_mark:distance'] || t.distance || '').replace(',', '.'));
  if (!(t['seamark:type'] === 'distance_mark' || t.waterway === 'milestone') || !(k >= 0 && k <= 243) || k % 1 || !nah(e.lat, e.lon, 150)) continue;
  if (!km.has(k) || t['seamark:distance_mark:category'] === 'not_installed') km.set(k, [k, +e.lat.toFixed(5), +e.lon.toFixed(5)]);
}
for (const e of knoten){
  const t = e.tags || {};
  if (!ARTEN.has(t['seamark:type']) || t['seamark:distance_mark:category'] === 'not_installed' || !nah(e.lat, e.lon, 400)) continue;
  const extra = zusatz(t), eintrag = [+e.lon.toFixed(6), +e.lat.toFixed(6), bild(t)];
  if (extra) eintrag.push(extra);
  z.push(eintrag);
}
console.log('Linien', linien.length, 'Zeichen', z.length, 'Kilometer', km.size);
if (process.env.ZEIGEN){
  console.log('WEGE ' + JSON.stringify(linien.map(w => [w.tags, w.geometry.length, w.geometry[0], w.geometry.at(-1)])));
  for (const b of bauwerke){ const la = b.lat ?? b.center?.lat, lo = b.lon ?? b.center?.lon; if (la && nah(la, lo, 500)) console.log('BAU ' + JSON.stringify([+la.toFixed(5), +lo.toFixed(5), b.tags])); }
  console.log('KM ' + JSON.stringify(knoten.filter(e => e.tags['seamark:type'] === 'distance_mark' || e.tags.waterway === 'milestone').filter(e => nah(e.lat, e.lon, 400)).slice(0, 12)));
  for (const u of ['https://www.pegelonline.wsv.de/webservices/rest-api/v2/stations.json?waters=MOSEL&includeTimeseries=true&includeCurrentMeasurement=true&includeCharacteristicValues=true'])
    console.log('PEGEL ' + await (await fetch(u)).text());
}
if (linien.length < 5 || z.length < 50 || km.size < 150) throw new Error('zu wenig Daten');
z.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
fs.writeFileSync('mosel.json', JSON.stringify({quelle: '© OpenStreetMap-Mitwirkende, ODbL', linien: linien.map(w => w.geometry.flatMap(p => [+p.lat.toFixed(5), +p.lon.toFixed(5)])), km: [...km.values()].sort((a, b) => a[0] - b[0]), z}));
