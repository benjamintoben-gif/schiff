import fs from 'fs';
const B='https://www.eurisportal.eu/visuris/api/RisIndices_v2/GetRISIndexObjectsAllFields', H={Authorization:'Bearer '+process.env.T,Accept:'application/json'}, w=ms=>new Promise(r=>setTimeout(r,ms));
const o=[];
for(const f of ['hrbbsn','bun','refuel','fuel','rfsta','trm','termnl','wtrdis','dck']){let k=0;for(;k<30;k++){let r=null;for(let n=0;n<5&&!r;n++){await w(2500+n*20000);const a=await fetch(B+'?$filter='+encodeURIComponent("countryCode eq 'DE' and startswith(function,'"+f+"')")+'&$top=100&$skip='+k*100,{headers:H});if(a.ok)r=await a.json();else console.log(f,k,a.status)}
 const l=r&&r.items||[];l.forEach(x=>o.push(Object.fromEntries(Object.entries(x).filter(([k,v])=>v!==null&&v!==''&&['isrs','objectName','function','fairwayName','fairwayCode','hectom','locationName','lat','lon','functionMessage','communicationInformation'].includes(k)))));if(l.length<100)break}console.log('F',f,o.length)}
fs.writeFileSync('roh/orte.json',JSON.stringify(o));
