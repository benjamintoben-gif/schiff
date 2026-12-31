import fs from 'fs';
const SERVER = ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
const warte = ms => new Promise(r => setTimeout(r, ms));
async function hole(q){ for (let n = 0; n < 6; n++){ if (n) await warte(n * 25000); for (const u of SERVER){ try { const r = await fetch(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'Rhein-Navigation (GitHub Actions)'},body:'data='+encodeURIComponent(q),signal:AbortSignal.timeout(280000)}); if(!r.ok) throw Error('HTTP '+r.status); const j = await r.json(); if(!j.elements||(!j.elements.length&&j.remark)) throw Error('leer '+j.remark); return j.elements; } catch(e){ console.log(u.slice(8,30), e.message); } } } return null; }
const W = {
const w=await hole(`[out:json][timeout:200];way["waterway"~"^(river|canal|fairway)$"]["name"~"(Stromelbe|Norderelbe|Süderelbe|Unterelbe|Köhlbrand|Zollelbe)"](51.9,8.6,54.0,12.0);out tags geom;`);
fs.writeFileSync('roh/EL2.json',JSON.stringify((w||[]).map(w=>({t:w.tags,g:w.geometry.flatMap(p=>[+p.lat.toFixed(5),+p.lon.toFixed(5)])}))));console.log('F',(w||[]).length,[...new Set((w||[]).map(x=>x.tags.name+'/'+x.tags.CEMT))].join(', '));
