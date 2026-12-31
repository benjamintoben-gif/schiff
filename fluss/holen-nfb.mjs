// NfB von EuRIS holen -> nfb.json (läuft per GitHub-Workflow)
import fs from 'fs';
const A='https://www.eurisportal.eu/visuris/api/NtSV2/',T=process.env.EURIS_TOKEN;
const S=/\bRhein\b|\bRhine\b|\bRhin\b|Grand Canal d.Alsace|Noord\b|Nieuwe Maas|Oude Maas|Nieuwe Waterweg|Amsterdam-Rijnkanaal|\bLek\b|Boven-?Rijn|Pannerdensch|Bijlands|\bWaal\b|Merwede|Dordtsche Kil|Hollandsch Diep|Volkerak|Schelde-Rijn|Kreekrak|Antwerp|Kanaaldok|Zandvliet|Berendrecht|Boudewijn|Lillo|Mosel|\bMain\b|Neckar|\bWeser\b|\bElbe\b|Rhein-Herne|Wesel-Datteln|Datteln-Hamm|Dortmund-Ems|K(ü|ue)stenkanal|Mittelland|Elbe-Seiten|Rothensee|S(ü|ue)derelbe|K(ö|oe)hlbrand|\bUnterweser\b|\bHunte\b|\bUnterems\b|\bEms\b|\bJade\b/i;
// Mosel, Main, Neckar, Weser, Elbe und Kanäle: Gewässer-Nummer im ISRS-Code -> Kürzel der App. Weser-Schleusenkanäle zählen für sich, darum der Weser-km der Schleuse.
const W={'03201':'MO','02901':'MA','03301':'NE','04001':'RHK','05101':'WDK','00301':'DHK','00501':'DEK','02301':'KUK','03101':'MLK','03119':'RVK','03104':'VKN','05201':'WE','00701':'EL','00901':'ESK','00792':'EL','00794':'SE','05298':'UW','01901':'HU','01191':'UE'},WS={'05291':213.1,'05292':231,'05293':250.2,'05294':275.4,'05295':308.3,'05296':327.1};
const warte=ms=>new Promise(r=>setTimeout(r,ms));let holt=0;const JE_LAUF=90;   // EuRIS bremst bei zu vielen Anfragen, der Rest kommt beim nächsten Lauf
const h=async p=>{const r=await fetch(p.startsWith('http')?p:A+p,{headers:{Authorization:'Bearer '+T,Accept:'application/json'}});if(!r.ok){const e=Error('EuRIS '+r.status+' '+p.split('?')[0]);e.s=r.status;throw e}return r.json()};
const L=x=>Array.isArray(x)?x:(x&&(x.items||x.value))||[];
async function alle(){const o=[];try{let r=await h('GetNtSes?$top=500'),n=0;o.push(...L(r));while(r&&r.nextPageLink&&n++<40){r=await h(r.nextPageLink);o.push(...L(r))}if(o.length)return o}catch(e){console.log(e.message)}return L(await h('GetMostRecentNtSMessages?amount=2000'))}
async function det(m){const w=[];if(m.number&&m.organisation)w.push('GetNtSMessageByNumber?number='+encodeURIComponent(m.number)+'&organisation='+encodeURIComponent(m.organisation));if(m.headerID&&m.sectionId)w.push('GetMessageGridView?headerId='+m.headerID+'&sectionId='+m.sectionId);for(const i of[m.internalId,m.headerID].filter(Boolean))w.push('GetNtSMessage?identifier='+encodeURIComponent(i));for(const q of w){try{return{i:q.split('?')[0],d:await h(q)}}catch(e){if(e.s!==404&&e.s!==400)throw e}}return null}
function deu(m){try{const j=typeof m.multilanguageTitles==='string'?JSON.parse(m.multilanguageTitles):m.multilanguageTitles;if(!j)return'';if(!Array.isArray(j))return j.de||j.DE||'';for(const x of j){const v=Object.values(x);if(v.some(y=>String(y).toLowerCase()==='de'))return v.find(y=>String(y).toLowerCase()!=='de'&&String(y).length>3)||''}}catch(e){}return''}
const kt=s=>[...String(s||'').matchAll(/\b(?:Rhein-?km|km|kmp)\s*(\d{1,4}(?:[.,]\d+)?)/gi)].map(t=>+t[1].replace(',','.'));
let alt={};try{for(const e of JSON.parse(fs.readFileSync('nfb.json','utf8')).meldungen||[])alt[e.id]=e}catch(e){}
const jetzt=Date.now(),all=await alle();
const P=all.filter(m=>{const t=[m.title||'',...(m.relatedFairways||[])].join(' '),z=m.dateEnd?Date.parse(m.dateEnd):1/0,l=m.limitations||[];return/^(DE|NL|BE|FR|CH|LU)$/i.test(m.countryCode||'')&&S.test(t)&&!(z<jetzt)&&!(l.length&&l.every(x=>/NOLIM/i.test(x)))});
console.log('alle',all.length,'Strecke',P.length);
const M=[];
for(const m of P){const e={id:m.internalId||m.headerID,nr:m.number||'',titel:deu(m)||m.title||'',titelOrig:m.title||'',wasser:(m.relatedFairways||[]).join(', '),land:m.countryCode,start:m.dateStart,ende:m.dateEnd,einschr:m.limitations||[],version:m.versionId||m.modificationTimeInVisuRIS||'',km:[],gw:[],text:''};
const a=alt[e.id];if(a&&a.version===e.version&&(a.v5||holt>=JE_LAUF)){e.km=a.km;e.gw=a.gw||[];e.text=a.text;e.v5=!!a.v5}else if(holt>=JE_LAUF){e.v5=false}else{holt++;e.v5=true;try{if(holt>1)await warte(1500);const r=await det(m),x=r?(typeof r.d==='string'?r.d:JSON.stringify(r.d)):'';
const s=new Set(),add=k=>{if(k>0&&!s.has(k)){s.add(k);e.km.push(k)}};
for(const t of x.matchAll(/\b([A-Z]{2})[A-Z0-9]{3}(\d{5})[A-Z0-9]{5}(\d{5})\b/g)){const k=+t[3]/10,w=/^(DE|LU)$/.test(t[1])&&(W[t[2]]?W[t[2]]+k:WS[t[2]]?'WE'+WS[t[2]]:'');if(w){if(!e.gw.includes(w)&&e.gw.length<40)e.gw.push(w)}else add(k)}
for(const t of x.matchAll(/<(?:hectometre|hectometer|km)[^>]*>\s*([\d.,]+)\s*</gi))add(+t[1].replace(',','.'));
const c=x.replace(/\\u003c/gi,'<').replace(/\\u003e/gi,'>').replace(/\\"/g,'"').match(/<contents>([\s\S]*?)<\/contents>/);if(c)e.text=c[1].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,500)}catch(er){e.v5=false;console.log('Detail',e.id,er.message)}}
if(!e.km.length)e.km=kt(e.titelOrig);M.push(e)}
const so=v=>v.sort((x,y)=>String(x.id).localeCompare(String(y.id)));so(M);
if(JSON.stringify(M)===JSON.stringify(so(Object.values(alt)))){console.log('keine Änderung');process.exit(0)}
fs.writeFileSync('nfb.json',JSON.stringify({stand:new Date().toISOString(),anzahl:M.length,meldungen:M}));
console.log(M.length,'gespeichert');
