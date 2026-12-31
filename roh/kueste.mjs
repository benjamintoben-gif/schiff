import fs from 'fs';
import zlib from 'zlib';
const SERVER = ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
const warte = ms => new Promise(r => setTimeout(r, ms));
async function hole(q){ for (let n = 0; n < 6; n++){ if (n) await warte(n * 20000); for (const u of SERVER){ try { const r = await fetch(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'Rhein-Navigation (GitHub Actions)'},body:'data='+encodeURIComponent(q),signal:AbortSignal.timeout(280000)}); if(!r.ok) throw Error('HTTP '+r.status); const j = await r.json(); if(!j.elements||(!j.elements.length&&j.remark)) throw Error('leer '+j.remark); return j.elements; } catch(e){ console.log(u.slice(8,30), e.message); } } } return null; }
const K = '[out:json][timeout:260]', KUESTE = '52.98,6.35,54.15,10.35';
const HAFEN = ['53.44,9.70,53.58,10.15','53.03,8.45,53.22,8.92','53.50,8.48,53.62,8.62','53.10,8.10,53.26,8.52','53.48,8.05,53.62,8.22','53.31,7.10,53.38,7.27','53.83,8.66,53.89,8.78','53.05,7.30,53.12,7.42'];
const ABFRAGEN = {
  wege: `${K};(way["waterway"~"^(river|canal|fairway)$"]["name"](${KUESTE});way["waterway"="fairway"](${KUESTE});way["seamark:type"~"^(recommended_track|navigation_line|fairway|separation_lane)$"](${KUESTE}););out tags geom;`,
  hafen: `${K};(${HAFEN.map(b=>`way["waterway"~"^(river|canal|fairway|dock)$"](${b});`).join('')});out tags geom;`,
  becken: `${K};(${HAFEN.map(b=>`nwr["water"~"^(harbour|basin|dock|canal|river)$"](${b});nwr["harbour"](${b});nwr["seamark:type"~"harbour|harbour_basin|dock"](${b});way["waterway"="dock"](${b});`).join('')});out tags center;`,
  zeichen: `${K};(node["seamark:type"~"^(beacon|buoy|notice|distance_mark|light)"](${KUESTE});node["waterway"~"^(milestone|kilometer_marker)$"](${KUESTE}););out;`,
  bau: `${K};(nwr["lock"="yes"](${KUESTE});nwr["seamark:type"~"^(gate|lock_basin|radio|bridge)"](${KUESTE}););out tags center;`
};
let fehler = 0;
for (const [n,q] of Object.entries(ABFRAGEN)){
  const l = await hole(q); if (!l){ console.log(n,'FEHLT'); fehler++; continue; }
  const o = l.map(e=>({i:e.id,t:e.tags||{},...(e.geometry?{g:e.geometry.filter(Boolean).flatMap(p=>[+p.lat.toFixed(5),+p.lon.toFixed(5)])}:{a:+(e.lat??e.center?.lat??0).toFixed(6),o:+(e.lon??e.center?.lon??0).toFixed(6)})}));
  fs.writeFileSync('roh/KU-'+n+'.json.gz', zlib.gzipSync(JSON.stringify(o))); console.log(n,o.length); await warte(5000);
}
if (fehler) process.exitCode = 1;
