import fs from 'fs';
const B='https://www.eurisportal.eu/visuris/api/', H={Authorization:'Bearer '+process.env.T,Accept:'application/json'};
const hole=async u=>{for(let n=0;n<4;n++){try{const r=await fetch(B+u,{headers:H,signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error(r.status);return await r.json()}catch(e){console.log('FEHLER',u.slice(0,120),e.message);await new Promise(f=>setTimeout(f,4000*(n+1)))}}return null};
async function alle(p,f){const o=[],s=new Set();for(let k=0;k<600;k++){const r=await hole(p+'?$filter='+encodeURIComponent(f)+'&$top=100&$skip='+k*100+'&$count=true'),l=r&&r.items||[];let neu=0;for(const x of l){const t=JSON.stringify(x);if(!s.has(t)){s.add(t);o.push(x);neu++}}if(!k)console.log('ERSTE',p,r&&r.count,l.length);if(l.length<100||!neu)break}return o}
const kurz=x=>Object.fromEntries(Object.entries(x).filter(([k,v])=>v!==null&&v!==''&&!/Message$|^date|^linkTo|Archived|^category/.test(k)));
const ri=(await alle('RisIndices_v2/GetRISIndexObjectsAllFields',"countryCode eq 'DE'")).map(kurz);
const c={};ri.forEach(x=>c[x.function]=(c[x.function]||0)+1);console.log('RIS',ri.length,JSON.stringify(c));
const sub=(await alle('Sublocks/GetSublocks',"startswith(locode,'DE')")).map(kurz);console.log('KAMMERN',sub.length,JSON.stringify(sub[3]));
const ar=(await alle('BridgeAreas/GetCompactBridgeAreas',"countryCode eq 'DE'")).map(kurz);console.log('BRUECKEN',ar.length,JSON.stringify(ar[3]));
const op=((await hole('BridgeAreas/GetBridgeOpenings'))||[]).filter(x=>/^DE/.test(x.locode||'')).map(kurz);console.log('OEFFNUNGEN',op.length);
fs.writeFileSync('roh/euris.json',JSON.stringify({ri,sub,ar,op}));console.log(fs.statSync('roh/euris.json').size);
