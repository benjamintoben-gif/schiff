// Rhein-Navigation: Tankschiff (110 x 11,40 m) als 3D-Modell für die 3D-Karte, wird erst dort geladen. Maße in Metern. +x = Bug, +y = oben, +z = Steuerbord, y 0 = Wasserlinie.
function baueSchiff(THREE, {name = '', heimat = ''} = {}){
  const S = new THREE.Group();
  const M = f => new THREE.MeshLambertMaterial({color: new THREE.Color(f).convertSRGBToLinear()});
  const m = {schwarz: M(0x1b1d22), weiss: M(0xf4f6f8), blau: M(0x1747b0), hell: M(0x7f9fb8), rot: M(0xc93a3a), deck: M(0xb4bac0), dachblau: M(0x5f7f9e), stahl: M(0xaab2b9),
    dunkel: M(0x3a4148), glas: M(0x141c26), orange: M(0xf08a1c), pumpe: M(0x2f6fae), gelb: M(0xf2c81e), rost: M(0x7a4b34), rettung: M(0xe2502c), gold: M(0xf3c300), beton: M(0x8d9094), deckel: M(0xd3d7da)};
  const add = (g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ziel = S) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); ziel.add(o); return o; };
  const kiste = (mat, l, h, b, x, y, z, ry = 0) => add(new THREE.BoxGeometry(l, h, b), mat, x, y + h / 2, z, 0, ry);
  const rohr = (mat, r, a, b, seg = 8) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.CylinderGeometry(r, r, v.length(), seg); const o = add(g, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); return o; };
  const bogen = (mat, r, pkt, seg = 14) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt.map(p => new THREE.Vector3(...p))), seg, r, 7), mat);
  const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ----- Rumpf -----
  const B = 5.7, VORN = 40, HINTEN = -37;
  const oben = x => 2.2 + 1.35 * glatt(VORN, 55, x) + .9 * glatt(HINTEN + 1, HINTEN - 3, x) + .25 * glatt(-46, -55, x);   // Deckskante
  const halb = (x, y) => {   // halbe Breite; unter Wasser schlanker, vorn und achtern verjüngt
    const tief = Math.min(1, Math.max(0, (2.4 - y) / 3.4));
    if (x > VORN){ const spitze = 55 - 2.6 * tief, t = Math.min(1, (x - VORN) / (spitze - VORN)); return B * Math.pow(1 - Math.pow(t, 2.3), .72); }
    if (x < -43){ const t = Math.min(1, (-43 - x) / 12); return B * (1 - .13 * t * t) * (1 - tief * .55 * Math.pow(t, 1.5)); }
    return B;
  };
  const heck = y => -55 + 2.1 * Math.min(1, Math.max(0, (1.95 - y) / 2.95));   // Heck läuft unten nach vorn
  const N = 130, xs = [...Array(N + 1)].map((_, i) => -55 + 110 * (.5 - .5 * Math.cos(Math.PI * i / N)));
  function band(mat, von, bis, x0 = -55, x1 = 55, raus = 0){
    const l = [x0, ...xs.filter(x => x > x0 && x < x1), x1], pos = [], idx = [], K = 3;
    for (const z of [1, -1]){
      const start = pos.length / 3;
      for (const x of l) for (let k = 0; k <= K; k++){ const a = von(x), b = Math.max(a, bis(x)), y = a + (b - a) * k / K, X = Math.min(Math.max(x, heck(y)), 55 - 2.6 * Math.min(1, Math.max(0, (2.4 - y) / 3.4))); pos.push(X, y, z * (halb(X, y) + raus)); }
      for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < K; k++){ const a = start + i * (K + 1) + k, b = a + K + 1; z > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mat);
  }
  function spiegel(mat, y0, y1){   // Heckspiegel
    const pos = [], idx = [], K = 4; for (let k = 0; k <= K; k++){ const y = y0 + (y1 - y0) * k / K, x = heck(y); pos.push(x, y, -halb(x, y), x, y, halb(x, y)); }
    for (let k = 0; k < K; k++){ const a = 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mat);
  }
  const c = v => () => v, aL = HINTEN, bL = VORN + .5;
  band(m.schwarz, c(-1), c(.72), aL, bL); band(m.hell, c(.72), c(1.68), aL, bL); band(m.schwarz, c(1.68), c(2.2), aL, bL, .07);
  const blauH = x => x < 0 ? 1.55 + .3 * glatt(-46, -55, x) : oben(x) - 1.2, dick = x => x < 0 ? .5 * glatt(-42, -46, x) : .34;
  for (const [a, b] of [[-55, aL], [bL, 55]]){
    band(m.schwarz, c(-1), blauH, a, b); band(m.blau, blauH, x => blauH(x) + dick(x), a, b); band(m.rot, x => blauH(x) + dick(x), x => blauH(x) + dick(x) + (x < 0 ? .06 : 0), a, b);
    band(m.weiss, x => blauH(x) + dick(x) + (x < 0 ? .06 : 0), oben, a, b); band(m.schwarz, x => oben(x) - .1, oben, a, b, .06);
  }
  spiegel(m.schwarz, -1, blauH(-55)); spiegel(m.blau, blauH(-55), blauH(-55) + .5); spiegel(m.weiss, blauH(-55) + .5, oben(-55)); // Text sitzt darauf
  function deck(mat, x0, x1, y, rand = .05){
    const l = [x0, ...xs.filter(x => x > x0 && x < x1), x1], f = new THREE.Shape();
    l.forEach((x, i) => f[i ? 'lineTo' : 'moveTo'](x, Math.max(0, halb(x, y) - rand))); [...l].reverse().forEach(x => f.lineTo(x, -Math.max(0, halb(x, y) - rand)));
    const g = new THREE.ShapeGeometry(f); g.rotateX(-Math.PI / 2); add(g, mat, 0, y, 0);
  }
  deck(m.deck, aL, bL, 2.17); deck(m.dachblau, bL, 54.6, 2.45, .15); deck(m.dachblau, -54.9, aL, 2.3, .1);
  kiste(m.weiss, .15, .3, 10.8, bL, 2.17, 0);
  // Anker am Heck und Ruder
  for (const z of [-.8, .8]) add(new THREE.ConeGeometry(.2, 2, 4), m.beton, -54.75, 1.05, z * 1.05, z * .1, 0, .6);
  add(new THREE.BoxGeometry(.35, .35, 2.4), m.beton, -54.15, .22, 0);

  // ----- Vorschiff -----
  kiste(m.weiss, 8, 1.15, 8, 45, 2.45, 0); kiste(m.dachblau, 7.8, .06, 7.8, 45, 3.6, 0);
  for (const z of [-1.4, 1.4]) kiste(m.dunkel, .7, .08, .7, 45.5, 3.66, z);
  for (const z of [-2.5, 2.5]) kiste(m.glas, .05, .35, .7, 40.98, 2.95, z);
  add(new THREE.CylinderGeometry(.45, .45, 2.2, 10), m.pumpe, 50.6, 2.95, 0, Math.PI / 2); kiste(m.dunkel, 1, .5, 2.8, 50.6, 2.45, 0);
  const mx = 50;
  rohr(m.stahl, .13, [mx, 2.5, 0], [mx, 9.4, 0]); rohr(m.stahl, .07, [mx, 8.6, -4.2], [mx, 8.6, 4.2]);
  kiste(m.weiss, .22, .14, 2.6, mx, 9.4, 0); for (const z of [-3.4, 3.4]) kiste(m.weiss, .45, .35, 1, mx, 8.85, z);
  [[-3.9, m.blau], [-2.1, m.hell], [2.1, m.orange], [3.9, m.weiss]].forEach(([z, f]) => add(new THREE.BoxGeometry(.95, .75, .04), f, mx - .55, 8.05, z, 0, .25, -.12));
  add(new THREE.CylinderGeometry(.65, .65, .45, 14), m.rettung, 39.4, 2.4, -3.4);

  // ----- Tankdeck -----
  for (const [z, r] of [[-.75, .11], [-.4, .14], [.75, .11], [1.1, .14], [1.45, .09]]) rohr(m.stahl, r, [-34, 2.62, z], [38.5, 2.62, z]);
  for (let x = -33; x < 39; x += 4) kiste(m.dunkel, .12, .4, 2.7, x, 2.17, .35);
  const tanks = [33, 23.5, 13, 3, -8, -17.5, -28];   // Pumpengruppen
  tanks.forEach((x, i) => {
    kiste(m.dunkel, 3.2, .3, 2, x, 2.17, -.9);
    for (const d of [-1.15, -.45, .25]) bogen(m.stahl, .19, [[x + d, 2.3, -2.6], [x + d, 3, -2.35], [x + d, 3.25, -1.7], [x + d, 3, -1.05], [x + d, 2.6, -.75]]);
    add(new THREE.CylinderGeometry(.36, .36, 1.05, 12), m.pumpe, x + 1.35, 2.98, -1.7); add(new THREE.CylinderGeometry(.2, .28, .3, 10), m.dunkel, x + 1.35, 3.6, -1.7);
    for (const d of [-.8, -.1]) add(new THREE.CylinderGeometry(.24, .24, .08, 12), m.dunkel, x + d, 3.55, -1.7);
    add(new THREE.CylinderGeometry(.55, .55, .5, 16), m.stahl, x - 3.2, 2.42, -1.1); add(new THREE.SphereGeometry(.5, 14, 8, 0, 7, 0, 1.57), m.stahl, x - 3.2, 2.62, -1.1);
    if (i % 2) kiste(m.stahl, 1.8, .85, 1.5, x - 5.3, 2.17, -1.3);
    kiste(m.rettung, .5, .22, .5, x - 4.2, 2.17, 2.4);
  });
  for (const x of [-2.4, 36.8]) for (let k = 0; k < 6; k++) rohr(m.stahl, .15, [x + k * .42 - 1, 3.15, -3.9], [x + k * .42 - 1, 3.15, 3.9]);   // Querleitungen
  for (const x of [-2.4, 36.8]) for (const z of [-3.6, 3.6]) kiste(m.dunkel, 2.7, .85, .15, x, 2.17, z);
  add(new THREE.CylinderGeometry(.58, .58, 2.5, 16), m.weiss, 28.6, 2.95, -2.2, 0, 0, Math.PI / 2);
  kiste(m.weiss, 9, .75, .9, -22, 2.17, 3.2); kiste(m.stahl, 5.6, .9, 1.1, -13, 2.17, 2.6);
  add(new THREE.ConeGeometry(.5, 2, 8), m.gelb, -31.2, 3.4, -2.2); kiste(m.stahl, 2, .8, 1.6, -31.6, 2.17, -2.2);
  // Reling und Poller
  const stab = new THREE.CylinderGeometry(.035, .035, 1, 5), anz = 38, inst = new THREE.InstancedMesh(stab, m.stahl, anz * 2), Q = new THREE.Matrix4();
  for (let i = 0; i < anz; i++) for (const s of [0, 1]) inst.setMatrixAt(i * 2 + s, Q.makeTranslation(-36 + i * 2, 2.67, s ? 5.05 : -5.05)); S.add(inst);
  for (const z of [-5.05, 5.05]) for (const y of [2.72, 3.14]) rohr(m.stahl, .025, [-36, y, z], [38, y, z], 5);
  for (const x of [-32, -18, -4, 10, 24, 37]) for (const z of [-5.35, 5.35]) for (const d of [-.32, .32]) add(new THREE.CylinderGeometry(.17, .17, .6, 10), m.stahl, x + d, 2.5, z);

  // ----- Achterschiff: Wohnung, Steuerhaus, Kran -----
  const wohnung = new THREE.Shape(); wohnung.moveTo(-51, 2.3); wohnung.lineTo(-37.2, 2.3); wohnung.lineTo(-37.2, 5.6); wohnung.lineTo(-40, 5.15); wohnung.lineTo(-51, 4.75);
  add(new THREE.ExtrudeGeometry(wohnung, {depth: 8.9, bevelEnabled: false}), m.weiss, 0, 0, -4.45);
  const dach = new THREE.BoxGeometry(11.1, .08, 8.1); add(dach, m.dachblau, -45.4, 4.99, 0, 0, 0, .036);
  for (const s of [-1, 1]){
    for (const x of [-49.5, -46.2, -42.6, -39]) kiste(m.glas, 1.05, .75, .05, x, 3.35, s * 4.46);
    kiste(s < 0 ? m.dunkel : m.blau, .85, 1.75, .05, -44.4, 2.6, s * 4.46);
    rohr(m.stahl, .03, [-51, 3.95, s * 5.0], [-38, 3.75, s * 5.35], 5);
  }
  // Steuerhaus: unten weiß, rundum Fenster, Dach mit orangem Rand
  const hx = -39.3; kiste(m.weiss, 4.6, 1.5, 6.6, hx, 5.1, 0);
  add(new THREE.BoxGeometry(5, 1.3, 7), m.glas, hx, 7.25, 0);
  for (const x of [-2.5, -.8, .8, 2.5]) for (const z of [-3.5, 3.5]) kiste(m.weiss, .14, 1.32, .14, hx + x, 6.58, z);
  for (const z of [-1.75, 0, 1.75]) for (const x of [-2.5, 2.5]) kiste(m.weiss, .14, 1.32, .14, hx + x, 6.58, z);
  kiste(m.orange, 5.8, .2, 7.9, hx, 7.88, 0); kiste(m.weiss, 5.6, .1, 7.7, hx, 8.08, 0);
  // Radar und Antennen
  rohr(m.stahl, .05, [hx - 1.9, 9, -2.9], [hx - 1.9, 9, 2.9]); for (const z of [-2.9, -1.9, 1.7, 2.9]) rohr(m.dunkel, .035, [hx - 1.9, 8.1, z], [hx - 1.9, 10.4, z], 5);
  rohr(m.weiss, .16, [hx - 1.9, 8.1, 0], [hx - 1.9, 9.6, 0]); kiste(m.weiss, .22, .2, 3, hx - 1.9, 9.65, 0);
  // Kran backbord, umgelegt
  add(new THREE.CylinderGeometry(.62, .7, 2.6, 16), m.weiss, -51.3, 3.7, -3.6); kiste(m.weiss, 1.3, 1.1, 1.1, -51.2, 4.9, -3.6);
  const arm = add(new THREE.BoxGeometry(12.6, .62, .62), m.weiss, -44.8, 5.78, -3.75, 0, 0, .03); kiste(m.dunkel, 5, .1, .7, -45.5, 5.3, -3.75);
  // Maschinenraumdeckel mittig direkt hinter dem Steuerhaus: 4,5 m lang, 3 m breit, 20 cm hoch, liegt auf dem leicht geneigten Dach
  add(new THREE.BoxGeometry(4.5, .2, 3), m.deckel, -43.85, 5.19, 0, 0, 0, .036);
  // Beiboot steuerbord, Schornstein, Antennenkuppel, Poller, Flagge
  const boot = new THREE.Shape(); boot.moveTo(-2, -.75); boot.lineTo(1, -.75); boot.quadraticCurveTo(2, -.6, 2.4, 0); boot.quadraticCurveTo(2, .6, 1, .75); boot.lineTo(-2, .75);
  const bg = new THREE.ExtrudeGeometry(boot, {depth: .6, bevelEnabled: false}); bg.rotateX(-Math.PI / 2); add(bg, m.stahl, -43.8, 5.15, 3); kiste(m.dunkel, .5, .9, .4, -46, 5.15, 3); kiste(m.dunkel, 2.6, .06, .9, -43.9, 5.74, 3);
  // Floß hinter dem Beiboot: 3 m lang, 1,9 m breit, 50 cm hoch; zwei runde Schwimmkörper, Platte aus Tränenblech
  for (const z of [2.28, 3.72]) rohr(m.stahl, .23, [-50, 5.094, z], [-47, 5.202, z], 18);
  add(new THREE.BoxGeometry(3, .04, 1.9), m.deckel, -48.5, 5.398, 3, 0, 0, .036);
  const blech = document.createElement('canvas'); blech.width = 704; blech.height = 442; const bl = blech.getContext('2d'); bl.fillStyle = '#b9bfc4'; bl.fillRect(0, 0, 704, 442); bl.lineCap = 'round'; bl.lineWidth = 7;
  for (let i = 0; i < 22; i++) for (let j = 0; j < 14; j++){ const x = 16 + i * 32, y = 16 + j * 31.6, d = (i + j) % 2 ? 9 : -9; for (const [f, v] of [['#7d858c', 2], ['#eef1f3', 0]]){ bl.strokeStyle = f; bl.beginPath(); bl.moveTo(x - 9 + v, y - d + v); bl.lineTo(x + 9 + v, y + d + v); bl.stroke(); } }
  const bt = new THREE.CanvasTexture(blech); bt.encoding = THREE.sRGBEncoding; bt.anisotropy = 8;
  const bp = new THREE.PlaneGeometry(2.96, 1.86); bp.rotateX(-Math.PI / 2); add(bp, new THREE.MeshLambertMaterial({map: bt}), -48.5, 5.423, 3, 0, 0, .036);
  add(new THREE.CylinderGeometry(.62, .7, 1.7, 16), m.weiss, -52.2, 3.2, 3.5);
  bogen(m.rost, .4, [[-52.2, 3.9, 3.5], [-52.2, 5.2, 3.5], [-52.5, 5.9, 3.5], [-53.5, 6.25, 3.5]]);
  rohr(m.stahl, .08, [-53.4, 2.4, -.5], [-53.4, 5, -.5]); add(new THREE.SphereGeometry(.62, 18, 12), m.weiss, -53.4, 5.7, -.5); add(new THREE.CylinderGeometry(.62, .5, .6, 18), m.weiss, -53.4, 5.35, -.5);
  rohr(m.stahl, .04, [-53.4, 4.9, -4.2], [-53.4, 4.9, 3.8], 5); kiste(m.dunkel, .7, 1.2, 1.2, -52.2, 2.3, -1.6);
  for (const z of [-4.1, -3.4, 3.2, 3.9]) add(new THREE.CylinderGeometry(.2, .2, 1.3, 10), m.stahl, -54.2, 3, z);
  rohr(m.stahl, .04, [-52.6, 4.6, 1], [-53.6, 7.6, 1], 5); [[m.schwarz, 0], [m.rot, 1], [m.gold, 2]].forEach(([f, i]) => add(new THREE.BoxGeometry(1.5, .32, .04), f, -54.2, 7.1 - i * .32, 1));

  // ----- Schriftzüge -----
  const schrift = (text, farbe, b, h) => { const k = document.createElement('canvas'); k.width = 1024; k.height = 1024 * h / b; const g = k.getContext('2d'); g.fillStyle = farbe; g.textAlign = 'center'; g.textBaseline = 'middle'; let p = k.height * .98; do { g.font = 'bold ' + p + 'px Arial, Helvetica, sans-serif'; p -= 2; } while (g.measureText(text).width > 1000 && p > 8); g.fillText(text, 512, k.height * .54);
    const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshLambertMaterial({map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -4})); };
  if (name){
    const o = schrift(name.toUpperCase(), '#15171b', 4.6, .72); o.position.set(-55.06, 2.96, 0); o.rotation.y = -Math.PI / 2; S.add(o);
    for (const s of [-1, 1]){ const x = 46.5, y = (blauH(46.5) + dick(46.5) + oben(46.5)) / 2, z = halb(x, y), z2 = halb(x + 1.6, y); const p = schrift(name.toUpperCase(), '#15171b', 3.2, .46); p.position.set(x + .1, y, s * (z + .1)); p.rotation.y = (s > 0 ? 0 : Math.PI) + s * Math.atan2(z - z2, 1.6); S.add(p); }
  }
  if (heimat){ const o = schrift(heimat.toUpperCase(), '#eef2f8', 4, .44); o.position.set(-55.04, blauH(-55) + .25, 0); o.rotation.y = -Math.PI / 2; S.add(o); }
  return S;
}
// Alle Teile gleicher Farbe zu einem Stück zusammenfassen: gut 15 statt mehrere hundert Zeichenschritte je Bild
function schiffZusammenfassen(THREE, S){
  S.updateMatrixWorld(true);
  const je = new Map(), aus = new THREE.Group(), Q = new THREE.Matrix4();
  S.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.map){ aus.add(new THREE.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material)); return; }
    const l = je.get(o.material) || []; je.set(o.material, l);
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++){
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      if (o.isInstancedMesh){ o.getMatrixAt(i, Q); g.applyMatrix4(Q); }
      l.push(g.applyMatrix4(o.matrixWorld));
    }
  });
  je.forEach((l, mat) => {
    const n = l.reduce((a, g) => a + g.attributes.position.count, 0), p = new Float32Array(n * 3), v = new Float32Array(n * 3); let k = 0;
    l.forEach(g => { p.set(g.attributes.position.array, k); v.set(g.attributes.normal.array, k); k += g.attributes.position.array.length; g.dispose(); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(v, 3));
    aus.add(new THREE.Mesh(g, mat));
  });
  return aus;
}
// Schraubenwasser und Bugwelle: ein Band auf dem Wasser, Schaum wandert nach achtern. Hinter dem Schiff folgt das Band
// dem gefahrenen Weg (biegen()). kraft 0 (steht) bis 1 (volle Fahrt) bestimmt Länge, Breite und Deckkraft; hell = Tageslicht.
function baueSchaum(THREE){
  const VORN = 64, HINTEN = -400, HALB = 32, N = 116;
  const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: {derivatives: true},
    uniforms: {zeit: {value: 0}, kraft: {value: 0}, hell: {value: 1}},
    vertexShader: 'attribute vec2 lage; varying vec2 p; void main(){ p = lage; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 p; uniform float zeit, kraft, hell;
      float zufall(vec2 a){ vec3 q = fract(vec3(a.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float rausch(vec2 a){ vec2 i = floor(a), f = fract(a); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(mix(zufall(i), zufall(i + vec2(1, 0)), f.x), mix(zufall(i + vec2(0, 1)), zufall(i + vec2(1, 1)), f.x), f.y); }
      // Mehrere Lagen Rauschen; Lagen, die feiner als ein Bildpunkt wären, blenden weich aus (kein Flimmern, keine Klötzchen)
      float wolke(vec2 a, float fein){ float w = 0.0, g = 0.5, n = 0.0; mat2 d = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++){ float da = 1.0 - smoothstep(0.35, 0.9, fein); w += g * mix(0.5, rausch(a), da); n += g; a = d * a * 2.03 + 17.1; fein *= 2.03; g *= 0.55; } return w / n; }
      void main(){
        float a = 0.0, s = abs(p.y), x = p.x + zeit;    // x wandert mit dem Schaum
        float punkt = max(length(dFdx(p)), length(dFdy(p)));
        float hinten = -53.0 - p.x;
        if (hinten > -1.5){                             // Schraubenwasser
          float h = max(hinten, 0.0), lang = max(12.0, 174.4 * kraft - 24.4), t = h / lang;   // 30 m bei 5 km/h, 150 m ab 18 km/h
          float breit = 3.4 + 1.4 * kraft + 7.0 * (1.0 - exp(-h / 90.0)) + h * 0.012;
          vec2 q = vec2(x * 0.16, p.y * 0.34);
          vec2 zieh = vec2(wolke(q + 3.7, punkt * 0.34), wolke(q + 9.2, punkt * 0.34)) - 0.5;      // Wirbel verziehen das Muster
          float schaum = wolke(vec2(x * 0.22, p.y * 0.5) + zieh * 2.6, punkt * 0.5);
          float rand = s + zieh.y * (2.0 + 0.10 * breit * 5.0);
          float kante = 1.0 - smoothstep(breit * 0.45, breit * 1.08, rand);
          float kern = exp(-pow(p.y / (1.6 + 0.02 * h), 2.0)) * exp(-h / (6.0 + 34.0 * kraft)) * (1.0 - smoothstep(0.5, 1.0, t));   // helle Spur direkt hinter der Schraube
          float dichte = smoothstep(0.34 + 0.20 * t, 0.70 + 0.12 * t, schaum + 0.16 * (1.0 - t));
          a = kante * (dichte * 0.85 + 0.12) * pow(max(0.0, 1.0 - t), 1.25) * (0.35 + 0.6 * kraft);
          a = max(a, kern * (0.45 + 0.4 * kraft) * (0.7 + 0.3 * schaum)) * smoothstep(-1.5, 1.0, hinten);
        }
        float vorn = 52.0 - p.x;                        // Bugwelle: läuft schräg vom Rumpf weg
        if (vorn > -3.0 && vorn < 85.0){
          float rumpf = 5.7 * pow(clamp(vorn / 13.0, 0.0, 1.0), 0.6), ab = rumpf + 0.6 + max(vorn, 0.0) * 0.2, breite = 1.7 + max(vorn, 0.0) * 0.06;
          float muster = wolke(vec2(x * 0.3, (s - ab) * 0.6) + vec2(0.0, p.y > 0.0 ? 0.0 : 40.0), punkt * 0.6);
          float ort = (s - ab + (muster - 0.5) * breite * 0.9) / breite;
          float saum = exp(-ort * ort * 2.6) * (0.55 + 0.6 * smoothstep(0.3, 0.7, muster));
          a = max(a, saum * (1.0 - smoothstep(10.0, 30.0 + 50.0 * kraft, vorn)) * smoothstep(-3.0, 1.5, vorn) * (0.4 + 0.55 * kraft));
        }
        gl_FragColor = vec4(mix(vec3(0.80, 0.90, 0.97), vec3(1.0), clamp(a * 1.3, 0.0, 1.0)) * hell, clamp(a, 0.0, 0.95) * smoothstep(0.0, 0.08, kraft));
      }`});
  const ort = new Float32Array((N + 1) * 6), lage = new Float32Array((N + 1) * 4), idx = [], xs = [];
  for (let i = 0; i <= N; i++){ xs.push(VORN + (HINTEN - VORN) * i / N); lage.set([xs[i], -HALB, xs[i], HALB], i * 4); if (i < N){ const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ort, 3)); g.setAttribute('lage', new THREE.BufferAttribute(lage, 2)); g.setIndex(idx);
  const o = new THREE.Mesh(g, mat); o.renderOrder = 2; o.frustumCulled = false;
  // mitte(x) liefert für eine Stelle hinter dem Schiff [x, z] der Bandmitte in Schiffsmaßen
  o.userData.biegen = mitte => {
    const m = xs.map(mitte);
    m.forEach((q, i) => { const v = m[Math.max(0, i - 1)], h = m[Math.min(N, i + 1)], l = Math.hypot(v[0] - h[0], v[1] - h[1]) || 1, nx = -(v[1] - h[1]) / l, nz = (v[0] - h[0]) / l;
      ort.set([q[0] - nx * HALB, 0.06, q[1] - nz * HALB, q[0] + nx * HALB, 0.06, q[1] + nz * HALB], i * 6); });
    g.attributes.position.needsUpdate = true;
  };
  o.userData.biegen(x => [x, 0]);
  return o;
}
// Lichter in Schiffsmaßen: [x, y, z, Farbe, von, bis] – von/bis = sichtbar bei dieser Seitenpeilung (Grad, 0 = voraus, + = Steuerbord)
const SCHIFF_LICHTER = {
  fahrt: [[50, 9.8, 0, '255,250,235', -112.5, 112.5], [-37.9, 4.4, 4.6, '60,255,120', 0, 112.5], [-37.9, 4.4, -4.6, '255,50,45', -112.5, 0], [-54.4, 4.2, 0, '255,250,235', 112.5, 247.5]],
  still: [[50, 9.8, 0, '255,250,235', -180, 180]],
  deck: [[41, 4.4, 0], [30, 3, 0], [18, 3, 0], [6, 3, 0], [-6, 3, 0], [-18, 3, 0], [-30, 3, 0], [-45, 5.6, 0], [-52.5, 3.4, 0]]
};
