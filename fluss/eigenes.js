// ===== NUR AUF DIESEM GERÄT: Eichschein des Schiffs und eigene Zeichen auf der Karte =====
// Alles hier liegt im Speicher des Handys und wird nirgendwohin geschickt.

// ----- Eichschein -----
// gespeichert unter „eichschein“: {schiff, art: 'last' | 'verd', leer, abzug, max, zeilen: [[Tiefgang m, Wert], …]}
let eichSpeicher = null, eichText = null;
function eichEigen(){
  let t = null; try { t = localStorage.getItem('eichschein'); } catch(e) {}
  const name = (typeof schiff !== 'undefined' && schiff && schiff.name || '').trim().toLowerCase();
  if (t + name !== eichText){ eichText = t + name; let e = null; try { e = JSON.parse(t); } catch(x) {} eichSpeicher = e && (e.schiff || '') === name ? eichRechnen(e) : null; }
  return eichSpeicher;
}
// Aus der Tabelle werden Paare Tiefgang → Ladung. Bei Verdrängung zählt der Unterschied zum leeren Schiff (Süßwasser: 1 m³ = 1 t).
function eichRechnen(e){
  const z = (e.zeilen || []).filter(x => x[0] > 0 && x[1] >= 0).sort((a, b) => a[0] - b[0]); if (z.length < 2) return null;
  let paare = z;
  if (e.art === 'verd'){
    if (!(e.leer > 0)) return null;
    let i = 0; while (i < z.length - 2 && e.leer > z[i + 1][0]) i++;
    const [t1, v1] = z[i], [t2, v2] = z[i + 1], leer = v1 + (e.leer - t1) / (t2 - t1) * (v2 - v1);
    paare = z.map(([t, v]) => [t, v - leer - (e.abzug || 0)]);
  } else paare = z.map(([t, v]) => [t, v - (e.abzug || 0)]);
  const letzte = paare[paare.length - 1][1];
  return {paare, max: Math.max(0, e.max > 0 ? Math.min(e.max, letzte) : letzte)};
}
function eichLadung(p, max, tg){
  let i = 0; while (i < p.length - 2 && tg > p[i + 1][0]) i++;
  const [a, b] = [p[i], p[i + 1]]; return Math.max(0, Math.min(max, b[0] === a[0] ? a[1] : a[1] + (tg - a[0]) / (b[0] - a[0]) * (b[1] - a[1])));
}
// Zahlen aus dem gelesenen Text zu Paaren ordnen. Tiefe in cm (40–600) oder m (0,40–6,00), dahinter der Wert.
function eichLesen(text){
  const roh = [], zahlen = l => (l.match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?/g) || []).map(t => ({t, v: /^\d{1,3}(\.\d{3})+/.test(t) ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : parseFloat(t.replace(',', '.'))}));
  for (const l of text.split('\n')){
    const z = zahlen(l);
    if (z.length >= 10 && z[0].v < 70 && Number.isInteger(z[0].v) && z.slice(1).every((x, i, a) => !i || x.v >= a[i - 1].v)){   // Zeile = Dezimeter, Spalten = 0 bis 9 cm
      z.slice(1, 11).forEach((x, i) => roh.push([(z[0].v * 10 + i) / 100, x.v])); continue;
    }
    for (let i = 0; i + 1 < z.length;){
      const a = z[i], b = z[i + 1], m = /[.,]\d{1,2}$/.test(a.t) && a.v >= 0.4 && a.v <= 6 ? a.v : Number.isInteger(a.v) && a.v >= 40 && a.v <= 600 ? a.v / 100 : null;
      if (m != null && b.v > a.v){ roh.push([m, b.v]); i += 2; } else i++;
    }
  }
  // Der Wert muss mit der Tiefe wachsen: die längste passende Reihe behalten, Lesefehler fallen raus
  const p = [...new Map(roh.map(x => [x[0], x])).values()].sort((a, b) => a[0] - b[0]), len = p.map(() => 1), vor = p.map(() => -1);
  p.forEach((x, i) => { for (let j = 0; j < i; j++) if (p[j][1] < x[1] && len[j] + 1 > len[i]){ len[i] = len[j] + 1; vor[i] = j; } });
  let k = len.indexOf(Math.max(0, ...len)); const gut = []; while (k >= 0 && p.length){ gut.unshift(p[k]); k = vor[k]; }
  const zehner = gut.filter((x, i) => !i || i === gut.length - 1 || Math.round(x[0] * 100) % 10 === 0);   // volle Zentimeter-Tabellen: alle 10 cm reicht, dazwischen wird gerechnet
  return {zeilen: gut.length > 60 && zehner.length > 5 ? zehner : gut, weg: p.length - gut.length};
}
// Foto fürs Lesen vorbereiten: groß genug, grau, mehr Kontrast
async function eichBild(datei){
  const b = await createImageBitmap(datei), f = Math.min(2.5, 2200 / b.width), c = document.createElement('canvas'); c.width = Math.round(b.width * f); c.height = Math.round(b.height * f);
  const g = c.getContext('2d', {willReadFrequently: true}); g.filter = 'grayscale(1) contrast(1.35)'; g.drawImage(b, 0, 0, c.width, c.height); return c;
}
function eichLeserLaden(){
  return new Promise((ok, nein) => { if (window.Tesseract) return ok(); const j = document.createElement('script'); j.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'; j.onload = () => ok(); j.onerror = () => nein(new Error('laden')); document.head.appendChild(j); });
}
const eichZahl = t => parseFloat(String(t).trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')), eichZeig = (v, n) => v == null || isNaN(v) ? '' : (n != null ? (+v).toFixed(n) : String(Math.round(v * 1000) / 1000)).replace('.', ',');
function eichOeffnen(){
  let e = null; try { e = JSON.parse(localStorage.getItem('eichschein')); } catch(x) {}
  const s = (typeof schiff !== 'undefined' && schiff) || {}, feld = f => { const el = document.getElementById('f_' + f); return el && document.getElementById('setup').style.display !== 'none' ? el.value.trim() : s[f] ?? ''; };
  const name = String(feld('name') || '').trim().toLowerCase();
  if (e && (e.schiff || '') !== name && !confirm('Der gespeicherte Eichschein gehört zu einem anderen Schiffsnamen (' + (e.schiff || 'ohne Namen') + '). Trotzdem als Vorlage öffnen?')) e = null;
  e = e || {art: 'verd', leer: eichZahl(feld('tiefgang')) || null, abzug: 0, max: eichZahl(feld('tragf')) || null, zeilen: [[null, null], [null, null], [null, null]]};
  const w = document.createElement('div'); w.id = 'eichfenster'; w.className = 'blattfenster';
  w.innerHTML = '<div class="rh"><h2>Eichschein</h2><div class="klein" style="margin:0 0 8px">Gilt nur auf diesem Gerät und nur für dieses Schiff. Fotos werden hier auf dem Gerät gelesen und nicht verschickt.</div>' +
    '<button id="ei_foto" class="haupt-knopf">📷 Eichtabelle fotografieren</button><input id="ei_datei" type="file" accept="image/*" multiple hidden><div id="ei_lage" class="klein"></div>' +
    '<label>Die Tabelle nennt<select id="ei_art"><option value="verd">die Verdrängung (m³ oder t)</option><option value="last">direkt die Ladung (t)</option></select></label>' +
    '<label id="ei_leerz">Tiefgang leer (m)<input id="ei_leer" inputmode="decimal"></label>' +
    '<label>Abzug für Vorräte, Ballast, Besatzung (t), kann leer bleiben<input id="ei_abzug" inputmode="decimal"></label>' +
    '<label>Höchste Ladung laut Papieren (t), kann leer bleiben<input id="ei_max" inputmode="decimal"></label>' +
    '<div class="ei_kopf"><span>Tiefgang (m)</span><span id="ei_wert">Wert</span><span></span></div><div id="ei_zeilen"></div><button id="ei_neu">＋ Zeile</button>' +
    '<div class="klein">Zwei Zeilen reichen, mehr werden genauer. Zwischen den Zeilen rechnet die App geradlinig.</div><div id="ei_probe" class="gruen" style="margin:8px 0"></div>' +
    '<button id="ei_ok" class="haupt-knopf">Speichern</button><button id="ei_weg">Eichschein löschen</button><button id="ei_zu">Schließen</button></div>';
  document.body.appendChild(w);
  const q = i => document.getElementById(i), Z = q('ei_zeilen');
  const zeile = ([t, v]) => { const d = document.createElement('div'); d.className = 'ei_zeile'; d.innerHTML = '<input class="ei_t" inputmode="decimal"><input class="ei_v" inputmode="decimal"><button aria-label="Zeile löschen">🗑</button>'; d.children[0].value = eichZeig(t, t == null ? null : 2); d.children[1].value = eichZeig(v); d.children[2].onclick = () => { d.remove(); probe(); }; Z.appendChild(d); };
  const fuelle = l => { Z.innerHTML = ''; l.forEach(zeile); };
  const lies = () => {
    const zeilen = [...Z.children].map(d => { let t = eichZahl(d.children[0].value); if (t >= 30 && t <= 600) t /= 100; return [t, eichZahl(d.children[1].value)]; }).filter(x => !isNaN(x[0]) && !isNaN(x[1])).sort((a, b) => a[0] - b[0]);
    const n = i => { const v = eichZahl(q(i).value); return isNaN(v) ? null : v; }; let leer = n('ei_leer'); if (leer >= 30 && leer <= 600) leer /= 100;
    return {schiff: name, art: q('ei_art').value, leer, abzug: n('ei_abzug') || 0, max: n('ei_max'), zeilen};
  };
  const fehler = x => x.zeilen.length < 2 ? 'Bitte mindestens zwei Zeilen ausfüllen.' : x.zeilen.some((z, i) => i && (z[1] <= x.zeilen[i - 1][1] || z[0] === x.zeilen[i - 1][0])) ? 'Die Werte müssen mit dem Tiefgang größer werden. Bitte die markierte Zeile prüfen.' : x.art === 'verd' && !(x.leer > 0) ? 'Bitte den Tiefgang leer eintragen.' : '';
  function probe(){
    const x = lies(), f = fehler(x), r = f ? null : eichRechnen(x); let vor = -1;
    [...Z.children].forEach(d => { const v = eichZahl(d.children[1].value), falsch = !isNaN(v) && v <= vor; d.classList.toggle('falsch', falsch); if (!isNaN(v)) vor = v; });
    q('ei_leerz').hidden = x.art !== 'verd'; q('ei_wert').textContent = x.art === 'verd' ? 'Verdrängung (m³)' : 'Ladung (t)';
    const p = q('ei_probe'); p.className = r ? 'gruen' : 'orange';
    p.textContent = r ? 'Probe: ' + [0.6, 1].map(a => { const t0 = x.leer && x.art === 'verd' ? x.leer : x.zeilen[0][0], t1 = x.zeilen[x.zeilen.length - 1][0], t = t0 + (t1 - t0) * a; return 'bei ' + eichZeig(t, 2) + ' m etwa ' + Math.round(eichLadung(r.paare, r.max, t)) + ' t'; }).join(', ') + '.' : x.zeilen.length ? f : '';
  }
  q('ei_art').value = e.art; q('ei_leer').value = eichZeig(e.leer, e.leer == null ? null : 2); q('ei_abzug').value = e.abzug ? eichZeig(e.abzug) : ''; q('ei_max').value = eichZeig(e.max); fuelle(e.zeilen); probe();
  w.addEventListener('input', probe); q('ei_art').onchange = probe;
  q('ei_neu').onclick = () => { zeile([null, null]); Z.lastChild.children[0].focus(); };
  q('ei_zu').onclick = () => w.remove();
  q('ei_weg').onclick = () => { if (!confirm('Eichschein von diesem Gerät löschen?')) return; try { localStorage.removeItem('eichschein'); } catch(x) {} w.remove(); eichKnopf(); meldung('Eichschein gelöscht.'); };
  q('ei_ok').onclick = () => { const x = lies(), f = fehler(x); if (f){ meldung(f); return; } try { localStorage.setItem('eichschein', JSON.stringify(x)); } catch(y) { meldung('Speichern auf dem Handy hat nicht geklappt.'); return; } w.remove(); eichKnopf(); if (typeof ladungUebernehmen === 'function' && $('r_ladung').value) ladungUebernehmen(); meldung('Eichschein gespeichert. Die Ladung wird ab jetzt damit berechnet.'); };
  q('ei_foto').onclick = () => q('ei_datei').click();
  q('ei_datei').onchange = async ev => {
    const dateien = [...ev.target.files], lage = q('ei_lage'); ev.target.value = ''; if (!dateien.length) return;
    q('ei_foto').disabled = true; let leser = null;
    try {
      lage.textContent = 'Texterkennung wird geladen (beim ersten Mal etwa 10 MB, Internet nötig)…'; await eichLeserLaden();
      leser = await Tesseract.createWorker('eng', 1, {logger: m => { if (m.status === 'recognizing text') lage.textContent = 'Foto wird gelesen… ' + Math.round(m.progress * 100) + ' %'; }});
      await leser.setParameters({tessedit_char_whitelist: '0123456789., ', tessedit_pageseg_mode: '6', preserve_interword_spaces: '1'});
      let text = ''; for (const d of dateien) text += (await leser.recognize(await eichBild(d))).data.text + '\n';
      const r = eichLesen(text);
      if (r.zeilen.length < 2) lage.innerHTML = '<span class="orange">Auf dem Foto habe ich keine Tabelle erkannt. Bitte gerade von oben und bei gutem Licht nur die Tabelle fotografieren, oder die Werte unten eintippen.</span>';
      else { fuelle(r.zeilen); probe(); lage.innerHTML = '<span class="orange">' + r.zeilen.length + ' Zeilen gelesen' + (r.weg ? ', ' + r.weg + ' unklare weggelassen' : '') + '. Bitte jede Zeile mit dem Eichschein vergleichen, bevor du speicherst.</span>'; }
    } catch(x) { lage.innerHTML = '<span class="orange">Das Lesen hat nicht geklappt (kein Internet?). Du kannst die Werte unten eintippen.</span>'; }
    finally { if (leser) leser.terminate(); q('ei_foto').disabled = false; }
  };
}
function eichKnopf(){ document.querySelectorAll('.eichknopf').forEach(b => { b.textContent = eichEigen() ? '📄 Eichschein ✓' : '📄 Eichschein eintragen'; }); }

// ----- Eigene Zeichen -----
// gespeichert unter „zeichen_eigen“: {weg: {Schlüssel: 1}, neu: [[Länge, Breite, Bild, Text], …]}
let zeSchicht = null, zeAn = false;
const ZE_ARTEN = [['z_tonne_rot', 'Tonne rot'], ['z_tonne_gruen', 'Tonne grün'], ['z_tonne_gelb', 'Tonne gelb'], ['z_bake_rot', 'Bake rot'], ['z_bake_gruen', 'Bake grün'], ['z_bake_gelb', 'Bake gelb'], ['z_km', 'Kilometertafel'],
  ['z_tafel_rot', 'Verbot oder Gebot'], ['z_tafel_blau', 'Hinweis']];
const ZE_TEXTE = [['', '–'], ['no_anchoring', 'Ankern verboten'], ['no_berthing', 'Stillliegen verboten'], ['no_turning', 'Wenden verboten'], ['no_wash', 'Wellenschlag vermeiden'], ['no_overtaking', 'Überholen verboten'], ['no_passing', 'Begegnen verboten'], ['no_entry', 'Durchfahrt verboten'],
  ['speed_limit', 'Geschwindigkeit begrenzt'], ['make_radio_contact', 'Sprechfunk benutzen'], ['sound_horn', 'Schallsignal geben'], ['limited_depth', 'Tiefe begrenzt'], ['limited_headroom', 'Höhe begrenzt'], ['limited_width', 'Breite begrenzt'],
  ['berthing_permitted', 'Liegeplatz'], ['anchoring_permitted', 'Ankern erlaubt'], ['turning_area', 'Wendestelle'], ['overhead_cable', 'Freileitung'], ['weir', 'Wehr'], ['ferry_non_independent', 'Fähre'], ['radio_information', 'Funkkanal'], ['drinking_water', 'Trinkwasser'], ['refuelling_station', 'Bunkerstation'], ['end_of_restriction', 'Ende']];
function zeLesen(){ let g = null; try { g = JSON.parse(localStorage.getItem('zeichen_eigen')); } catch(e) {} return g && g.neu ? g : {weg: {}, neu: []}; }
const zeName = z => z[0].toFixed(5) + ',' + z[1].toFixed(5) + ',' + z[2];
function zeichenMitEigenen(liste){ const g = zeLesen(); return (Object.keys(g.weg).length ? liste.filter(z => !g.weg[zeName(z)]) : liste).concat(g.neu); }
let zeAlle = null;
async function zeHolen(){
  if (zeAlle) return zeAlle;
  const l = async f => { try { const r = await fetch(f); return r.ok ? (await r.json()).z || [] : []; } catch(e) { return []; } };
  const [a, b] = await Promise.all([l('../zeichen.json'), l('gw-zeichen.json')]); return a.length ? zeAlle = a.concat(b) : [];
}
function zeSpeichern(g){
  try { localStorage.setItem('zeichen_eigen', JSON.stringify(g)); } catch(e) { meldung('Speichern auf dem Handy hat nicht geklappt.'); }
  dreiZeichenListe = []; if (drei) dreiZeichenHolen(); zeZeichnen();
}
function zeBild(z){ const f = {rot: '#d32f2f', gruen: '#2e7d32', gelb: '#f9c80e', blau: '#1565c0', gelbschwarz: '#f9c80e', rotschwarz: '#d32f2f'}[z[2].split('_')[2]] || '#fff', eckig = /tafel|km/.test(z[2]), zu = z[3] === 'no_entry' || z[3] === 'closed_area';
  const t = z[2] === 'z_km' ? z[3] || 'km' : zu ? '━' : z[3] ? (DREI_SCHILDER[z[3]] || '') : '', weiss = /tafel_rot|km/.test(z[2]) && !zu;
  return '<div style="width:26px;height:26px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font:bold ' + (t.length > 2 ? 10 : 14) + 'px sans-serif;border-radius:' + (eckig ? 3 : 13) + 'px;background:' + (weiss ? '#fff' : f) + ';color:' + (weiss ? '#111' : '#fff') + ';border:3px solid ' + (z[2] === 'z_km' ? '#111' : weiss ? f : '#fff') + ';box-shadow:0 0 3px #000">' + t + '</div>'; }
async function zeZeichnen(){
  if (!karte) return;
  if (!zeSchicht) zeSchicht = L.layerGroup().addTo(karte);
  const g = zeLesen(), alle = zeAn ? zeichenMitEigenen(await zeHolen()) : g.neu, s = karte.getBounds(); zeSchicht.clearLayers();   // eigene Zeichen stehen immer auf der Karte
  const da = alle.filter(z => s.contains([z[1], z[0]])), lage = document.getElementById('ze_lage');
  if (zeAn && (karte.getZoom() < 13 || da.length > 500)){ lage.textContent = 'Bitte die Karte weiter heranholen, dann erscheinen die Zeichen.'; da.length = 0; g.neu.forEach(z => { if (s.contains([z[1], z[0]])) da.push(z); }); }
  else lage.textContent = zeAn ? da.length + ' Zeichen im Bild. Zum Ändern antippen.' : '';
  da.forEach(z => L.marker([z[1], z[0]], {icon: L.divIcon({className: '', html: zeBild(z), iconSize: [26, 26]})}).on('click', () => zeAendern(z, false)).addTo(zeSchicht));
}
function zeAendern(z, neu){
  const w = document.createElement('div'); w.className = 'blattfenster'; const [bild, text] = [z[2], z[3] || ''];
  const auswahl = (l, v) => (l.some(x => x[0] === v) ? l : [[v, v === '' ? '–' : 'wie bisher'], ...l]).map(x => '<option value="' + x[0] + '"' + (x[0] === v ? ' selected' : '') + '>' + x[1] + '</option>').join('');
  w.innerHTML = '<div class="rh"><h2>' + (neu ? 'Neues Zeichen' : 'Zeichen ändern') + '</h2><div class="klein">Gilt nur auf diesem Gerät.</div><label>Art<select id="ze_art">' + auswahl(ZE_ARTEN, bild) + '</select></label><label id="ze_tz">Bedeutung<select id="ze_text">' + auswahl(ZE_TEXTE, bild === 'z_km' ? '' : text) + '</select></label><label id="ze_kz">Kilometer<input id="ze_km" inputmode="numeric" value="' + (bild === 'z_km' ? text : '') + '"></label>' +
    (neu ? '' : '<label style="display:flex;gap:8px;align-items:center"><input id="ze_mitte" type="checkbox" style="width:auto"> In die Kartenmitte verschieben</label>') + '<button id="ze_ok" class="haupt-knopf">Speichern</button>' + (neu ? '' : '<button id="ze_weg">Zeichen löschen</button>') + '<button id="ze_zu">Abbrechen</button></div>';
  document.body.appendChild(w); const q = i => document.getElementById(i);
  const felder = () => { q('ze_tz').hidden = !/tafel/.test(q('ze_art').value); q('ze_kz').hidden = q('ze_art').value !== 'z_km'; }; q('ze_art').onchange = felder; felder();
  const raus = g => { const i = g.neu.findIndex(x => zeName(x) === zeName(z) && (x[3] || '') === text); if (i >= 0) g.neu.splice(i, 1); else g.weg[zeName(z)] = 1; };
  q('ze_zu').onclick = () => w.remove();
  if (!neu) q('ze_weg').onclick = () => { const g = zeLesen(); raus(g); w.remove(); zeSpeichern(g); meldung('Zeichen gelöscht (nur auf diesem Gerät).'); };
  q('ze_ok').onclick = () => {
    const art = q('ze_art').value, t = art === 'z_km' ? q('ze_km').value.trim() : /tafel/.test(art) ? q('ze_text').value : ''; if (art === 'z_km' && !/^\d{1,4}$/.test(t)){ meldung('Bitte den Kilometer als ganze Zahl eintragen.'); return; }
    const g = zeLesen(), m = karte.getCenter(), ort = neu || q('ze_mitte').checked ? [+m.lng.toFixed(5), +m.lat.toFixed(5)] : [z[0], z[1]]; if (!neu) raus(g);
    g.neu.push(t ? [...ort, art, t] : [...ort, art]); w.remove(); zeSpeichern(g); meldung('Zeichen gespeichert (nur auf diesem Gerät).');
  };
}
function zeEinrichten(){
  const q = i => document.getElementById(i); if (!q('ze_an')) return;
  q('ze_an').onclick = () => { zeAn = !zeAn; q('ze_an').textContent = zeAn ? 'Fertig' : 'Zeichen zeigen und ändern'; if (zeAn && dreiAn) meldung('Die Zeichen änderst du in der 2D-Karte. Bitte oben auf „2D“ tippen.'); zeZeichnen(); };
  q('ze_neu').onclick = () => { if (!karte) return; const m = karte.getCenter(); zeAendern([m.lng, m.lat, 'z_tonne_rot'], true); };
  q('ze_zurueck').onclick = () => { if (confirm('Alle eigenen Änderungen an Zeichen auf diesem Gerät zurücknehmen?')) zeSpeichern({weg: {}, neu: []}); };
  karte.on('moveend', () => { if (zeAn || zeLesen().neu.length) zeZeichnen(); }); zeZeichnen();
}
