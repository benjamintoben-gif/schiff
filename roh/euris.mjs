import fs from 'fs';
const B='https://www.eurisportal.eu/visuris/api/', H={Authorization:'Bearer '+process.env.T,Accept:'application/json'};
const L=x=>Array.isArray(x)?x:(x&&(x.items||x.value||x.Items))||[];
const hole=async u=>{for(let n=0;n<4;n++){try{const r=await fetch(u.startsWith('http')?u:B+u,{headers:H,signal:AbortSignal.timeout(170000)});if(!r.ok)throw Error(r.status);return await r.json()}catch(e){console.log(u.slice(0,90),e.message);await new Promise(f=>setTimeout(f,5000*(n+1)))}}return null};
async function alle(p){const o=[];let r=await hole(p),n=0;while(r){const l=L(r);o.push(...l);const w=r.nextPageLink||r['@odata.nextLink'];if(!w||!l.length||n++>400)break;r=await hole(w)}return o}
for(const p of ['Sublocks/GetSublocks','Sublocks/GetSublocks?importSetId=','Locks_v2/GetCompactLocks','BridgeAreas/GetCompactBridgeAreas?$top=2','RisIndices_v2/GetRISIndexObjectsAllFields?$top=2','RisIndices_v2/GetRISIndexObjects?$top=2']){const r=await hole(p);console.log('ROH',p,r&&Object.keys(r).slice(0,8),L(r).length,JSON.stringify(L(r)[0]||r||null).slice(0,3500),(r&&(r.nextPageLink||r['@odata.nextLink']))||'')}
const wahl=x=>/"DE[A-Z]{3}[0-9A-Z]{15}"/.test(JSON.stringify(x));
const sub=(await alle('Sublocks/GetSublocks')).filter(wahl);
const lk=(await alle('Locks_v2/GetCompactLocks')).filter(wahl);
const ar=(await alle('BridgeAreas/GetCompactBridgeAreas')).filter(wahl);
const op=(await alle('BridgeAreas/GetBridgeOpenings')).filter(wahl);
const ri=(await alle('RisIndices_v2/GetRISIndexObjectsAllFields')).filter(wahl);
console.log('ZAHL',sub.length,lk.length,ar.length,op.length,ri.length);
fs.writeFileSync('roh/euris.json',JSON.stringify({sub,lk,ar,op,ri}));console.log(fs.statSync('roh/euris.json').size);
