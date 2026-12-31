import fs from 'fs';
const SERVER = ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
const warte = ms => new Promise(r => setTimeout(r, ms));
async function hole(q){ for (let n = 0; n < 6; n++){ if (n) await warte(n * 25000); for (const u of SERVER){ try { const r = await fetch(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'Rhein-Navigation (GitHub Actions)'},body:'data='+encodeURIComponent(q),signal:AbortSignal.timeout(280000)}); if(!r.ok) throw Error('HTTP '+r.status); const j = await r.json(); if(!j.elements||(!j.elements.length&&j.remark)) throw Error('leer '+j.remark); return j.elements; } catch(e){ console.log(u.slice(8,30), e.message); } } } return null; }
const W = {
  MO:['Mosel|Moselle','49.44,6.33,50.38,7.62'], MA:['Main|Regnitz','49.60,8.20,50.20,10.95'], NE:['Neckar','48.65,8.40,49.55,9.45'],
  RHK:['Rhein-Herne|Ruhr$|Ruhrschiff|Verbindungskanal|Hafenkanal','51.40,6.68,51.68,7.40'], WDK:['Wesel-Datteln','51.60,6.58,51.72,7.38'], DHK:['Datteln-Hamm','51.58,7.30,51.72,7.95'],
  DEK:['Dortmund-Ems|^Ems$|Verbindungskanal','51.50,7.20,53.40,7.80'], KUK:['Küstenkanal|^Hunte$','52.95,7.20,53.30,8.55'], MLK:['Mittellandkanal|Verbindungskanal|Trogbrücke|Rothensee','52.10,7.55,52.50,11.85'],
  WE:['Weser|Schleusenkanal|^Fulda$','51.38,8.30,53.65,9.75'], EL:['Elbe|Köhlbrand','50.88,8.65,54.00,14.45'], ESK:['Elbe-Seiten|Elbeseiten','52.35,10.35,53.45,10.75']
};
const ARTEN = /^(beacon|buoy|notice|distance_mark)/;
for (const [id,[n,bb]] of Object.entries(W)){
  const wege = await hole(`[out:json][timeout:250];way["waterway"~"^(river|canal|fairway)$"]["name"~"${n}"](${bb});out tags geom;`);
  if (!wege) { console.log(id,'WEGE FEHLEN'); continue; }
  const gross = wege.filter(w => w.tags.CEMT || w.tags.motorboat || w.tags.ship || w.tags.waterway!=='river' || /Weser|Elbe|Ems|Main|Neckar|Hunte|Mosel/.test(w.tags.name));
  const z = new Map(); for (const w of gross) for (let i=0;i<w.geometry.length;i++){ const a=w.geometry[i], b=w.geometry[i+1]||a, m=Math.max(1,Math.ceil(Math.hypot(a.lat-b.lat,(a.lon-b.lon)*.62)*111195/250)); for(let k=0;k<m;k++){ const la=a.lat+(b.lat-a.lat)*k/m, lo=a.lon+(b.lon-a.lon)*k/m, s=Math.floor(la*100)+':'+Math.floor(lo*100); if(!z.has(s)) z.set(s,[]); z.get(s).push([la,lo]); } }
  const nah=(la,lo,g)=>{ const y=Math.floor(la*100),x=Math.floor(lo*100),c=Math.cos(la*Math.PI/180); for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of z.get((y+i)+':'+(x+j))||[]) if(Math.hypot(p[0]-la,(p[1]-lo)*c)*111195<g) return true; return false; };
  await warte(4000);
  const kn = await hole(`[out:json][timeout:250][bbox:${bb}];(node["seamark:type"~"^(beacon|buoy|notice|distance_mark)"];node["waterway"="milestone"];node["waterway"="kilometer_marker"];);out;`);
  await warte(4000);
  const bau = await hole(`[out:json][timeout:250][bbox:${bb}];(nwr["lock"="yes"];nwr["seamark:type"~"gate|lock|radio|harbour"];nwr["harbour"];nwr["vhf"];);out tags center;`);
  const o = {id, wege:gross.map(w=>({t:w.tags,g:w.geometry.flatMap(p=>[+p.lat.toFixed(5),+p.lon.toFixed(5)])})),
    knoten:(kn||[]).filter(e=>nah(e.lat,e.lon,450)).map(e=>({a:+e.lat.toFixed(6),o:+e.lon.toFixed(6),t:e.tags})),
    bau:(bau||[]).map(e=>({a:e.lat??e.center?.lat,o:e.lon??e.center?.lon,t:e.tags})).filter(e=>e.a&&nah(e.a,e.o,700))};
  fs.writeFileSync('roh/'+id+'.json', JSON.stringify(o)); console.log(id,o.wege.length,o.knoten.length,o.bau.length, kn?'':'KNOTEN FEHLEN', bau?'':'BAU FEHLT');
  await warte(6000);
}
try { const a = await (await fetch('https://www.pegelonline.wsv.de/webservices/rest-api/v2/stations.json?includeTimeseries=true&includeCurrentMeasurement=true&includeCharacteristicValues=true')).json();
  fs.writeFileSync('roh/pegel.json', JSON.stringify(a.map(p=>{ const t=p.timeseries.find(t=>t.shortname==='W')||{}; return {n:p.shortname,w:p.water.shortname,km:p.km,a:p.latitude,o:p.longitude,agentur:p.agency,v:t.currentMeasurement?.value,e:t.unit,null0:t.gaugeZero?.value,k:Object.fromEntries((t.characteristicValues||[]).map(c=>[c.shortname,c.value])),wv:p.timeseries.some(t=>t.shortname==='WV')}; }))); console.log('Pegel',a.length); } catch(e){ console.log('Pegel',e.message); }
