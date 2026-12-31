// Fluss-Navigation: Tankschiff (110 x 11,40 m) als 3D-Modell für die 3D-Karte, wird erst dort geladen. Maße in Metern. +x = Bug, +y = oben, +z = Steuerbord, y 0 = Wasserlinie.
function baueSchiff(THREE, {name = '', heimat = ''} = {}){
  const S = new THREE.Group();
  // rau: 0 = spiegelglatt, 1 = matt; metall: 0 = Lack, 1 = blankes Metall
  const M = (f, rau = .42, metall = 0) => new THREE.MeshStandardMaterial({color: new THREE.Color(f).convertSRGBToLinear(), roughness: rau, metalness: metall});
  const m = {schwarz: M(0x1b1d22, .4), weiss: M(0xf4f6f8, .35), blau: M(0x1747b0), hell: M(0x7f9fb8), rot: M(0xc93a3a), deck: M(0xb4bac0, .75), dachblau: M(0x5f7f9e, .65), stahl: M(0xb4bbc1, .38, .4),
    dunkel: M(0x3a4148), glas: M(0x141c26, .06), orange: M(0xf08a1c), pumpe: M(0x2f6fae), gelb: M(0xf2c81e), rost: M(0x7a4b34, .85), rettung: M(0xe2502c), gold: M(0xf3c300), beton: M(0x8d9094, .7), deckel: M(0xd3d7da, .4, .5), gruen: M(0x1f8a4c)};
  const add = (g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ziel = S) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); ziel.add(o); return o; };
  const kiste = (mat, l, h, b, x, y, z, ry = 0) => add(new THREE.BoxGeometry(l, h, b), mat, x, y + h / 2, z, 0, ry);
  const rohr = (mat, r, a, b, seg = 8) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.CylinderGeometry(r, r, v.length(), seg); const o = add(g, mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); return o; };
  const bogen = (mat, r, pkt, seg = 14) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt.map(p => new THREE.Vector3(...p))), seg, r, 7), mat);
  const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ----- Rumpf -----
  const B = 5.7, VORN = 40, HINTEN = -37, KIEL = -2.8;   // y 0 = Wasserlinie bei 2,80 m Tiefgang; die App hebt und senkt das Schiff
  const SPITZ = 34.5;   // hier läuft die Schanz vorn nach hinten spitz aus
  const oben = x => 2.2 + 1.35 * Math.pow(Math.max(0, (x - SPITZ) / (55 - SPITZ)), 1.1) + .9 * glatt(HINTEN + 1, HINTEN - 3, x) + .25 * glatt(-46, -55, x);   // Deckskante
  const halb = (x, y) => {   // halbe Breite; unter Wasser schlanker, vorn und achtern verjüngt
    const tief = Math.min(1, Math.max(0, (2.4 - y) / 3.4));
    if (x > VORN){ const spitze = 55 - 1.4 * tief, t = Math.min(1, (x - VORN) / (spitze - VORN)); return B * Math.pow(1 - Math.pow(t, 2.3), .72); }
    if (x < -43){ const t = Math.min(1, (-43 - x) / 12); return B * (1 - .13 * t * t) * (1 - tief * .35 * Math.pow(t, 1.5)); }
    return B;
  };
  const heck = y => -55 + 1.3 * Math.min(1, Math.max(0, (1.95 - y) / 2.95));   // Heck läuft unten nach vorn
  const N = 130, xs = [...Array(N + 1)].map((_, i) => -55 + 110 * (.5 - .5 * Math.cos(Math.PI * i / N)));
  function band(mat, von, bis, x0 = -55, x1 = 55, raus = 0){
    const l = [x0, ...xs.filter(x => x > x0 && x < x1), x1], pos = [], idx = [], K = 8;
    for (const z of [1, -1]){
      const start = pos.length / 3;
      for (const x of l) for (let k = 0; k <= K; k++){ const a = von(x), b = Math.max(a, bis(x)), y = a + (b - a) * k / K, X = Math.min(Math.max(x, heck(y)), 55 - 1.4 * Math.min(1, Math.max(0, (2.4 - y) / 3.4))); pos.push(X, y, z * (halb(X, y) + raus)); }
      for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < K; k++){ const a = start + i * (K + 1) + k, b = a + K + 1; z > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mat);
  }
  function spiegel(mat, y0, y1){   // Heckspiegel
    const pos = [], idx = [], K = 8; for (let k = 0; k <= K; k++){ const y = y0 + (y1 - y0) * k / K, x = heck(y); pos.push(x, y, -halb(x, y), x, y, halb(x, y)); }
    for (let k = 0; k < K; k++){ const a = 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mat);
  }
  const c = v => () => v, aL = HINTEN, bL = VORN + .5;
  band(m.schwarz, c(KIEL), c(.72), aL, bL); band(m.schwarz, c(.72), c(1.68), aL, aL + .7); band(m.hell, c(.72), c(1.68), aL + .7, 37.6); band(m.schwarz, c(.72), c(1.68), 37.6, bL); band(m.schwarz, c(1.68), c(2.2), aL, bL, .07);
  const weissU = x => 2.2 + .49 * Math.pow(Math.max(0, (x - SPITZ) / (55 - SPITZ)), 1.8);   // Unterkante der weißen Schanz vorn, läuft ohne Knick bis in die Spitze
  const blauH = x => x < 0 ? 1.55 + .3 * glatt(-46, -55, x) : weissU(x) - .34, dick = x => x < 0 ? .5 * glatt(-42, -46, x) : .34;
  for (const [a, b] of [[-55, aL], [bL, 55]]){
    band(m.schwarz, c(KIEL), blauH, a, b); band(m.blau, blauH, x => blauH(x) + dick(x), a, b); band(m.rot, x => blauH(x) + dick(x), x => blauH(x) + dick(x) + (x < 0 ? .06 : 0), a, b);
    band(m.weiss, x => blauH(x) + dick(x) + (x < 0 ? .06 : 0), oben, a, b); band(m.schwarz, x => oben(x) - .1, oben, a, b, .06);
  }
  band(m.schwarz, c(2.2), weissU, SPITZ, bL); band(m.weiss, weissU, oben, SPITZ, bL); for (const z of [-1, 1]) kiste(m.schwarz, .06, .52, .2, bL, 1.68, z * 5.66);   // Schanz: weißer Keil oben auf der schwarzen Kante
  spiegel(m.schwarz, KIEL, blauH(-55)); spiegel(m.blau, blauH(-55), blauH(-55) + .5); spiegel(m.weiss, blauH(-55) + .5, oben(-55)); // Text sitzt darauf
  function deck(mat, x0, x1, y, rand = .05){
    const l = [x0, ...xs.filter(x => x > x0 && x < x1), x1], f = new THREE.Shape();
    l.forEach((x, i) => f[i ? 'lineTo' : 'moveTo'](x, Math.max(0, halb(x, y) - rand))); [...l].reverse().forEach(x => f.lineTo(x, -Math.max(0, halb(x, y) - rand)));
    const g = new THREE.ShapeGeometry(f); g.rotateX(-Math.PI / 2); add(g, mat, 0, y, 0);
  }
  deck(m.deck, aL, bL, 2.17); deck(m.dachblau, bL, 54.6, 2.45, .15); deck(m.dachblau, -54.9, aL, 2.3, .1);
  for (const s of [-1, 1]){ kiste(M(0x66727f), bL - aL, .03, .64, (aL + bL) / 2, 2.16, s * 5.35); kiste(m.stahl, bL - aL - 1, .07, .05, (aL + bL) / 2, 2.17, s * 5.02); }   // schmaler Gang außerhalb der Reling: dunkleres Grau, davor eine Kante
  kiste(m.weiss, .15, .3, 10.8, bL, 2.17, 0);
  // Anker am Heck und Ruder
  for (const z of [-.8, .8]) add(new THREE.ConeGeometry(.2, 2, 4), m.beton, -54.95, 1.05, z * 1.05, z * .1, 0, .6);
  add(new THREE.BoxGeometry(.35, .35, 2.4), m.beton, -54.5, .22, 0);

  // ----- Tankdeck -----
  // Rohrleitungen in der Mitte liegen in einem durchgehenden Kasten mit Deckeln
  kiste(m.beton, 72.8, .95, 1.5, 1.8, 2.17, .87); kiste(m.deckel, 72.9, .05, 1.6, 1.8, 3.12, .87);
  for (let x = -31.6; x < 38; x += 3) kiste(m.dunkel, .03, .055, 1.61, x, 3.12, .87);
  const tanks = [33, 23.5, 13, 3, -6.2, -13.2, -20.6, -27.4];   // acht Tanks, Tank 1 ist der vorderste: vier vor, vier hinter dem mittleren Manifold
  tanks.forEach((x, i) => {
    if (i === 1 || i === 3 || i === 5) kiste(m.stahl, i === 5 ? 1.2 : 1.8, .85, 1.5, x - (i === 5 ? 4.1 : 5.3), 2.17, -1.3);
  });
  for (const x of [-2.4, 36.8]) for (let k = 0; k < 6; k++) rohr(m.stahl, .15, [x + k * .42 - 1, 3.35, -3.9], [x + k * .42 - 1, 3.35, 3.9]);   // Querleitungen
  for (const x of [-2.4, 36.8]) for (const z of [-3.6, 3.6]) kiste(m.dunkel, 2.7, 1.05, .15, x, 2.17, z);
  add(new THREE.CylinderGeometry(.58, .58, 2.5, 28), m.weiss, 28.6, 2.95, -2.2, 0, 0, Math.PI / 2);   // Druckluftbehälter
  const schraegK = (mat, x0, l, z0, h0, z1, h1) => { const f = new THREE.Shape(); [[z0, 0], [z1, 0], [z1, h1], [z0, h0]].forEach((q, k) => k ? f.lineTo(...q) : f.moveTo(...q)); add(new THREE.ExtrudeGeometry(f, {depth: l, bevelEnabled: false}), mat, x0 + l, 2.17, 0, 0, -Math.PI / 2); };   // Kasten mit schrägem Deckel
  schraegK(m.deckel, -23.4, 8, 1.7, 1.05, 3, .7);
  schraegK(m.stahl, -25.05, 1.2, -1.3, 1.1, -2.7, .75);
  // ----- Tanks, nach Fotos von Tank 1; alle acht sind gleich aufgebaut. Von vorn nach hinten: Handrad, Domkasten, Leitungen mit Stellantrieben, Pumpe -----
  {
    const vorher = S.children.length, D = 2.17, band1 = M(0x6fb4cc), antrieb = M(0x23262c), lack = M(0x9fadb8), rund = (mat, ro, ru, h, x, y, z, seg = 18) => add(new THREE.CylinderGeometry(ro, ru, h, seg), mat, x, y + h / 2, z);
    // Flanschpaar mit blauem Band und Schrauben; achse: 'x', 'y' oder 'z'
    const flansch = (x, y, z, r, achse, farbe = band1) => {
      const g = new THREE.Group(); g.position.set(x, y, z); if (achse === 'x') g.rotation.z = Math.PI / 2; if (achse === 'z') g.rotation.x = Math.PI / 2; S.add(g);
      for (const h of [-.035, .035]) add(new THREE.CylinderGeometry(r, r, .035, 20), m.stahl, 0, h, 0, 0, 0, 0, g);
      add(new THREE.CylinderGeometry(r * .97, r * .97, .035, 20), farbe, 0, 0, 0, 0, 0, 0, g);
      for (let k = 0; k < 8; k++) add(new THREE.CylinderGeometry(.013, .013, .15, 5), m.deckel, r * .82 * Math.cos(k * .785), 0, r * .82 * Math.sin(k * .785), 0, 0, 0, g);
    };
    // Stellantrieb: schwarzer Kasten mit runder Kappe, Kabelkasten und Typenschild; neig = Neigung nach Backbord
    const stell = (x, y, z, neig = 0) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = -neig; S.add(g); const q = (f, mat, a, b, c, rz = 0) => add(f, mat, a, b, c, 0, 0, rz, g);
      q(new THREE.CylinderGeometry(.05, .05, .14, 10), m.stahl, 0, .07, 0); q(new THREE.CylinderGeometry(.15, .15, .4, 8).rotateY(Math.PI / 8), antrieb, 0, .34, 0); q(new THREE.CylinderGeometry(.155, .155, .03, 8).rotateY(Math.PI / 8), m.dunkel, 0, .54, 0);
      q(new THREE.CylinderGeometry(.115, .125, .1, 18), m.schwarz, 0, .6, 0); q(new THREE.CylinderGeometry(.035, .035, .012, 12), m.weiss, 0, .655, 0);
      q(new THREE.BoxGeometry(.09, .28, .16), m.dunkel, -.17, .36, 0); q(new THREE.BoxGeometry(.1, .15, .01), m.weiss, 0, .36, -.142);
    };
    // Domkasten aus Edelstahl mit flachem runden Deckel und Bügel aus Flacheisen darüber
    const kx = 34.05, kz = -1.2; kiste(m.beton, 1.8, .7, 1.05, kx, D, kz); kiste(m.stahl, 1.82, .02, 1.07, kx, D + .7, kz);
    const dx = kx + .44, dy = D + .72; rund(m.beton, .38, .38, .09, dx, dy, kz, 28); rund(m.deckel, .41, .41, .1, dx, dy + .09, kz, 28);
    const bg = new THREE.Shape(); [[-.5, 0], [-.45, 0], [-.45, .26], [.45, .26], [.45, 0], [.5, 0], [.5, .33], [.06, .5], [-.12, .5], [-.5, .36]].forEach((q, k) => k ? bg.lineTo(...q) : bg.moveTo(...q));
    add(new THREE.ExtrudeGeometry(bg, {depth: .03, bevelEnabled: false}), m.stahl, dx, dy, kz - .015); kiste(m.stahl, .1, .16, .07, dx, dy + .19, kz); rund(m.dunkel, .045, .045, .03, dx, dy + .19, kz, 10);
    // Stutzen mit Kugelhahn und Kappe am hinteren Ende des Kastens
    const vx = kx - .62, vz = kz - .1; rund(m.stahl, .07, .07, .5, vx, dy, vz, 14); flansch(vx, dy + .12, vz, .14, 'y', m.dunkel); rund(m.beton, .1, .1, .14, vx, dy + .2, vz, 14); flansch(vx, dy + .4, vz, .14, 'y', m.dunkel); rund(m.deckel, .085, .1, .09, vx, dy + .47, vz, 14); kiste(m.deckel, .04, .04, .25, vx, dy + .52, vz);
    // Niedriger Kasten zwischen Domkasten und Rohrkasten
    kiste(m.beton, 1.05, .93, .98, kx - .38, D, -.36); kiste(m.stahl, 1.08, .025, 1.01, kx - .38, D + .93, -.36);
    // Handrad auf Säule
    const hy = D + .98; rund(m.rettung, .4, .4, .07, 35.25, D, -.95, 24); rund(m.beton, .16, .2, .1, 35.25, D, -.95); rund(m.stahl, .065, .075, .85, 35.25, D, -.95, 14); rund(m.deckel, .03, .03, .15, 35.25, D + .84, -.95, 10);
    add(new THREE.TorusGeometry(.24, .02, 8, 28), m.deckel, 35.25, hy, -.95, Math.PI / 2); for (const a of [0, 2.09, 4.19]) rohr(m.stahl, .016, [35.25, hy - .01, -.95], [35.25 + .24 * Math.cos(a), hy, -.95 + .24 * Math.sin(a)], 6);
    // Peilrohr mit Klappdeckel und Spannverschluss
    rund(m.beton, .11, .11, .62, 32.6, D, -2.5); rund(m.deckel, .13, .13, .06, 32.6, D + .62, -2.5); for (const d of [-.14, .14]) rohr(m.dunkel, .014, [32.6 + d, D + .5, -2.5], [32.6 + d, D + .72, -2.5], 5);
    // Schwarzer Kasten auf dem Rohrkasten mit Bolzen, dahinter das Manometer
    const oy = 3.17; kiste(m.dunkel, 1.5, .3, .75, 34.2, oy, .87); kiste(m.beton, 1.54, .025, .79, 34.2, oy + .3, .87); for (const d of [-.55, -.2, .15, .5]) rund(m.deckel, .018, .018, .1, 34.2 + d, oy + .32, .87, 6);
    rohr(m.stahl, .025, [33.3, oy, .75], [33.3, oy + .3, .75], 6); kiste(m.beton, .09, .34, .34, 33.3, oy + .26, .75); kiste(m.weiss, .01, .28, .28, 33.25, oy + .29, .75); add(new THREE.BoxGeometry(.012, .012, .13), m.schwarz, 33.24, oy + .41, .71, .6);
    // Isolierter Bogen vom Deck hinüber zum Rohrkasten, mit Blechringen
    const isoP = [[32.95, 2.15, -1.75], [32.95, 2.4, -1.95], [32.95, 2.68, -1.98], [32.95, 2.93, -1.8], [32.95, 3, -1.45], [32.95, 3, -.8], [32.95, 3, .2]], iso = new THREE.CatmullRomCurve3(isoP.map(q => new THREE.Vector3(...q)));
    bogen(m.stahl, .17, isoP, 40); for (const f of [.07, .15, .23, .31, .39, .47, .62, .78]) { const o = add(new THREE.TorusGeometry(.17, .012, 5, 18), m.beton, ...iso.getPointAt(f).toArray()); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), iso.getTangentAt(f)); }
    // Leitungen: kommen an Backbord im Bogen aus dem Deck, laufen über die Klappe mit Antrieb quer in den Rohrkasten
    const qx = [31.45, 32.13, 32.6], qy = D + .42;
    for (const x of qx.slice(0, 2)){
      rund(m.beton, .2, .2, .02, x, D, -2.45); bogen(m.stahl, .1, [[x, D, -2.45], [x, D + .2, -2.43], [x, D + .37, -2.29], [x, qy, -2.07], [x, qy, -1.87]], 14);
      flansch(x, qy, -1.87, .17, 'z', m.beton); rohr(m.stahl, .1, [x, qy, -1.87], [x, qy, .14], 14); stell(x, D + .52, -1.75);
    }
    rohr(m.stahl, .1, [qx[2], qy, -1.33], [qx[2], qy, .14], 14);
    for (const x of qx) flansch(x, qy, .06, .17, 'z', m.beton);
    // Steigleitung der Pumpe: Bogen, Schauglas, Bogen, Klappen mit schräg stehenden Antrieben
    const px = 30.2, pz = -1.05, sx = 30.98, sz = -.95, my = D + 1.22;
    bogen(m.stahl, .085, [[px + .3, D + .3, pz], [px + .5, D + .3, pz + .03], [sx - .05, D + .36, sz], [sx, D + .52, sz]], 16); flansch(px + .42, D + .3, pz + .02, .15, 'x'); flansch(sx, D + .56, sz, .15, 'y');
    rund(m.beton, .1, .1, .3, sx, D + .58, sz); for (const d of [-1, 1]) { add(new THREE.CylinderGeometry(.12, .12, .05, 20), m.stahl, sx, D + .73, sz + d * .13, Math.PI / 2); add(new THREE.CylinderGeometry(.075, .075, .01, 18), m.glas, sx, D + .73, sz + d * .16, Math.PI / 2); }
    flansch(sx, D + .9, sz, .15, 'y'); bogen(m.stahl, .085, [[sx, D + .92, sz], [sx + .02, D + 1.08, sz], [sx + .12, my - .02, sz], [sx + .3, my, sz]], 14);
    flansch(sx + .3, my, sz, .17, 'x'); rohr(m.stahl, .085, [sx + .3, my, sz], [32.75, my, sz], 14); flansch(31.95, my, sz, .15, 'x'); flansch(32.65, my, sz, .15, 'x');
    stell(sx + .48, my + .04, sz, .85); stell(31.78, my + .04, sz, .85); stell(32.45, my + .08, sz);
    for (const x of qx) bogen(m.stahl, .08, [[x, my, sz], [x, my - .05, sz - .22], [x, my - .25, sz - .34], [x, qy, sz - .36]], 14);
    // Dünne Spülleitung mit kleinen Kugelhähnen, blaue Bänder, helle Hebel
    rohr(m.stahl, .03, [px + .35, D + .62, -1.5], [31.6, D + .74, -1.5], 8); for (const [x, y] of [[30.75, .65], [31.25, .7]]){ flansch(x, D + y, -1.5, .08, 'x'); add(new THREE.BoxGeometry(.2, .012, .03), m.weiss, x + .08, D + y + .12, -1.5, 0, 0, .1); }
    // Drei Standrohre mit Blindflansch, je eins auf jeder Leitung kurz vor dem Rohrkasten
    for (const x of qx){ rohr(m.beton, .1, [x, qy, -.3], [x, D + .98, -.3], 16); flansch(x, D + 1.02, -.3, .18, 'y', m.dunkel); }
    // Pumpe: Fußflansch, Laterne, Motor mit Kühlrippen, Haube, Regendach auf vier Stegen
    rund(m.beton, .4, .4, .05, px, D, pz, 24); rund(m.stahl, .3, .33, .26, px, D + .05, pz, 24); rund(m.dunkel, .36, .36, .05, px, D + .31, pz, 24); rund(lack, .25, .29, .1, px, D + .36, pz, 24); rund(lack, .25, .25, .4, px, D + .44, pz, 24);
    for (let k = 0; k < 30; k++){ const a = k * Math.PI / 15; kiste(lack, .06, .36, .014, px + .275 * Math.cos(a), D + .47, pz + .275 * Math.sin(a), -a); }
    rund(lack, .325, .325, .24, px, D + .82, pz, 28); rund(m.beton, .33, .33, .012, px, D + .95, pz, 28); const hb = add(new THREE.SphereGeometry(.325, 28, 8, 0, 6.2832, .55, 1.0208), lack, px, D + 1.06, pz); hb.scale.y = .72;
    rund(m.dunkel, .175, .175, .02, px, D + 1.25, pz, 20); for (const a of [.785, 2.356, 3.927, 5.498]) kiste(lack, .05, .11, .02, px + .15 * Math.cos(a), D + 1.25, pz + .15 * Math.sin(a), -a); rund(lack, .23, .25, .045, px, D + 1.35, pz, 28);
    // Klemmenkasten, Schaltkasten mit rotem Knopf, Ösen, Handrad am Fuß
    kiste(lack, .16, .2, .2, px - .2, D + .5, pz + .28, .8); kiste(lack, .15, .42, .34, px - .32, D + .38, pz + .4, .8); kiste(m.dunkel, .12, .27, .13, px - .2, D + .62, pz - .33, .5); add(new THREE.CylinderGeometry(.035, .03, .07, 12), m.rot, px - .27, D + .8, pz - .37, 0, .5, Math.PI / 2);
    for (const a of [2.9, 5.2]) add(new THREE.TorusGeometry(.045, .014, 6, 14), lack, px + .34 * Math.cos(a), D + .6, pz + .34 * Math.sin(a), 0, -a, 0);
    rohr(m.stahl, .02, [px - .3, D + .2, pz - .2], [px - .47, D + .2, pz - .24], 6); add(new THREE.TorusGeometry(.065, .016, 6, 16), m.deckel, px - .47, D + .2, pz - .24, 0, 1.35, 0);
    bogen(m.beton, .016, [[px - .22, D + .62, pz - .34], [px - .42, D + .3, pz - .3], [px - .55, D + .08, pz + .1], [px - .5, D + .1, pz + .7], [px - .42, D + .42, pz + 1.1]], 20);
    // Hydraulikzylinder neben der Pumpe: Zugstangen, eckiger Kopf, Hahn mit grünem Hebel
    const cx = px - .3, cz = pz + .8; rund(m.beton, .13, .13, .5, cx, D, cz); for (const y of [.5, 1.12]) kiste(m.beton, .25, .11, .25, cx, D + y, cz, .3); rund(m.dunkel, .085, .085, .52, cx, D + .61, cz);
    for (const a of [.785, 2.356, 3.927, 5.498]){ const x = cx + .13 * Math.cos(a - .3), z = cz + .13 * Math.sin(a - .3); rohr(m.deckel, .011, [x, D + .61, z], [x, D + 1.27, z], 6); }
    bogen(m.stahl, .022, [[cx, D + 1.23, cz], [cx, D + 1.36, cz], [cx + .05, D + 1.4, cz], [cx + .17, D + 1.4, cz]], 10); add(new THREE.BoxGeometry(.17, .012, .025), m.gruen, cx + .16, D + 1.47, cz, 0, 0, .3);
    // Tank 1 als Gruppe, die anderen sieben sind Kopien davon
    const eins = new THREE.Group(); S.children.slice(vorher).forEach(o => eins.add(o)); S.add(eins);
    for (const x of tanks.slice(1)){ const k = eins.clone(); k.position.x = x - tanks[0]; S.add(k); }
    // Hinterste Querleitung vorn: dicke Isolierung mit Blechmantel
    rohr(m.stahl, .23, [35.8, 3.42, -3.7], [35.8, 3.42, 3.7], 20); for (let z = -3.3; z < 3.7; z += .95) add(new THREE.CylinderGeometry(.236, .236, .025, 20), m.beton, 35.8, 3.42, z, Math.PI / 2); for (const z of [-3.78, 3.78]) flansch(35.8, 3.42, z, .24, 'z');
  }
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
    for (const x of [-49.5, -46.2, -42.6]) kiste(m.glas, 1.05, .75, .05, x, 3.35, s * 4.46);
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
  add(new THREE.CylinderGeometry(.78, .78, 1.9, 24), m.weiss, -51.85, 3.25, -3.7); add(new THREE.CylinderGeometry(.78, .78, .03, 24), m.beton, -51.85, 4.215, -3.7);
  add(new THREE.CylinderGeometry(.42, .42, .06, 18), m.weiss, -51.85, 4.26, -3.7); add(new THREE.CylinderGeometry(.33, .33, 1.1, 18), m.weiss, -51.85, 4.8, -3.7);
  kiste(m.weiss, 1.15, .5, .82, -51.75, 5.2, -3.75); add(new THREE.CylinderGeometry(.58, .58, .82, 24), m.weiss, -51.75, 5.72, -3.75, Math.PI / 2); add(new THREE.CylinderGeometry(.12, .12, .92, 12), m.deckel, -51.75, 5.78, -3.75, Math.PI / 2);
  rohr(m.weiss, .13, [-51.5, 4.95, -3.75], [-48.2, 5.46, -3.75], 12); rohr(m.stahl, .07, [-48.2, 5.46, -3.75], [-47.2, 5.58, -3.75], 10);
  for (const z of [-3.62, -3.52, -3.42]) bogen(m.schwarz, .025, [[-51.12, 4, z], [-51.02, 3.4, z + .05], [-51.1, 2.8, z + .1], [-51.2, 2.35, z + .15]], 8);   // Hydraulikschläuche
  const arm = add(new THREE.BoxGeometry(12.6, .62, .62), m.weiss, -44.8, 5.78, -3.75, 0, 0, .03); kiste(m.dunkel, 5, .1, .7, -45.5, 5.3, -3.75);
  // Maschinenraumdeckel mittig direkt hinter dem Steuerhaus: 4,5 m lang, 3 m breit, 20 cm hoch, liegt auf dem leicht geneigten Dach
  add(new THREE.BoxGeometry(4.5, .2, 3), m.deckel, -43.85, 5.19, 0, 0, 0, .036);
  // Einzelheiten nach Fotos. Gruppe liegt auf dem geneigten Dach: y 0 = Dachfläche
  const dg = new THREE.Group(); dg.position.set(-45.4, 5.03, 0); dg.rotation.z = .036; S.add(dg);
  const auf = (g, mat, x, y, z, rx = 0, ry = 0, rz = 0) => add(g, mat, x + 45.4, y, z, rx, ry, rz, dg), platte = (mat, l, h, b, x, y, z) => auf(new THREE.BoxGeometry(l, h, b), mat, x, y + h / 2, z);
  // Haube vorn auf dem Deckel, nach oben schmaler
  platte(m.dunkel, .95, .12, .95, -42.6, .24, -.72);
  auf(new THREE.CylinderGeometry(.66, .92, .3, 4, 1), m.weiss, -42.6, .5, -.72, 0, Math.PI / 4);
  // Notausstieg an der Steuerbordkante des Deckels
  platte(m.dunkel, 1, .1, 1, -44.7, .24, .98); platte(m.stahl, 1.1, .06, 1.1, -44.7, .34, .98); platte(m.gruen, .5, .012, .16, -44.75, .4, 1.12);
  for (const x of [-44.98, -44.42]) platte(m.dunkel, .08, .07, .1, x, .33, .4);   // Scharniere zur Schiffsmitte
  // Zwei Dachluken hinter dem Deckel, gelber Rand
  for (const [x, z, f] of [[-47.7, .4, m.schwarz], [-49.1, 1.35, m.schwarz]]){ platte(m.dunkel, .95, .12, .95, x, 0, z); platte(m.gelb, .92, .03, .92, x, .12, z); platte(f, .82, .03, .82, x, .135, z); platte(m.weiss, .06, .02, .3, x - .3, .165, z); }
  // Lüfterpilze an der Backbordecke des Deckels
  for (const z of [-1.85, -1.2]){ auf(new THREE.CylinderGeometry(.1, .13, .2, 12), m.dunkel, -46.6, .1, z); const h = auf(new THREE.SphereGeometry(.21, 16, 6, 0, 7, 0, 1.57), m.weiss, -46.6, .2, z); h.scale.y = .5; }
  // Kleiner Edelstahlschacht vor dem Beiboot
  platte(m.stahl, .46, 1.55, .44, -41.15, 0, 3.66); platte(m.beton, .7, .05, .66, -41.15, 1.68, 3.66); platte(m.stahl, .5, .03, .48, -41.15, 1.73, 3.66);
  for (const a of [-.18, .18]) for (const b of [-.17, .17]) platte(m.dunkel, .05, .14, .05, -41.15 + a, 1.55, 3.66 + b);
  rohr(m.stahl, .02, [-41.2, 6.93, 3.66], [-41.1, 7.05, 3.66], 5);
  // Schwarze Matten vor der Treppe und am Kran entlang
  platte(m.schwarz, .8, .02, 1.6, -45.8, 0, -2.53); platte(m.schwarz, 3.6, .02, .6, -43.6, 0, -3.03);
  // Treppe zur Steuerhaustür, backbord, mit Geländer auf beiden Seiten
  const tu = [-45.1, 5.1], to = [-41.85, 5.95], tz = -2.2, stufe = f => [tu[0] + (to[0] - tu[0]) * f, tu[1] + (to[1] - tu[1]) * f];
  for (let i = 0; i < 12; i++){ const [x, y] = stufe(i / 11); kiste(i % 2 ? m.dunkel : m.beton, .27, .05, .7, x, y, tz); }
  for (const s of [-1, 1]){
    const z = tz + s * .38, l = f => { const [x, y] = stufe(f); return (h => [x, y + h, z]); };
    rohr(m.stahl, .05, l(-.02)(-.02), l(1.02)(-.02), 6);
    for (const h of [.5, .95]) rohr(m.stahl, .03, l(0)(h), l(1)(h), 6);
    for (const f of [0, .5, 1]) rohr(m.stahl, .035, l(f)(0), l(f)(.95), 6);
  }
  // Tür am Steuerhaus: unten weiß, oben Fenster
  for (const z of [tz - .42, tz + .42]) kiste(m.stahl, .06, 1.95, .07, hx - 2.53, 5.95, z);
  kiste(m.weiss, .08, .78, .78, hx - 2.5, 5.95, tz); kiste(m.weiss, .06, .1, .84, hx - 2.53, 7.8, tz); kiste(m.dunkel, .03, .04, .16, hx - 2.56, 6.55, tz + .26);
  // Beiboot steuerbord, Schornstein, Antennenkuppel, Poller, Flagge
  // Beiboot nach Fotos: u = m ab Heck nach vorn, y = Höhe über Dach, z = m ab Bootsmitte
  const bo = new THREE.Group(); bo.position.set(-.75, 0, 3.6); dg.add(bo);
  const tuchM = {}, tuchFarbe = f => tuchM[f] || (tuchM[f] = zwei(f));   // gleiche Flaggenfarbe nur einmal
  const zwei = f => { const x = M(f); x.side = THREE.DoubleSide; return x; }, mo = zwei(0xb4bbc1), mu = zwei(0x74797d), mi = zwei(0x8f969b), tau = M(0x2f3d39), motor = M(0x161b2b), gruen = M(0x1f7a68), seil = M(0x8a6a42);
  const bb = u => u < 2 ? .78 : .78 * Math.pow(Math.max(0, 1 - Math.pow((u - 2) / 2.6, 2.6)), .55);   // halbe Breite, vorn stumpf gerundet
  const by = { rand: u => .74 + .1 * glatt(2.6, 4.6, u), tau: u => .44 + .13 * glatt(2.6, 4.6, u), boden: u => .13 + .36 * Math.pow(Math.max(0, (u - 2.6) / 2), 2) };
  const us = [...Array(41)].map((_, i) => i < 9 ? i / 4 : 2 + 2.6 * Math.sin((i - 8) / 32 * Math.PI / 2));
  const bahn = (mat, a, b, von = 0, bis = 4.6) => {   // Fläche zwischen zwei Linien, auf beiden Seiten
    const l = [von, ...us.filter(u => u > von && u < bis), bis], pos = [], idx = [];
    for (const s of [1, -1]){ const n = pos.length / 3; for (const u of l) for (const f of [a, b]){ const q = f(u); pos.push(q[0], q[1], s * q[2]); }
      for (let i = 0; i < l.length - 1; i++){ const k = n + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, mat, 0, 0, 0, 0, 0, 0, bo);
  };
  const flaeche = (mat, pkt) => { const g = new THREE.BufferGeometry(), v = []; for (let i = 1; i < pkt.length - 1; i++) v.push(...pkt[0], ...pkt[i], ...pkt[i + 1]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); add(g, mat, 0, 0, 0, 0, 0, 0, bo); };
  const innen = u => Math.max(0, bb(u) - .07), h0 = u => Math.max(u, .24), hb = u => Math.max(u, .16);
  bahn(mo, u => [h0(u), by.rand(u), bb(u)], u => [u, by.tau(u), bb(u) + .02]);
  bahn(mu, u => [u, by.tau(u), bb(u) + .02], u => [hb(u), by.boden(u), bb(u) * .86]);
  bahn(mu, u => [hb(u), by.boden(u), bb(u) * .86], u => [hb(u), by.boden(u), 0]);
  bahn(mo, u => [h0(u), by.rand(u) + .005, bb(u) + .01], u => [Math.min(h0(u), 4.53), by.rand(u) + .005, innen(u)]);
  bahn(mi, u => [Math.min(h0(u), 4.53), by.rand(u), innen(u)], u => [Math.min(h0(u), 4.4), .28 + .2 * glatt(3.4, 4.4, u), innen(u) * .95]);
  bahn(mi, u => [Math.max(u, .1), .28, innen(u) * .95], u => [Math.max(u, .1), .28, 0], 0, 3.7);
  bahn(mi, u => [Math.min(u, 4.5), .56, innen(u)], u => [Math.min(u, 4.5), .56, 0], 3.55);
  // Heck: niedriger Spiegel für den Motor, schräge Bleche an den Ecken
  flaeche(mu, [[0, .44, -.8], [0, .44, .8], [.16, .13, .67], [.16, .13, -.67]]);
  for (const s of [-1, 1]){ flaeche(mo, [[.24, .74, s * .78], [0, .44, s * .8], [0, .44, s * .38], [.24, .74, s * .7]]); flaeche(mi, [[.24, .74, s * .7], [0, .44, s * .38], [.5, .44, s * .6]]); }
  const bk = (mat, l, h, b, u, y, z = 0, rz = 0) => add(new THREE.BoxGeometry(l, h, b), mat, u, y + h / 2, z, 0, 0, rz, bo);
  const br = (mat, r, pkt, seg = 16, k = 7) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt.map(q => new THREE.Vector3(...q))), seg, r, k), mat, 0, 0, 0, 0, 0, 0, bo);
  // Tau als Scheuerleiste rundum
  const tl = us.filter((_, i) => i % 2 === 0).map(u => [u, by.tau(u), bb(u) + .04]); br(tau, .045, [[-.02, .44, .4], ...tl, ...tl.slice(0, -1).reverse().map(q => [q[0], q[1], -q[2]]), [-.02, .44, -.4]], 90, 6);
  // Griffe, Augbolzen, Klampen mit Tau
  for (const s of [-1, 1]){
    for (const [a, b] of [[.35, 1.1], [2.6, 3.25], [3.6, 4.1]]){ const q = (u, h) => [u, by.rand(u) + h, s * (bb(u) - .03)]; br(mo, .022, [q(a, 0), q(a + .06, .1), q((a + b) / 2, .11), q(b - .06, .1), q(b, 0)], 14, 6); }
    add(new THREE.TorusGeometry(.05, .012, 6, 14), mo, 2.4, .81, s * .74, 0, 0, 0, bo);
    for (const u of [.27, 3.42]) { bk(mo, .16, .03, .03, u, by.rand(u) + .04, s * (bb(u) - .05)); bk(gruen, .07, .07, .08, u, by.rand(u) + .01, s * (bb(u) - .05)); }
    bk(m.weiss, 1.25, .11, .012, 1.78, .54, s * .796);   // Leuchtstreifen
  }
  // Kiste vorn mit Deckel, Tauwerk im Bug, Fahrstand mit Lenkrad, Sitzkiste
  bk(mi, .5, .26, 1.3, 2.95, .28); bk(mo, .56, .03, 1.34, 2.95, .54); bk(m.blau, .012, .14, .14, 2.695, .34, .1);
  for (const r of [.1, .16, .22]) add(new THREE.TorusGeometry(r, .032, 6, 18), seil, 3.98, .59, 0, Math.PI / 2, 0, 0, bo);
  const pult = new THREE.Shape(); [[-.2, .28], [.22, .28], [.2, .98], [.08, 1.02], [-.2, .72]].forEach((q, k) => k ? pult.lineTo(...q) : pult.moveTo(...q));
  add(new THREE.ExtrudeGeometry(pult, {depth: .5, bevelEnabled: false}), mo, 1.6, 0, -.25, 0, 0, 0, bo);
  add(new THREE.TorusGeometry(.17, .02, 7, 22), m.schwarz, 1.36, .92, .06, 0, Math.PI / 2, .5, bo);
  add(new THREE.CylinderGeometry(.018, .018, .2, 6), m.schwarz, 1.43, .88, .06, 0, 0, 1.1, bo); bk(m.schwarz, .03, .03, .32, 1.35, .905, .06); bk(m.schwarz, .06, .2, .07, 1.42, .8, -.19, .5);
  bk(mi, .55, .2, 1.1, .82, .28); bk(mo, .5, .05, .5, .85, .48, .1);
  for (const u of [.9, 3.3]) bk(m.dunkel, .08, .16, .9, u, 0);
  // Außenborder, hochgeklappt
  const mg = new THREE.Group(); mg.position.set(-.02, .68, 0); mg.rotation.z = -.9; bo.add(mg);
  const mk = (g, mat, x, y, z, rx = 0, ry = 0, rz = 0) => add(g, mat, x, y, z, rx, ry, rz, mg);
  const haube = new THREE.Shape(); haube.moveTo(-.34, .16); haube.lineTo(.2, .16); haube.lineTo(.23, .42); haube.quadraticCurveTo(.2, .6, .02, .62); haube.lineTo(-.2, .56); haube.quadraticCurveTo(-.36, .5, -.38, .34);
  mk(new THREE.ExtrudeGeometry(haube, {depth: .3, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 3}), motor, 0, 0, -.15);
  for (const s of [-1, 1]){ mk(new THREE.BoxGeometry(.4, .012, .01), mo, -.08, .19, s * .213); mk(new THREE.BoxGeometry(.24, .06, .01), m.blau, .06, .4, s * .213, 0, 0, -.12); mk(new THREE.BoxGeometry(.22, .03, .012), m.weiss, .06, .4, s * .214, 0, 0, -.12); }
  mk(new THREE.BoxGeometry(.44, .16, .3), m.schwarz, -.06, .05, 0); mk(new THREE.BoxGeometry(.2, .62, .13), m.schwarz, -.08, -.3, 0); mk(new THREE.BoxGeometry(.42, .025, .22), m.schwarz, -.16, -.42, 0);
  mk(new THREE.CylinderGeometry(.065, .04, .42, 10), m.schwarz, -.1, -.58, 0, 0, 0, Math.PI / 2); mk(new THREE.CylinderGeometry(.14, .14, .05, 14), m.schwarz, -.33, -.58, 0, 0, 0, Math.PI / 2);
  bk(m.schwarz, .16, .36, .26, -.07, .3);
  // Floß hinter dem Beiboot: 3 m lang, 1,9 m breit, 50 cm hoch; zwei runde Schwimmkörper, Platte aus Tränenblech
  for (const z of [2.28, 3.72]) rohr(m.stahl, .23, [-50, 5.094, z], [-47, 5.202, z], 18);
  add(new THREE.BoxGeometry(3, .04, 1.9), m.deckel, -48.5, 5.398, 3, 0, 0, .036);
  const blech = document.createElement('canvas'); blech.width = 704; blech.height = 442; const bl = blech.getContext('2d'); bl.fillStyle = '#b9bfc4'; bl.fillRect(0, 0, 704, 442); bl.lineCap = 'round'; bl.lineWidth = 7;
  for (let i = 0; i < 22; i++) for (let j = 0; j < 14; j++){ const x = 16 + i * 32, y = 16 + j * 31.6, d = (i + j) % 2 ? 9 : -9; for (const [f, v] of [['#7d858c', 2], ['#eef1f3', 0]]){ bl.strokeStyle = f; bl.beginPath(); bl.moveTo(x - 9 + v, y - d + v); bl.lineTo(x + 9 + v, y + d + v); bl.stroke(); } }
  const bt = new THREE.CanvasTexture(blech); bt.encoding = THREE.sRGBEncoding; bt.anisotropy = 8;
  const bp = new THREE.PlaneGeometry(2.96, 1.86); bp.rotateX(-Math.PI / 2); add(bp, new THREE.MeshStandardMaterial({roughness: .5, map: bt}), -48.5, 5.423, 3, 0, 0, .036);
  add(new THREE.CylinderGeometry(.62, .7, 1.7, 16), m.weiss, -52.2, 3.2, 3.5);
  const ab = new THREE.CatmullRomCurve3([[-52.2, 3.8, 3.5], [-52.2, 4.5, 3.5], [-52.42, 5.08, 3.5], [-52.95, 5.42, 3.5], [-53.45, 5.5, 3.5]].map(q => new THREE.Vector3(...q)));   // Auspuff mit schwarzer Öffnung nach achtern
  // Rohrende schräg abgeschnitten: oben länger als unten
  const SCHNITT = .62, rg = new THREE.TubeGeometry(ab, 26, .38, 20), rp = rg.attributes.position, et = ab.getTangent(1);
  for (let i = 12; i <= 26; i++){ const mitte = ab.getPointAt(i / 26), w = glatt(12, 26, i) * SCHNITT; for (let k = 0; k <= 20; k++){ const n = i * 21 + k, h = (rp.getY(n) - mitte.y) * w; rp.setXYZ(n, rp.getX(n) + et.x * h, rp.getY(n) + et.y * h, rp.getZ(n)); } }
  rg.computeVertexNormals(); add(rg, m.rost);
  for (const [g, f, v] of [[new THREE.CircleGeometry(.33, 24), m.schwarz, .012], [new THREE.RingGeometry(.32, .385, 24), m.rost, .014]]){ const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getY(i) * SCHNITT); g.computeVertexNormals(); const o = add(g, f, ...ab.getPoint(1).addScaledVector(ab.getTangent(1), v).toArray()); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ab.getTangent(1)); }
  // ----- Heck unten, nach Fotos -----
  const RY = 3.34;   // Höhe der Kästen = Oberkante Schanzkleid
  const kasten = (z0, z1, k0, k1, kappen) => {   // Kasten am Heckspiegel, grauer Deckel, Klappe mit schwarzer Front
    const b = z1 - z0, zm = (z0 + z1) / 2, kb = k1 - k0, km = (k0 + k1) / 2;
    kiste(m.weiss, 1.15, RY - 2.33, b, -54.32, 2.3, zm); kiste(m.beton, 1.17, .03, b + .02, -54.32, RY - .03, zm);
    kiste(m.beton, 1.04, .06, kb, -54.24, RY, km); kiste(m.schwarz, .03, .5, kb, -53.725, RY - .47, km);
    for (const z of [k0 + .08, k1 - .08]) kiste(m.dunkel, .2, .05, .04, -54.66, RY + .06, z);
    for (const z of kappen) add(new THREE.CylinderGeometry(.085, .085, .06, 14), m.stahl, -54.3, RY + .03, z);
  };
  kasten(.55, 3, 1.35, 2.25, [.95, 2.62]); kasten(-3, -1.35, -2.45, -1.6, [-2.72]);
  for (const s of [-1, 1]){   // Ecken mit Pollern
    const e = new THREE.Shape(); [[-54.93, 3], [-54.93, 4.9], [-53, 5.02], [-53, 4.55], [-53.75, 3]].forEach((q, k) => k ? e.lineTo(q[0], -s * q[1]) : e.moveTo(q[0], -s * q[1]));
    const g = new THREE.ExtrudeGeometry(e, {depth: RY - 2.3, bevelEnabled: false}); g.rotateX(-Math.PI / 2); add(g, m.weiss, 0, 2.3, 0);
    const d = new THREE.ShapeGeometry(e); d.rotateX(-Math.PI / 2); add(d, m.beton, 0, RY + .012, 0);
    for (const [x, z] of [[-54.45, 3.45], [-53.7, 4.25]]){
      add(new THREE.CylinderGeometry(.18, .18, .56, 18), m.stahl, x, RY + .28, s * z); add(new THREE.CylinderGeometry(.2, .2, .05, 18), m.weiss, x, RY + .58, s * z);
      for (const h of [.2, .36]) rohr(m.stahl, .022, [x - .2, RY + h, s * (z + .2)], [x + .2, RY + h, s * (z - .2)], 6);
    }
  }
  // Heckankerwinde zwischen den Kästen
  kiste(m.beton, 1, .75, .3, -53.95, 2.35, .22); kiste(m.gelb, .16, .012, .14, -53.85, 3.1, .22);
  for (const [r, z, b] of [[.42, -.3, .34], [.3, -.82, .22]]){ add(new THREE.CylinderGeometry(r * .82, r * .82, b, 18), m.dunkel, -54, 2.85, z, Math.PI / 2); for (const k of [-1, 1]) add(new THREE.CylinderGeometry(r, r, .03, 20), m.rost, -54, 2.85, z + k * b / 2, Math.PI / 2); }
  rohr(m.stahl, .05, [-54, 2.85, -1.1], [-54, 2.85, .2]); add(new THREE.CylinderGeometry(.16, .16, .55, 14), m.orange, -53.3, 2.85, 0, 0, 0, .5); kiste(m.orange, .2, .2, .22, -53.2, 2.5, .05);
  add(new THREE.CylinderGeometry(.13, .13, .34, 14), m.pumpe, -54.45, 2.95, -.85, Math.PI / 2);
  // Treppe vom Dach aufs Achterdeck, an der Rückwand entlang: oben backbord, unten Mitte
  for (let i = 0; i < 10; i++) kiste(m.dunkel, .66, .04, .24, -51.42, 2.5 + i * .23, .05 - i * .27);
  for (const x of [-51.76, -51.08]) rohr(m.stahl, .045, [x, 2.32, .22], [x, 4.66, -2.55], 6);
  for (const h of [.5, .95]) rohr(m.stahl, .025, [-51.78, 2.45 + h, .1], [-51.78, 4.62 + h, -2.45], 6);
  for (const f of [0, .5, 1]) rohr(m.stahl, .03, [-51.78, 2.45 + 2.17 * f, .1 - 2.55 * f], [-51.78, 3.4 + 2.17 * f, .1 - 2.55 * f], 6);
  // Antennenkuppel auf Vierkantpfosten, flacher Querbalken
  kiste(m.beton, .13, 2.75, .13, -54.7, 2.3, -.5); kiste(m.beton, .16, .05, 8, -54.7, 5, -.2); kiste(m.beton, .34, .06, .34, -54.7, 5.05, -.5);
  add(new THREE.CylinderGeometry(.42, .27, .16, 24), m.weiss, -54.7, 5.19, -.5); add(new THREE.CylinderGeometry(.41, .42, .42, 24), m.weiss, -54.7, 5.48, -.5); add(new THREE.SphereGeometry(.41, 24, 10, 0, 6.2832, 0, 1.5708), m.weiss, -54.7, 5.69, -.5);
  // Flagge am Dachrand
  // Stoff weht nach achtern, hängt etwas durch und wirft Falten; Normalen über die ganze Fläche, damit die Falten weich schattiert sind
  rohr(m.stahl, .032, [-50.85, 4.8, -.1], [-52.3, 7.8, -.1], 8); add(new THREE.SphereGeometry(.06, 12, 8), m.rost, -52.32, 7.84, -.1);
  const fu = 36, fv = 18, fp = [], fi = [[], [], []];
  for (let j = 0; j <= fv; j++) for (let i = 0; i <= fu; i++){
    const u = i / fu, v = j / fv, f = .965 - v * .3, welle = u * 10.5 - v * 2.2, w = Math.pow(u, .75);
    fp.push(-50.85 - 1.45 * f - 1.3 * u + .1 * w * Math.cos(welle) - .12 * u * v, 4.8 + 3 * f - .42 * Math.pow(u, 1.35) + .05 * w * Math.sin(welle * .8 + 1) + .08 * u * v, -.1 + .17 * w * Math.sin(welle) + .06 * u * Math.sin(v * 5 + u * 4));
    if (i < fu && j < fv){ const k = j * (fu + 1) + i, n = k + fu + 1; fi[Math.floor(j / 6)].push(k, n, k + 1, k + 1, n, n + 1); }
  }
  const ganz = new THREE.BufferGeometry(); ganz.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); ganz.setIndex(fi.flat()); ganz.computeVertexNormals();
  [0x22242a, 0xd0202c, 0xf5c400].forEach((f, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', ganz.attributes.position); g.setAttribute('normal', ganz.attributes.normal); g.setIndex(fi[k]); add(g, zwei(f)); });

  // ----- Vorschiff, nach Fotos -----
  const VD = 2.45, HD = 3.62, hausForm = r => { const f = new THREE.Shape(), a = 41 + r, b = 49 - r, q = 4 - r; f.moveTo(a, -q); f.lineTo(b - .7, -q); f.quadraticCurveTo(b, -q, b, -q + .7); f.lineTo(b, q - .7); f.quadraticCurveTo(b, q, b - .7, q); f.lineTo(a, q); return f; };
  const hg = new THREE.ExtrudeGeometry(hausForm(0), {depth: HD - VD, bevelEnabled: false, curveSegments: 8}); hg.rotateX(-Math.PI / 2); add(hg, m.weiss, 0, VD, 0);
  const hd = new THREE.ShapeGeometry(hausForm(.07), 8); hd.rotateX(-Math.PI / 2); add(hd, m.dachblau, 0, HD + .012, 0);
  const grau = M(0x7d8b94), rand = zwei(0xf0f2f4);
  // Dach: zwei Luken, Füllstutzen, Notausstieg an Steuerbord, Schiebeluken über den Türen
  for (const z of [-1.15, .75]){ kiste(m.stahl, 1, .1, 1.05, 45.1, HD, z); kiste(m.weiss, .88, .03, .93, 45.1, HD + .1, z); kiste(m.schwarz, .8, .03, .85, 45.1, HD + .115, z); }
  for (const z of [-.28, .28]) add(new THREE.CylinderGeometry(.1, .1, .08, 14), m.stahl, 47.4, HD + .05, z);
  kiste(m.stahl, 1.15, .1, 1.3, 43.9, HD + .02, 3.4); kiste(m.gruen, .16, .01, .5, 44.2, HD + .12, 3.4);
  kiste(m.beton, 1.2, .09, 1.5, 45.25, HD + .02, 3.35); kiste(m.beton, 1.25, .09, 1.6, 45.5, HD + .02, -3.3);
  // Seiten: Fenster, Türen, Lüftungsgitter
  const gitter = (x, y, z, b, h, quer) => { kiste(m.dunkel, quer ? .05 : b, h, quer ? b : .05, x, y, z); for (let k = 0; k < 6; k++) kiste(m.stahl, quer ? .08 : b - .12, .03, quer ? b - .12 : .08, x, y + .08 + k * (h - .12) / 6, z); };
  const fenster = (x, z) => { kiste(m.stahl, 1.12, .62, .04, x, 2.72, z); kiste(m.glas, 1, .5, .06, x, 2.78, z); };
  const tuer = (x, s, b = .72) => { kiste(m.stahl, b, 1.06, .03, x, 2.5, s * 4); kiste(m.weiss, b - .06, 1, .05, x, 2.53, s * 4); kiste(m.dunkel, .14, .03, .05, x + .22, 3, s * 4.04); };
  fenster(42.1, 4); fenster(47, 4); gitter(43.9, 2.56, 4.01, .7, .95); tuer(45.2, 1);
  fenster(47, -4); fenster(42.2, -4); tuer(45.7, -1); tuer(44.6, -1);
  // Vorderwand: zwei Lüftungsgitter, Kasten der Löschanlage, Vierkantpfosten mit schwarzer Kappe
  gitter(49.02, 2.65, 1.35, .7, .9, true); gitter(49.02, 2.65, -1.75, .7, .9, true); kiste(m.dunkel, .1, .24, .24, 49.05, 2.5, -1.5); kiste(m.rot, .11, .08, .14, 49.05, 2.54, -1.5);
  kiste(m.beton, .2, 2.4, .26, 49.14, VD, 2.35); kiste(m.schwarz, .26, .07, .32, 49.14, 4.85, 2.35);
  // Rückwand: Waschbecken mit Notdusche und Schlauch, Horn, Mannloch, Taukörbe, Handrad, Rohre an den Ecken
  add(new THREE.CylinderGeometry(.24, .14, .16, 18), m.weiss, 40.76, 3.42, -1.75); rohr(m.stahl, .025, [40.9, 3.5, -1.75], [40.9, 3.72, -1.75], 6);
  bogen(m.stahl, .028, [[40.86, 2.2, -2.1], [40.86, 4.3, -2.1], [40.84, 4.75, -2.1], [40.7, 4.82, -2.05], [40.25, 4.82, -1.9], [40.18, 4.7, -1.88]], 24); add(new THREE.CylinderGeometry(.03, .15, .1, 16), m.dunkel, 40.17, 4.64, -1.88);
  add(new THREE.TorusGeometry(.2, .02, 6, 18), m.rot, 40.9, 2.98, -1.4, 0, Math.PI / 2, 0); add(new THREE.TorusGeometry(.15, .02, 6, 18), m.rot, 40.88, 2.96, -1.42, 0, Math.PI / 2, 0);
  rohr(m.stahl, .025, [40.88, 2.2, -.75], [40.88, 3.78, -.75], 6); add(new THREE.CylinderGeometry(.05, .13, .26, 14), m.beton, 40.75, 3.82, -.75, 0, 0, -Math.PI / 2);
  add(new THREE.CylinderGeometry(.34, .34, .62, 22), m.stahl, 40.4, 2.48, .15); add(new THREE.CylinderGeometry(.37, .37, .05, 22), m.stahl, 40.4, 2.8, .15); add(new THREE.CylinderGeometry(.25, .25, .1, 18), m.beton, 40.4, 2.87, .15);
  for (let k = 0; k < 6; k++) kiste(m.dunkel, .04, .12, .04, 40.4 + .29 * Math.cos(k * 1.047), 2.84, .15 + .29 * Math.sin(k * 1.047));
  for (const [x, z, r, f] of [[39.75, 1.35, .62, 0], [39.65, -3.15, .68, 1]]){
    add(new THREE.TorusGeometry(r, .03, 7, 28), m.stahl, x, 2.78, z, Math.PI / 2); for (let k = 0; k < 6; k++){ const c1 = Math.cos(k * 1.047), s1 = Math.sin(k * 1.047); rohr(m.stahl, .02, [x + r * .8 * c1, 2.18, z + r * .8 * s1], [x + r * c1, 2.78, z + r * s1], 5); }
    for (const [h, q] of [[2.3, .8], [2.42, .84], [2.54, .88]]) add(new THREE.TorusGeometry(r * q - .1, .1, 7, 24), tau, x, h, z, Math.PI / 2);
    if (f) kiste(m.rettung, .75, .22, .8, x + .1, 2.6, z + .1);
  }
  add(new THREE.TorusGeometry(.15, .02, 7, 20), m.blau, 40.62, 2.62, -3.6, Math.PI / 2); rohr(m.dunkel, .03, [40.62, 2.18, -3.6], [40.62, 2.62, -3.6], 6);
  for (const a of [0, 1.571]) kiste(m.blau, .29, .02, .025, 40.62, 2.61, -3.6, a);
  for (const z of [-3.97, 3.97]) rohr(m.stahl, .05, [40.96, 2.2, z], [40.96, 3.55, z], 8);
  // Je vier Poller an beiden Seiten, weiße Deckel, mit Querstiften
  for (const s of [-1, 1]) for (const x of [41.3, 42, 43.1, 43.8]){
    const z = s * (halb(x, 2.5) - .32); add(new THREE.CylinderGeometry(.19, .19, .72, 18), m.stahl, x, VD + .36, z); add(new THREE.CylinderGeometry(.205, .205, .04, 18), m.weiss, x, VD + .74, z);
    for (const h of [.3, .5]) rohr(m.stahl, .02, [x, VD + h, z - .26], [x, VD + h, z + .26], 6);
  }
  // Schanzkleid innen weiß mit schrägen Stützen, schwarzer Handlauf
  const PX = 52.3, kl = [SPITZ, 36, 37.5, 39, 40.5, 42, 43, 44.2, 45, 46, 47, 48, 49, 49.8, 50.6, 51.3, 51.9, PX];
  for (const s of [-1, 1]){
    const pos = [], idx = []; kl.forEach((x, k) => { const z = s * (halb(x, oben(x)) - .09); pos.push(x, x < 40.6 ? 2.17 : VD, s * (halb(x, VD) - .09), x, oben(x), z); if (k){ const n = k * 2; idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, rand);
    for (const x of [46.2, 47.6, 49, 50.3, 51.4]){ const z = s * (halb(x, 2.8) - .16), h = oben(x) - VD - .03; if (h > .1) add(new THREE.BoxGeometry(.1, h, .16), m.weiss, x, VD + h / 2, z, s * .18); }
    // Suchscheinwerfer auf dem Schanzkleid
    const sx = 49.6, sz = s * (halb(sx, 3.1) - .22), sy = oben(sx); rohr(m.stahl, .03, [sx, VD, sz], [sx, sy + .2, sz], 6); kiste(m.weiss, .24, .22, .24, sx, sy + .18, sz);
    add(new THREE.CylinderGeometry(.23, .23, .4, 8), m.weiss, sx + .02, sy + .6, sz, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.18, .18, .02, 16), m.glas, sx + .23, sy + .6, sz, 0, 0, Math.PI / 2);
  }
  const hl = [...kl, 53, 53.6, 54.1, 54.5, 54.75, 54.9, 54.97].map(x => [x, oben(x) + .01, Math.max(.05, halb(x, oben(x)) - .03)]);   // Handlauf in einem Stück um die Spitze
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...hl, [55, oben(55) + .01, 0], ...hl.slice().reverse().map(q => [q[0], q[1], -q[2]])].map(q => new THREE.Vector3(...q)), false, 'centripetal'), 120, .055, 7), m.schwarz);
  // Back: graue Plattform bis zur Spitze, weiße Querwand, Edelstahlkasten in der Mitte und Lampe
  { const px = [PX, 52.8, 53.3, 53.8, 54.2, 54.5, 54.75, 54.9, 54.97, 55], pos = [], idx = []; px.forEach((x, k) => { const z = Math.max(0, halb(x, oben(x)) - .06), y = oben(x) - .03; pos.push(x, y, -z, x, y, z); if (k){ const n = k * 2; idx.push(n - 2, n - 1, n, n - 1, n + 1, n); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, zwei(0x8d9094)); }
  const PZ = halb(PX, 3), PY = oben(PX); kiste(m.weiss, .06, PY - VD - .03, 2 * PZ - .16, PX, VD, 0); rohr(m.schwarz, .05, [PX - .02, PY, -PZ + .08], [PX - .02, PY, PZ - .08], 7);
  kiste(m.stahl, 1.3, PY - VD - .25, .75, 52.75, VD + .32, 0);
  kiste(m.weiss, .3, .16, .16, 53.7, oben(53.7), 0); add(new THREE.CylinderGeometry(.05, .05, .16, 12), m.weiss, 53.8, oben(53.7) + .24, 0);
  // Ankerwinde quer: Getriebe, orangefarbener Motor, Trommeln, Spillköpfe weiß mit roter Mitte, rote Hebel
  const wx = 51, wy = VD + .5, rad = (mat, r, b, z, seg = 22, r2 = r) => add(new THREE.CylinderGeometry(r, r2, b, seg), mat, wx, wy, z, Math.PI / 2);
  const ge = new THREE.Shape(); [[-.75, 0], [.5, 0], [.5, .86], [-.35, .94], [-.75, .5]].forEach((q, k) => k ? ge.lineTo(...q) : ge.moveTo(...q)); add(new THREE.ExtrudeGeometry(ge, {depth: .32, bevelEnabled: false}), grau, wx, VD, -.92); kiste(m.gelb, .1, .1, .01, wx - .1, VD + .7, -.59);
  add(new THREE.CylinderGeometry(.19, .19, .62, 18), m.orange, wx - .62, VD + .32, -.2, Math.PI / 2); kiste(m.orange, .2, .2, .2, wx - .85, VD + .3, -.38);
  rohr(m.stahl, .06, [wx, wy, -1.95], [wx, wy, 1.95], 10);
  for (const z of [-1.3, .3, 1]){ rad(m.dunkel, .3, .36, z); for (const d of [-.2, .2]) rad(grau, .42, .035, z + d, 26); add(new THREE.TorusGeometry(.43, .022, 6, 22, 3.2), m.rot, wx, wy, z + .26); }
  for (const z of [-1.62, -.98, .66, 1.36]) kiste(grau, .5, .75, .06, wx, VD, z);
  for (const s of [-1, 1]){ rad(m.schwarz, s < 0 ? .27 : .19, .3, s * 1.62, 20, s < 0 ? .19 : .27); add(new THREE.CylinderGeometry(s > 0 ? .28 : .18, s > 0 ? .18 : .28, .1, 24), m.weiss, wx, wy, s * 1.82, Math.PI / 2); rad(m.rot, .08, .03, s * 1.885, 16); }
  for (const z of [-1.55, -.35, .62, 1.3]){ rohr(grau, .022, [wx - .25, VD, z], [wx - .25, VD + 1.15, z], 6); for (const d of [-1, 1]) bogen(m.rot, .022, [[wx - .25, VD + 1.15, z], [wx - .25 + d * .16, VD + 1.18, z], [wx - .25 + d * .22, VD + 1.2, z], [wx - .25 + d * .24, VD + 1.36, z]], 8); }
  // Mast: achtkantig auf Fuß, Querbalken mit Kameras, Radar, Strahler
  const mx = 49.75; add(new THREE.CylinderGeometry(.2, .22, .55, 8), m.beton, mx, VD + .27, 0); add(new THREE.CylinderGeometry(.3, .3, .06, 8), m.stahl, mx, VD + .56, 0);
  add(new THREE.CylinderGeometry(.13, .15, 5.6, 8), m.stahl, mx, 5.75, 0); add(new THREE.CylinderGeometry(.165, .165, .1, 8), m.dunkel, mx, 7, 0);
  kiste(m.beton, .16, .16, 8.4, mx, 8.42, 0); kiste(m.weiss, .32, .42, .4, mx, 8.35, 0); add(new THREE.CylinderGeometry(.15, .17, .28, 14), m.weiss, mx, 8.92, 0); kiste(m.weiss, .16, .12, 2.1, mx, 9.08, 0);
  for (const s of [-1, 1]){ rohr(m.dunkel, .03, [mx, 8.55, s * 3.5], [mx, 8.82, s * 3.5], 6); add(new THREE.BoxGeometry(.5, .18, .2), m.weiss, mx + .03, 8.92, s * 3.5, 0, 0, -.12); }
  add(new THREE.BoxGeometry(.08, .24, .34), m.dunkel, mx - .2, 8.26, .5, 0, 0, .4); for (const y of [8.2, 8.62]) add(new THREE.CylinderGeometry(.07, .07, .14, 12), m.dunkel, mx + .24, y, 0);
  // Vier Flaggen am Querbalken: hängen am Stock mit Kugel und wehen nach achtern
  [[-3.95, [0xf1f1ee, 0xd0202c, 0x1c4fa8], [.5, .6]], [-2.35, [0xd0202c, 0xf1f1ee, 0x24304a], [.55, .88]], [2.1, [0xf26a10], [], 1], [3.95, [0xf1f1ee, 0xd0202c, 0xf1f1ee, 0xd0202c, 0xf1f1ee], [.3, .4, .6, .7], 0, [.25, .75]]].forEach(([z, farben, grenzen, wimpel, stueck], n) => {   // wimpel: läuft dreieckig spitz zu; stueck: Streifen nur in diesem Teil der Länge
    const nu = 20, nv = 10, pp = [], ii = farben.map(() => []);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++){ const u = i / nu, v0 = j / nv, v = wimpel ? .5 + (v0 - .5) * (1 - u) : v0, w = Math.pow(u, .7), a = u * 8.5 - v * 1.6 + n * 1.3; pp.push(mx - .03 - (wimpel ? 1.35 : 1.05) * u + .06 * w * Math.cos(a), 8.36 - .78 * v - .3 * Math.pow(u, 1.4) + .1 * u * v, z + .12 * w * Math.sin(a));
      if (i < nu && j < nv){ const k = j * (nu + 1) + i, q = k + nu + 1, f = stueck && (u < stueck[0] || u >= stueck[1]) ? 0 : grenzen.filter(g => (j + .5) / nv > g).length; ii[f].push(k, q, k + 1, k + 1, q, q + 1); } }
    const alle = new THREE.BufferGeometry(); alle.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); alle.setIndex(ii.flat()); alle.computeVertexNormals();
    farben.forEach((f, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', alle.attributes.position); g.setAttribute('normal', alle.attributes.normal); g.setIndex(ii[k]); add(g, tuchFarbe(f)); });
    rohr(m.weiss, .012, [mx - .03, 8.42, z], [mx - .03, 7.52, z], 5); add(new THREE.SphereGeometry(.045, 10, 7), m.schwarz, mx - .03, 7.5, z);
  });

  // ----- Nach Fotos vom 26.12.2026 ergänzt -----
  {
    const weiss2 = zwei(0xf4f6f8), dach2 = zwei(0x5f7f9e), OX = [-37.2, -51], oz = x => 5.5 - .9 * (OX[0] - x) / 13.8;   // oz = Außenkante des überstehenden Dachs
    const vier = (mat, ...p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([p[0], p[1], p[2], p[0], p[2], p[3]].flat(), 3)); g.computeVertexNormals(); add(g, mat); };
    const oberK = x => x > -41 ? 6.1 : 6.1 - 1.05 * (-41 - x) / 10, dachY = x => 5.03 + (x + 45.4) * .036;
    for (const s of [-1, 1]){
      kiste(m.weiss, 3.4, 3.1, 1.08, -38.9, 2.2, s * 4.96); kiste(m.glas, .8, .65, .05, -39.2, 3.5, s * 5.5);   // vorderer Teil der Wohnung geht bis zur Bordwand
      for (const [a, b] of [[OX[0], -41], [-41, OX[1]]]) vier(weiss2, [a, dachY(a) - .3, s * oz(a)], [b, dachY(b) - .3, s * oz(b)], [b, oberK(b), s * oz(b)], [a, oberK(a), s * oz(a)]);
      vier(dach2, [OX[0], dachY(OX[0]), s * 4], [OX[1], dachY(OX[1]), s * 4], [OX[1], dachY(OX[1]), s * oz(OX[1])], [OX[0], dachY(OX[0]), s * oz(OX[0])]);
      rohr(m.stahl, .035, [OX[0], 6.11, s * oz(OX[0])], [-41, 6.11, s * oz(-41)], 6); rohr(m.stahl, .035, [-41, 6.11, s * oz(-41)], [OX[1], 5.06, s * oz(OX[1])], 6);
      // Doppelpoller mit weißen Deckeln, Schlauchhaspel mit blauem Rad, Rettungsringe
      for (const x of [-32, -18, -4, 10, 24, 37]) for (const d of [-.32, .32]) add(new THREE.CylinderGeometry(.185, .185, .03, 12), m.weiss, x + d, 2.82, s * 5.35);
      kiste(m.hell, .6, .75, .4, -27.2, 2.2, s * 5.3); add(new THREE.TorusGeometry(.42, .035, 6, 24), m.blau, -26.8, 2.95, s * 4.98); for (const a of [0, 1.047, 2.094]) add(new THREE.BoxGeometry(.8, .05, .03), m.blau, -26.8, 2.95, s * 4.98, 0, 0, a);
    }
    vier(weiss2, [OX[0], 5, -5.5], [OX[0], 5, 5.5], [OX[0], 6.1, 5.5], [OX[0], 6.1, -5.5]); rohr(m.stahl, .035, [OX[0], 6.11, -5.5], [OX[0], 6.11, 5.5], 6);
    for (const [x, z] of [[-7.6, -4.98], [-9, 4.98], [6, 4.98], [-37.9, -5.6]]) add(new THREE.TorusGeometry(.3, .075, 8, 22), m.rettung, x, 3, z);
    kiste(m.blau, 1.5, .05, 1, hx - 1.3, 8.19, 2.7); kiste(m.beton, .8, .06, .8, hx + .6, 8.17, 0);   // Solarplatte und Luke auf dem Steuerhaus
    // Lüfter an Backbord: Rohrbogen und Haube mit blauer Plane
    bogen(m.stahl, .2, [[-11.6, 2.2, -5.25], [-11.6, 3.3, -5.25], [-11.4, 3.6, -5.25], [-10.9, 3.65, -5.25]], 14); add(new THREE.CylinderGeometry(.3, .33, 1.2, 14), m.blau, -12.5, 2.85, -5.25);
    // Überstiege über den Rohrkasten: Gitterrost, Treppe nach Steuerbord, trapezförmiges Geländer
    for (const x of [-24.5, -4.3, 27]){
      kiste(m.dunkel, .8, .06, 2.2, x, 3.3, .85);
      for (const d of [-.4, .4]){
        rohr(m.stahl, .05, [x + d, 3.3, 1.95], [x + d, 2.2, 3], 6); rohr(m.stahl, .05, [x + d, 3.3, -.25], [x + d, 2.2, -.45], 6);
        const g = [[x + d, 3.35, -.9], [x + d, 4.35, -.2], [x + d, 4.35, 1.9], [x + d, 3.35, 2.9]]; for (let k = 0; k < 3; k++) rohr(m.stahl, .03, g[k], g[k + 1], 6);
        rohr(m.stahl, .03, g[0], g[3], 6); rohr(m.stahl, .025, [x + d, 3.85, -.55], [x + d, 3.85, 2.4], 6); for (const z of [-.2, 1.9]) rohr(m.stahl, .03, [x + d, 3.3, z], [x + d, 4.35, z], 6);
      }
      for (let k = 1; k < 4; k++) kiste(m.dunkel, .8, .04, .22, x, 3.3 - k * .28, 1.95 + k * .26);
    }
    // Taukörbe, Fass und Lampen auf dem Rohrkasten
    for (const [x, y, z, f] of [[-25.9, 2.2, -3.7, m.blau], [-25.9, 2.2, 3.2, m.blau], [-26.3, 3.25, .5, seil], [6.6, 2.2, -3.4, m.gruen]]){
      add(new THREE.TorusGeometry(.62, .025, 6, 26), m.stahl, x, y + .6, z, Math.PI / 2); for (let k = 0; k < 6; k++) rohr(m.stahl, .018, [x + .5 * Math.cos(k * 1.047), y, z + .5 * Math.sin(k * 1.047)], [x + .62 * Math.cos(k * 1.047), y + .6, z + .62 * Math.sin(k * 1.047)], 5);
      for (const [h, r] of [[.1, .42], [.2, .38], [.3, .43]]) add(new THREE.TorusGeometry(r, .09, 6, 20), f, x, y + h, z, Math.PI / 2);
    }
    add(new THREE.CylinderGeometry(.3, .3, .95, 16), m.dunkel, -25.7, 2.65, -2.5);
    for (const x of [-28.8, -17.5, -9.5, 7.5, 18.5, 30]){ bogen(m.stahl, .035, [[x, 3.2, 1.3], [x, 4, 1.3], [x, 4.15, 1.15], [x, 4.15, .7]], 10); kiste(m.hell, 1.3, .1, .22, x, 4.03, .65); }
  }

  // ----- Schriftzüge -----
  const schrift = (text, farbe, b, h) => { const k = document.createElement('canvas'); k.width = 1024; k.height = 1024 * h / b; const g = k.getContext('2d'); g.fillStyle = farbe; g.textAlign = 'center'; g.textBaseline = 'middle'; let p = k.height * .98; do { g.font = 'bold ' + p + 'px Arial, Helvetica, sans-serif'; p -= 2; } while (g.measureText(text).width > 1000 && p > 8); g.fillText(text, 512, k.height * .54);
    const t = new THREE.CanvasTexture(k); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({roughness: .5, map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -4})); };
  if (name){
    const o = schrift(name.toUpperCase(), '#15171b', 4.6, .72); o.position.set(-55.06, 2.96, 0); o.rotation.y = -Math.PI / 2; S.add(o);
    for (const s of [-1, 1]){   // Name am Bug: folgt der Rundung des Rumpfs und dem Anstieg der weißen Fläche
      const p = schrift(name.toUpperCase(), '#15171b', 3.2, .46), g = new THREE.PlaneGeometry(3.2, .46, 32, 4), q = g.attributes.position, mitte = x => (blauH(x) + dick(x) + oben(x)) / 2;
      const ort = l => { let x = 49.6; const n = 20, d = l / n; for (let k = 0; k < n; k++){ const dz = (halb(x + .05, mitte(x)) - halb(x - .05, mitte(x))) / .1; x += d / Math.hypot(1, dz); } return x; };   // l = Meter auf der Bordwand entlang
      for (let k = 0; k < q.count; k++){ const x = ort(s * q.getX(k)), y = mitte(x) + q.getY(k); q.setXYZ(k, x, y, s * (halb(x, y) + .04)); }
      g.computeVertexNormals(); p.geometry = g; S.add(p);
    }
  }
  if (name) for (const s of [-1, 1]){   // Name vorn am Beiboot
    const v = 3.43, h = 4.15, q = schrift(name.toUpperCase(), '#15171b', .85, .17); q.position.set((v + h) / 2, (by.rand(3.8) + by.tau(3.8)) / 2 + .02, s * ((bb(v) + bb(h)) / 2 + .055)); q.rotation.y = (s > 0 ? 0 : Math.PI) + s * Math.atan2(bb(v) - bb(h), h - v); bo.add(q);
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
// Himmel als Lichtquelle: einmal berechnet, davon bekommen Lack, Stahl und Scheiben ihre Spiegelung
function baueHimmelslicht(THREE, maler){
  const welt = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 24);
  const kugel = new THREE.Mesh(g, new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 r; void main(){ r = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 r; void main(){ vec3 d = normalize(r); float h = d.y;
      vec3 oben = mix(vec3(0.80, 0.84, 0.86), vec3(0.40, 0.48, 0.58), pow(clamp(h, 0.0, 1.0), 0.55));
      vec3 unten = mix(vec3(0.30, 0.36, 0.36), vec3(0.10, 0.15, 0.16), clamp(-h * 2.0, 0.0, 1.0));
      vec3 f = mix(unten, oben, smoothstep(-0.03, 0.03, h));
      gl_FragColor = vec4(f, 1.0);
      #include <encodings_fragment>
      }`}));
  welt.add(kugel);
  const P = new THREE.PMREMGenerator(maler), bild = P.fromScene(welt, 0, 0.1, 100).texture;
  P.dispose(); g.dispose(); kugel.material.dispose(); return bild;
}
// Wasser direkt ums Schiff: kleine Flusswellen, darin spiegeln sich Schiff und Himmel. Nach außen läuft es weich aus.
// staerke: 1 = normal; mit eingeschalteter Sohle sehr klein, damit die Tiefenfarben ablesbar bleiben.
function baueWasser(THREE){
  const R = 26, g = new THREE.PlaneGeometry(110 + 2 * R, 11.4 + 2 * R); g.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: {derivatives: true},
    uniforms: {spiegel: {value: null}, aufl: {value: new THREE.Vector2(1, 1)}, auge: {value: new THREE.Vector3(0, 50, 0)}, sonne: {value: new THREE.Vector3(0, 1, 0)}, weg: {value: 0}, uhr: {value: 0}, hell: {value: 1}, staerke: {value: 1}, weite: {value: 24}, klar: {value: 1}, wind: {value: 1}},
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec3 p; uniform sampler2D spiegel; uniform vec2 aufl; uniform vec3 auge, sonne; uniform float weg, uhr, hell, staerke, weite, klar, wind;   // klar: 1 = Sonne, 0 = ganz bedeckt; wind: Wellenhöhe
      float wurf(vec2 a){ vec3 b = fract(vec3(a.xyx) * 0.1031); b += dot(b, b.yzx + 33.33); return fract((b.x + b.y) * b.z); }
      vec3 huegel(vec2 a){   // Zufallshügel: Höhe und Neigung
        vec2 i = floor(a), f = fract(a), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
        float A = wurf(i), B = wurf(i + vec2(1.0, 0.0)), C = wurf(i + vec2(0.0, 1.0)), D = wurf(i + vec2(1.0, 1.0)), m = A - B - C + D;
        return vec3(A + (B - A) * u.x + (C - A) * u.y + m * u.x * u.y, du * vec2(B - A + m * u.y, C - A + m * u.x)); }
      void main(){
        float ab = length(max(abs(p.xz) - vec2(50.0, 5.0), 0.0)), rand = 1.0 - smoothstep(weite * 0.3, weite, ab);
        if (rand * staerke < 0.004) discard;
        vec2 q = vec2(p.x + weg, p.z), n = vec2(0.0);
        float punkt = max(length(dFdx(p.xz)), length(dFdy(p.xz))), k = 0.45;
        // Lange Wellen (14 bis 4 m) mit verbogenen Kämmen, darüber Kräuseln aus Zufallshügeln: so entsteht kein Gitter- oder Streifenmuster.
        // Was kleiner als ein Bildpunkt ist, fällt weg.
        vec3 z = huegel(mat2(0.80, 0.60, -0.60, 0.80) * q * 0.09 + uhr * vec2(0.03, 0.02)) * 2.0 - 1.0;
        for (int i = 0; i < 5; i++){
          float f = float(i), w = 0.6 + 1.25 * sin(f * 2.4 + 0.7); vec2 d = vec2(cos(w), sin(w));
          n += d * cos(dot(d, q) * k + uhr * sqrt(9.81 * k) + f * 4.1 + z.x * (2.5 + f)) * 0.026 * wind * (1.0 + 0.6 * z.x * cos(f * 2.0)) * (1.0 - smoothstep(0.8, 2.4, k * punkt));
          k *= 1.32;
        }
        mat2 dreh = mat2(0.80, 0.60, -0.60, 0.80); vec2 g = q * 0.27; float mass = 0.27;
        for (int i = 0; i < 5; i++){
          g = dreh * g; float f = float(i); vec2 h = huegel(g + uhr * vec2(cos(f * 2.1), sin(f * 2.1)) * (0.18 + 0.12 * f) + f * 17.3).yz;
          for (int j = 0; j < 5; j++) if (j <= i) h = h * dreh;   // Neigung zurück in Schiffsrichtung
          n += h * 0.040 * wind * (1.0 - smoothstep(0.22, 0.6, mass * punkt));
          g *= 1.87; mass *= 1.87;
        }
        vec3 N = normalize(vec3(-n.x, 1.0, -n.y)), V = normalize(auge - p), S = reflect(-V, N); S.y = abs(S.y);
        float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        vec3 himmel = mix(mix(vec3(0.66, 0.69, 0.72), vec3(0.50, 0.54, 0.58), S.y), mix(vec3(0.80, 0.87, 0.92), vec3(0.36, 0.53, 0.74), pow(clamp(S.y, 0.0, 1.0), 0.6)), klar) * (1.0 + 1.6 * (n.x + n.y));
        float glanz = pow(max(dot(S, sonne), 0.0), 220.0) * klar;
        vec4 b = texture2D(spiegel, (gl_FragCoord.xy + clamp(n * 5.0 / punkt, -40.0, 40.0)) / aufl);
        vec3 farbe = b.rgb * 0.82 + himmel * hell * (1.0 - b.a) + vec3(1.0, 0.95, 0.85) * glanz * hell;
        float a = mix(clamp(0.16 + F * 1.2, 0.0, 0.55), clamp(0.42 + F, 0.0, 0.75), b.a) + 0.5 * glanz;
        gl_FragColor = vec4(farbe, clamp(a, 0.0, 0.85) * rand * staerke);
      }`});
  const o = new THREE.Mesh(g, mat); o.renderOrder = 1; o.frustumCulled = false; return o;
}
// Lichter in Schiffsmaßen: [x, y, z, Farbe, von, bis] – von/bis = sichtbar bei dieser Seitenpeilung (Grad, 0 = voraus, + = Steuerbord)
const SCHIFF_LICHTER = {
  fahrt: [[49.75, 9.4, 0, '255,250,235', -112.5, 112.5], [-37.9, 5.7, 5.65, '60,255,120', 0, 112.5], [-37.9, 5.7, -5.65, '255,50,45', -112.5, 0], [-54.4, 4.2, 0, '255,250,235', 112.5, 247.5]],
  still: [],   // beim Stillliegen sind Topp- und Hecklicht aus, nur die Deckbeleuchtung brennt
  deck: [[30, 3, 0], [18, 3, 0], [6, 3, 0], [-6, 3, 0], [-18, 3, 0], [-30, 3, 0]]   // keine Lampe hinter dem Steuerhaus und keine auf der Wohnung vorn
};
