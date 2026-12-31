import fs from 'fs';
const B='https://www.eurisportal.eu/visuris/api/', H={Authorization:'Bearer '+process.env.T,Accept:'application/json'};
const L=x=>Array.isArray(x)?x:(x&&(x.items||x.value||x.Items))||[];
const hole=async u=>{for(let n=0;n<4;n++){try{const r=await fetch(u.startsWith('http')?u:B+u,{headers:H,signal:AbortSignal.timeout(170000)});if(!r.ok)throw Error(r.status);return await r.json()}catch(e){console.log(u.slice(0,90),e.message);await new Promise(f=>setTimeout(f,5000*(n+1)))}}return null};
async function alle(p){const o=[];let r=await hole(p),n=0;while(r){const l=L(r);o.push(...l);const w=r.nextPageLink||r['@odata.nextLink'];if(!w||!l.length||n++>400)break;r=await hole(w)}return o}
const DE=x=>/^DE/i.test(x||'');
const sub=(await alle('Sublocks/GetSublocks')).filter(s=>DE(s.locode)||DE(s.slslocode));console.log('Kammern',sub.length,JSON.stringify(sub[0]));
const op=(await alle('BridgeAreas/GetBridgeOpenings')).filter(s=>DE(s.locode)||DE(s.brgalocode));console.log('Öffnungen',op.length,JSON.stringify(op[0]));
const ar=(await alle('BridgeAreas/GetCompactBridgeAreas')).filter(s=>DE(s.isrs)||DE(s.locode));console.log('Brücken',ar.length,JSON.stringify(ar[0]));
let ri=await alle('RisIndices_v2/GetRISIndexObjectsAllFields?$top=500');ri=ri.filter(s=>DE(s.isrs)||DE(s.locode)||DE(s.ISRS)||DE(s.isrsLocationCode));console.log('RIS',ri.length,JSON.stringify(ri[0]));
ri=ri.filter(s=>/bridge|bri|lk|loc|ber|hrb|term|bunk|refuel/i.test(JSON.stringify([s.function,s.functionCode,s.fnction,s.function_code])));console.log('RIS gefiltert',ri.length,JSON.stringify(ri.slice(0,3)));
fs.writeFileSync('roh/euris.json',JSON.stringify({sub,op,ar,ri}));console.log(fs.statSync('roh/euris.json').size);
