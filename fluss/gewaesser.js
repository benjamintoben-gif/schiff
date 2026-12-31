// ===== MOSEL, MAIN, NECKAR, WESER, ELBE UND DIE WESTDEUTSCHEN KANÄLE =====
// Ergänzt die Rhein-App. Am Rhein bleibt alles, wie es ist: Dort zählt der gewohnte Rheinkilometer.
// Jedes andere Gewässer hat im Rechner einen eigenen Zahlenbereich (Mosel 10000…, Main 20000… usw.), damit sich gleiche Kilometer nicht in die Quere kommen.
// Innerhalb eines Gewässers wird die Zahl zu Tal immer größer, auch wenn die Kilometertafeln andersherum zählen (auf: true). Angezeigt wird immer der echte Kilometer.
// Quellen: BinSchStrO (ELWIS, gelesen 31.12.2026), Handbuch Binnenschifffahrtsfunk 2026, EuRIS, ELWIS-Brückenlisten, PEGELONLINE, OpenStreetMap.
// Zu Tal/zu Berg auf den Kanälen nach BinSchStrO § 15.01.
const GW = [null,
  {id: 'MO',  name: 'Mosel',                 von: 0,    bis: 242.2,  auf: true},
  {id: 'MA',  name: 'Main',                  von: 0,    bis: 387.4,  auf: true},
  {id: 'NE',  name: 'Neckar',                von: 0,    bis: 201.5,  auf: true},
  {id: 'RHK', name: 'Rhein-Herne-Kanal',     von: 0.16, bis: 45.6,   auf: true,  kanal: true},
  {id: 'WDK', name: 'Wesel-Datteln-Kanal',   von: 0.24, bis: 60.23,  auf: true,  kanal: true},
  {id: 'DHK', name: 'Datteln-Hamm-Kanal',    von: 0.06, bis: 47.2,   auf: true,  kanal: true},
  {id: 'DEK', name: 'Dortmund-Ems-Kanal',    von: 1.44, bis: 225.8,  auf: false, kanal: true},
  {id: 'KUK', name: 'Küstenkanal',           von: 0,    bis: 69.63,  auf: true,  kanal: true},
  {id: 'MLK', name: 'Mittellandkanal',       von: 0.01, bis: 325.7,  auf: true,  kanal: true},
  {id: 'RVK', name: 'Rothenseer Verbindungskanal', von: 0, bis: 5.6, auf: true,  kanal: true},
  {id: 'VKN', name: 'Verbindungskanal Nord (Minden)', von: 0, bis: 1.29, auf: false, kanal: true},
  {id: 'WE',  name: 'Weser',                 von: 0,    bis: 366.7,  auf: false},
  {id: 'EL',  name: 'Elbe',                  von: 0,    bis: 760.57,  auf: false},
  {id: 'ESK', name: 'Elbe-Seitenkanal',      von: 0.04, bis: 115.18, auf: false, kanal: true},
  // Hinten angehängt, damit die Nummern der anderen Gewässer gleich bleiben. „Zu Tal“ heißt hier immer Richtung See.
  {id: 'SE',  name: 'Süderelbe/Köhlbrand',   von: 608,  bis: 624.55, auf: false},
  {id: 'UW',  name: 'Unterweser',            von: 0,    bis: 136.21, auf: false},
  {id: 'HU',  name: 'Hunte',                 von: 0,    bis: 24.96,  auf: false},
  {id: 'UE',  name: 'Unterems',              von: 0,    bis: 109.59, auf: false},
  {id: 'JA',  name: 'Jade',                  von: 1.5,  bis: 56.66,  auf: false},
  {id: 'EJ',  name: 'Ems-Jade-Kanal',        von: 0,    bis: 72.3,   auf: false, kanal: true}
];
const GW_NR = {}; GW.forEach((g, i) => { if (g) GW_NR[g.id] = i; });
// Wo die Gewässer zusammenkommen; 'RH' = Rhein
const GW_KNOTEN = [['MO', 0, 'RH', 592.2], ['MA', 0, 'RH', 496.6], ['NE', 0, 'RH', 428.2], ['RHK', 0.16, 'RH', 780.2], ['WDK', 0.24, 'RH', 813.2],
  ['RHK', 45.6, 'DEK', 15.45], ['WDK', 60.23, 'DEK', 21.33], ['DHK', 0.06, 'DEK', 19.51], ['MLK', 0.01, 'DEK', 108.36], ['KUK', 69.63, 'DEK', 202.55],
  ['VKN', 0, 'MLK', 101.56], ['VKN', 1.29, 'WE', 206.2], ['ESK', 0.04, 'MLK', 233.65], ['ESK', 115.18, 'EL', 572.97], ['RVK', 0, 'MLK', 319.8], ['RVK', 5.6, 'EL', 332.8],
  ['SE', 608, 'EL', 608], ['SE', 624.55, 'EL', 625.7], ['UW', 0, 'WE', 366.7], ['HU', 0, 'KUK', 0], ['HU', 24.96, 'UW', 32.4], ['UE', 0, 'DEK', 225.8], ['EJ', 0, 'UE', 40.5], ['EJ', 72.3, 'JA', 4.9]];
// Über die offene See wird absichtlich nichts verbunden: Elbe, Weser und Ems hängen nur über Flüsse und Kanäle zusammen, die Jade nur über den Ems-Jade-Kanal.
const GW_KMH_KANAL = 10;   // Schätzwert auf Kanälen, wenn kein Tempo eingetippt ist

// Zulässige Größe (Länge × Breite) je Abschnitt nach BinSchStrO. f = Fahrzeug, v = Verband, dritte Zahl = Abladetiefe für genau diese Größe.
// abl = zulässige Abladetiefe, ft = Fahrrinnentiefe (davon geht noch der Sicherheitsabstand ab), pegel = Fahrrinne hängt am Pegel, wasser = kein fester Wert
const GW_MASSE = {
  MO: [{von: 0, bis: 1.96, f: [[135, 11.45]], v: [[172, 11.45]], ft: 2.5, pegel: 'KOBLENZ', glw: 77}, {von: 1.96, bis: 242.2, f: [[135, 11.45]], v: [[172, 11.45]], ft: 3.0}],
  NE: [{von: 0, bis: 3, f: [[135, 22.8]], v: [[186.5, 22.9]], ft: 2.1, pegel: 'MANNHEIM', glw: 155}, {von: 3, bis: 6.2, f: [[110, 11.45]], v: [[186.5, 11.45]], ft: 2.1, pegel: 'MANNHEIM', glw: 155},
    {von: 6.2, bis: 13, f: [[110, 11.45]], v: [[110, 11.45]], ft: 2.8}, {von: 13, bis: 201.5, f: [[105.5, 11.45]], v: [[105.5, 11.45]], ft: 2.8, bug: 90}],
  MA: [{von: 0, bis: 1.12, f: [[135, 25]], v: [[190, 25]], ft: 2.1, pegel: 'MAINZ', glw: 171}, {von: 1.12, bis: 3.2, f: [[135, 14.2]], v: [[190, 14.2]], ft: 2.1, pegel: 'MAINZ', glw: 171},
    {von: 3.2, bis: 37.2, f: [[135, 14.2]], v: [[190, 14.2]], ft: 2.9}, {von: 37.2, bis: 52, f: [[135, 12.2]], v: [[190, 12.2]], ft: 2.9}, {von: 52, bis: 84, f: [[135, 11.45]], v: [[190, 11.45]], ft: 2.9},
    {von: 84, bis: 174.5, f: [[135, 11.45]], v: [[190, 11.45]], ft: 2.9, bug: 90}, {von: 174.5, bis: 367.2, f: [[135, 11.45]], v: [[190, 11.45]], ft: 2.5, bug: 90},
    {von: 367.2, bis: 384.07, f: [[135, 11.45]], v: [[190, 11.45]], ft: 2.9, bug: 90}, {von: 384.07, bis: 387.4, f: [[67, 8.2]], v: [[67, 8.2]], wasser: true}],
  RHK: [{von: 0.16, bis: 1.07, f: [[135, 11.45]], v: [[186.5, 11.45]], abl: 3.0}, {von: 1.07, bis: 24.53, f: [[135, 11.45]], v: [[186.5, 11.45]], abl: 2.8},
    {von: 24.53, bis: 45.6, f: [[110, 9.65, 2.6], [135, 11.45, 2.5]], v: [[165, 9.65, 2.6], [186.5, 11.45, 2.5]]}],
  WDK: [{von: 0.24, bis: 60.23, f: [[135, 11.45]], v: [[186.5, 11.45]], abl: 2.8}],
  DHK: [{von: 0.06, bis: 11.3, f: [[135, 11.45]], v: [[186, 11.45]], abl: 2.8}, {von: 11.3, bis: 35.87, f: [[135, 11.45]], v: [[186, 11.45]], abl: 2.7}, {von: 35.87, bis: 47.2, f: [[86, 9.65]], v: [[86, 9.65]], abl: 2.5}],
  DEK: [{von: 1.44, bis: 21.5, f: [[135, 11.45]], v: [[186.5, 11.45]], abl: 2.8}, {von: 21.5, bis: 81.9, f: [[110, 11.45]], v: [[110, 11.45], [165, 9.65]], abl: 2.5}, {von: 81.9, bis: 108.5, f: [[110, 11.45]], v: [[186, 11.45]], abl: 2.8},
    {von: 108.5, bis: 138, f: [[100, 9.65, 2.7], [110, 9.65, 2.5]], v: []}, {von: 138, bis: 225.8, f: [[100, 9.65, 2.7], [90, 10.6, 2.6], [110, 9.65, 2.5]], v: []}],
  KUK: [{von: 0, bis: 64, f: [[100, 9.65, 2.5], [90, 10.6, 2.3]], v: []}, {von: 64, bis: 69.63, f: [[100, 9.65, 2.7], [90, 10.6, 2.6]], v: []}],
  MLK: [{von: 0.01, bis: 325.7, f: [[110, 11.45]], v: [[185, 11.45]], abl: 2.8}],
  RVK: [{von: 0, bis: 0.9, f: [[110, 11.45]], v: [[185, 11.45]], abl: 2.8}, {von: 0.9, bis: 5.6, f: [[110, 11.45]], v: [[185, 11.45]], wasser: true}],
  VKN: [{von: 0, bis: 1.29, f: [[110, 11.45]], v: [[135, 11.45]], abl: 2.8}],
  WE: [{von: 0, bis: 204.47, f: [[85, 11]], v: [[85, 11]], wasser: true}, {von: 204.47, bis: 360.7, f: [[85, 11.45], [91, 8.25]], v: [[85, 11.45], [91, 8.25]], ft: 2.8}, {von: 360.7, bis: 366.7, f: [[135, 11.45]], v: [[172, 11.45]], ft: 2.8}],
  EL: [{von: 0, bis: 454.8, f: [[110, 11.45]], v: [[137, 11.45]], wasser: true}, {von: 454.8, bis: 559.5, f: [[110, 11.45]], v: [[190, 24]], wasser: true}, {von: 559.5, bis: 607.5, f: [[110, 22.9]], v: [[190, 24]], wasser: true}],
  ESK: [{von: 0.04, bis: 100.23, f: [[110, 11.45]], v: [[185, 11.45]], abl: 2.8}, {von: 100.23, bis: 115.18, f: [[100, 11.45]], v: [[185, 11.45]], abl: 2.8}],
  // Seeschifffahrtsstraßen: Bekanntmachung zur SeeSchStrO (Höchstmaße und Tiefgang). abl = unabhängig von der Tide, tide = Hinweis, was mit der Flut geht
  UW: [{von: 0, bis: 3.5, f: [[135, 15]], v: [[135, 15]], abl: 2.5, tide: '2,50 m gehen bei jedem Wasserstand, bis 5,50 m nur mit der Flut'}],
  HU: [{von: 0, bis: 1, f: [[100, 10.5]], v: [], abl: 2.5}, {von: 1, bis: 21, f: [[100, 10.5]], v: [], abl: 3.5, tide: 'bis 1,60 m bei jedem Wasserstand, tiefer nur mit Mindestwasserstand am Pegel Elsfleth-Ohrt bzw. Oldenburg-Osthafen, je nach Breite und Tiefgang'},
    {von: 21, bis: 25, f: [[105, 14]], v: [], abl: 3, tide: '3,00 m gehen bei jedem Wasserstand, bis 6,00 m nur mit der Flut'}],
  EJ: [{von: 0, bis: 72.3, f: [[33, 6.2]], v: [], abl: 1.7}]
};
// Hochwassermarken mit Richtpegel (cm). Ortsgrenzen ohne amtlichen Kilometer sind ungefähr.
const GW_MARKEN = [
  ['MO', 0, 1.94, 'KOBLENZ', 'Koblenz (Rhein)', 0, 0, 650], ['MO', 1.94, 123.84, 'Cochem', 'Cochem', 450, 500, 600], ['MO', 123.84, 212.83, 'Trier UP', 'Trier', 520, 580, 695], ['MO', 212.83, 242.2, 'Stadtbredimus UP', 'Stadtbredimus', 370, 450, 530],
  ['MA', 0, 28.6, 'RAUNHEIM', 'Raunheim', 300, 400], ['MA', 28.6, 84, 'FRANKFURT OSTHAFEN', 'Frankfurt Osthafen', 300, 370], ['MA', 84, 113.1, 'OBERNAU', 'Obernau', 300, 380], ['MA', 113.1, 160.5, 'KLEINHEUBACH', 'Kleinheubach', 300, 370],
  ['MA', 160.5, 219.5, 'STEINBACH', 'Steinbach', 300, 370], ['MA', 219.5, 275.6, 'WÜRZBURG', 'Würzburg', 270, 340], ['MA', 275.6, 359.7, 'SCHWEINFURT NEUER HAFEN', 'Schweinfurt', 300, 370], ['MA', 359.7, 387.4, 'TRUNSTADT', 'Trunstadt', 280, 340],
  ['WE', 0, 33, 'HANN.MUENDEN', 'Hann. Münden', 0, 410], ['WE', 33, 44.7, 'WAHMBECK', 'Wahmbeck', 0, 435], ['WE', 44.7, 64, 'KARLSHAFEN', 'Karlshafen', 0, 410], ['WE', 64, 90, 'HÖXTER', 'Höxter', 0, 450], ['WE', 90, 122, 'BODENWERDER', 'Bodenwerder', 0, 450],
  ['WE', 122, 163.2, 'HAMELN WEHRBERGEN', 'Hameln-Wehrbergen', 0, 465], ['WE', 163.2, 204.47, 'RINTELN', 'Rinteln', 0, 485], ['WE', 204.47, 213.1, 'PORTA', 'Porta', 430, 480], ['WE', 213.1, 231, 'PETERSHAGEN', 'Petershagen', 600, 645],
  ['WE', 231, 250.2, 'STOLZENAU', 'Stolzenau', 500, 550], ['WE', 250.2, 275.4, 'LIEBENAU', 'Liebenau', 490, 535], ['WE', 275.4, 308.3, 'DRAKENBURG', 'Drakenburg', 650, 695], ['WE', 308.3, 327.1, 'DÖRVERDEN', 'Dörverden', 660, 710], ['WE', 327.1, 362.2, 'INTSCHEDE', 'Intschede', 560, 610],
  ['EL', 0, 109.4, 'DRESDEN', 'Dresden', 0, 500], ['EL', 109.4, 198.6, 'TORGAU', 'Torgau', 0, 620], ['EL', 198.6, 290.7, 'WITTENBERG', 'Wittenberg', 0, 550], ['EL', 290.7, 314.5, 'BARBY', 'Barby', 0, 570], ['EL', 314.5, 332.8, 'MAGDEBURG-STROMBRÜCKE', 'Magdeburg-Strombrücke', 0, 550],
  ['EL', 332.8, 343.8, 'ROTHENSEE', 'Rothensee', 0, 745], ['EL', 343.8, 422.8, 'TANGERMÜNDE', 'Tangermünde', 0, 620], ['EL', 422.8, 502.25, 'WITTENBERGE', 'Wittenberge', 0, 610], ['EL', 502.25, 550, 'DÖMITZ', 'Dömitz', 0, 580], ['EL', 550, 569.2, 'HOHNSTORF', 'Hohnstorf', 0, 820],
  ['NE', 0, 6.2, 'MANNHEIM', 'Mannheim (Rhein)', 0, 760]
].concat([[6.2, 17.7, 'Schwabenheim', 370], [17.7, 26.1, 'Heidelberg', 260], [26.1, 30.9, 'Neckargemünd', 320], [30.9, 39.3, 'Neckarsteinach', 375], [39.3, 47.7, 'Hirschhorn', 320], [47.7, 61.4, 'Rockenau', 395], [61.4, 72.2, 'Guttenbach', 350],
  [72.2, 85.9, 'Neckarzimmern', 420], [85.9, 93.9, 'Gundelsheim', 380], [93.9, 103.9, 'Kochendorf', 400], [103.9, 113.6, 'Heilbronn', 260], [113.6, 117.5, 'Horkheim', 320], [117.5, 125.2, 'Lauffen', 270], [125.2, 136.2, 'Besigheim', 330], [136.2, 143, 'Hessigheim', 330],
  [143, 150.1, 'Pleidelsheim', 300], [150.1, 157.6, 'Marbach', 285], [157.6, 165, 'Poppenweiler', 300], [165, 172, 'Aldingen', 280], [172, 176.3, 'Hofen', 290], [176.3, 182.7, 'Cannstatt', 260], [182.7, 186.5, 'Untertürkheim', 240], [186.5, 189.5, 'Obertürkheim', 240],
  [189.5, 194, 'Esslingen', 266], [194.8, 199.6, 'Deizisau', 244]].map(([a, b, n, h]) => ['NE', a, b, n + (n === 'Heidelberg' || n === 'Gundelsheim' ? ' UP' : ' Schleuse UP'), n, 0, h]));
// Häfen und Orte zum Auswählen (km gerundet, nach EuRIS); die Schleusen kommen aus der Schleusenliste dazu
const GW_ORTE = {
  MO: [[0, 'Mündung in den Rhein'], [51.6, 'Cochem'], [103.6, 'Traben-Trarbach, Schutzhafen'], [130.6, 'Bernkastel-Kues, Schutzhafen'], [178.4, 'Schweich'], [184.1, 'Trier, Hafen'], [199.9, 'Konz (Saarmündung)'], [208.5, 'Mertert, Hafen'], [237.5, 'Schwebsange'], [242.2, 'Perl/Apach (Grenze Frankreich)']],
  MA: [[0, 'Mündung in den Rhein'], [9.1, 'Shell-Hafen Raunheim'], [18.8, 'Hafen Flughafen Frankfurt'], [22.2, 'Höchst, Südhafen'], [31.6, 'Frankfurt, Gutleuthof'], [37.3, 'Frankfurt, Osthafen'], [39.7, 'Frankfurt, Oberhafen'], [39.4, 'Offenbach, Hafen'], [56.8, 'Hanau, Hafen'], [62, 'Kraftwerk Staudinger'], [82.2, 'Aschaffenburg, Hafen'], [107.3, 'Erlenbach, Schutzhafen'], [125.1, 'Miltenberg'], [153.8, 'Wertheim-Bestenheid, Hafen'], [197.8, 'Lohr'], [210.3, 'Gemünden, Schutzhafen'], [227.1, 'Karlstadt, Hafen Schwenk'], [247.9, 'Würzburg, Neuer Hafen'], [270.5, 'Ochsenfurt, Hafen'], [284.8, 'Kitzingen, Hafen'], [330.8, 'Schweinfurt, Hafen'], [384, 'Mündung Main-Donau-Kanal']],
  NE: [[0, 'Mündung in den Rhein'], [26.1, 'Heidelberg'], [110, 'Heilbronn, Hafen'], [187, 'Stuttgart, Hafen'], [200.6, 'Plochingen, Hafen']],
  RHK: [[2.1, 'Hafen Meiderich'], [6.8, 'Hafen Concordia'], [15.4, 'Bottrop, Hafen Prosper'], [16.1, 'Essen, Stadthafen'], [16.4, 'Bottrop, Hafen'], [18.8, 'Hafen Mathias Stinnes'], [21.7, 'Hafen Ruhr Oel'], [24.5, 'Gelsenkirchen, Stadthafen'], [26.6, 'Hafen Graf Bismarck'], [27.7, 'Hafen Grimberg'], [30.6, 'Wanne-West, Hafen'], [31.9, 'Wanne-Ost, Hafen'], [34.9, 'Recklinghausen, Stadthafen'], [38, 'Hafen König Ludwig'], [39.9, 'Hafen Victor']],
  WDK: [[0.7, 'Rhein-Lippe-Hafen'], [0.8, 'Hafen Emmelsum'], [28.5, 'Hafen Fürst Leopold'], [31.5, 'Dorsten, Hafen'], [35.4, 'Marl, Hafen Brassert'], [38, 'Marl, Chemiepark'], [39.3, 'Marl, Hafen Auguste Victoria']],
  DHK: [[8.3, 'Hafen Stumm'], [11.6, 'Lünen, Stadthafen'], [14.2, 'Hafen Preußen'], [19, 'Hafen Haus Aden'], [21.5, 'Kraftwerk Bergkamen'], [33, 'Hamm, Westhafen'], [34.8, 'Hamm, Osthafen'], [43.4, 'Hafen Westfalen'], [45.5, 'Uentrop, Hafen'], [47.2, 'Schmehausen, Hafen']],
  DEK: [[1.5, 'Dortmund, Stadthafen'], [2.7, 'Dortmund, Hafen Hardenberg'], [7, 'Lünen, Hafen Minister Achenbach'], [11.2, 'Waltrop, Hafen'], [20.4, 'Datteln, Liegehafen'], [48.3, 'Senden, Hafen'], [57.7, 'Amelsbüren, Hafen'], [67.9, 'Münster, Stadthafen'], [75.8, 'Gelmer, Ölhafen'], [91.7, 'Ladbergen, Hafen'], [99.8, 'Dörenthe, Hafen'], [115.6, 'Rheine, Hafen'], [144.4, 'Lingen-Süd, Hafen'], [146.5, 'Lingen, Neuer Hafen'], [151.4, 'Lingen, BP-Hafen'], [167, 'Meppen, Emshafen'], [176.5, 'Haren, Eurohafen'], [191.6, 'Lathen, Hafen'], [193.2, 'Fresenburg, Hafen'], [225.8, 'Papenburg']],
  KUK: [[0, 'Oldenburg']],
  MLK: [[4.2, 'Ibbenbüren, Hafen'], [12.9, 'Recke'], [32.1, 'Bramsche'], [71.3, 'Getmold, Hafen'], [79.9, 'Lübbecke/Espelkamp, Hafen'], [89.4, 'Hille, Hafen'], [100.6, 'Minden (Kanal)'], [135.2, 'Idensermoor'], [151.3, 'Seelze, Hafen'], [155.7, 'Hannover, Nordhafen'], [161, 'Hannover, Hafen Brink'], [183.3, 'Sehnde, Hafen'], [192.4, 'Mehrum, Ölhafen'], [202.1, 'Peine, Hafen'], [219.6, 'Braunschweig, Hafen'], [240.8, 'Fallersleben, Hafen'], [246.7, 'Wolfsburg'], [295.8, 'Bülstringen, Hafen'], [300.6, 'Haldensleben, Hafen'], [307.5, 'Vahldorf, Hafen'], [325, 'Hohenwarthe']],
  RVK: [[3.3, 'Magdeburg, Hansehafen'], [3.9, 'Magdeburg, Kanalhafen']],
  WE: [[0, 'Hann. Münden'], [45.5, 'Bad Karlshafen'], [69.6, 'Höxter'], [110.7, 'Bodenwerder'], [134.5, 'Hameln, Hafen'], [163.2, 'Rinteln'], [184, 'Vlotho'], [204.6, 'Minden (Weser)'], [243.5, 'Stolzenau, Hafen'], [248.9, 'Landesbergen, Kraftwerk'], [268.4, 'Nienburg'], [304.9, 'Hoya'], [355.8, 'Dreye'], [361.2, 'Bremen, Hemelinger Hafen']],
  EL: [[2, 'Schöna (Grenze Tschechien)'], [33.5, 'Pirna'], [57.3, 'Dresden-Neustadt, Hafen'], [60.8, 'Dresden, Alberthafen'], [83.3, 'Meißen, Hafen'], [109.4, 'Riesa, Hafen'], [154.2, 'Torgau, Hafen'], [216.4, 'Lutherstadt Wittenberg, Hafen'], [220.1, 'Piesteritz, Hafen'], [261.5, 'Roßlau, Hafen'], [277.3, 'Aken, Hafen'], [295.5, 'Barby, Schutzhafen'], [326.7, 'Magdeburg (Strombrücke)'], [388.2, 'Tangermünde, Hafen'], [454.9, 'Wittenberge, Hafen'], [474.7, 'Schnackenburg, Hafen'], [522.6, 'Hitzacker'], [559.5, 'Boizenburg, Hafen'], [569, 'Lauenburg/Hohnstorf'], [584.4, 'Geesthacht, Hafen'], [607.1, 'Oortkaten, Hafen'], [623, 'Hamburg'], [618, 'Hamburg, Billwerder Bucht', 53.51427, 10.07129], [618.1, 'Hamburg, Peutehafen', 53.52563, 10.035], [618.4, 'Hamburg, Müggenburger Zollhafen', 53.52155, 10.02653], [620.6, 'Hamburg, Moldauhafen', 53.53004, 10.01473], [620.6, 'Hamburg, Saalehafen', 53.52343, 10.01], [621.3, 'Hamburg, Hansahafen', 53.52451, 10.00889], [621.3, 'Hamburg, Südwesthafen', 53.53369, 9.98923], [621.7, 'Hamburg, Steinwerder Hafen', 53.53187, 9.98429], [622.2, 'Hamburg, Ellerholzhafen', 53.52581, 9.9711], [624.6, 'Hamburg, Kaiser-Wilhelm-Hafen', 53.52811, 9.96621], [624.6, 'Hamburg, Kuhwerder Hafen', 53.5328, 9.9664], [624.6, 'Hamburg, Oderhafen', 53.52308, 9.96406], [625.8, 'Hamburg, Waltershofer Hafen', 53.52468, 9.92786], [627.5, 'Hamburg, Parkhafen', 53.53408, 9.90746], [629.4, 'Hamburg, Dradenauhafen', 53.52035, 9.89969], [629.4, 'Hamburg, Köhlfleet / Finkenwerder', 53.52925, 9.89105], [629.4, 'Hamburg, Petroleumhafen Waltershof', 53.53828, 9.8805], [654.9, 'Stadersand, Hafen', 53.6297, 9.5266], [674.4, 'Glückstadt', 53.78436, 9.40943], [696, 'Brunsbüttel, Einfahrt Nord-Ostsee-Kanal', 53.8885, 9.137], [722.9, 'Cuxhaven, Hafen', 53.8594, 8.7292], [634.8, 'Este-Mündung'], [727, 'Cuxhaven, Kugelbake']],
  ESK: [[38.5, 'Wittingen, Hafen'], [71, 'Uelzen, Hafen'], [100.3, 'Lüneburg, Hafen']],
  SE: [[615.2, 'Harburg, Schleuse zum Binnenhafen', 53.47096, 9.99035], [615.6, 'Reiherstieg (Süd)', 53.48, 9.984], [616, 'Harburg, Seehafen 1', 53.47306, 9.97638], [616.4, 'Harburg, Seehafen 2', 53.47474, 9.97028], [616.9, 'Harburg, Seehafen 3', 53.47668, 9.96432], [617.4, 'Harburg, Seehafen 4', 53.4786, 9.95757], [618.6, 'Hohe-Schaar-Hafen', 53.49362, 9.95685], [620.5, 'Altenwerder, Containerterminal (CTA)', 53.50685, 9.9378], [621.7, 'Blumensandhafen', 53.50251, 9.95528], [621.7, 'Kattwykhafen', 53.50319, 9.94965], [621.7, 'Neuhöfer Hafen', 53.51013, 9.95446], [621.7, 'Sandauhafen', 53.5128, 9.93076], [622.3, 'Roßhafen', 53.52032, 9.95327], [623.2, 'Tollerort, Containerterminal', 53.53257, 9.94725]],
  UW: [[0, 'Bremen, Wilhelm-Kaisen-Brücke'], [2.2, 'Bremen, Hohentorshafen', 53.0813, 8.7773], [3.5, 'Bremen, Europahafen', 53.0918, 8.77], [5.5, 'Bremen, Neustädter Hafen', 53.10168, 8.73854], [5.7, 'Bremen, Getreidehafen', 53.10752, 8.75436], [5.7, 'Bremen, Holz- und Fabrikenhafen', 53.10276, 8.76483], [8.4, 'Bremen, Industriehafen (Schleuse Oslebshausen)', 53.12017, 8.71121], [9.3, 'Bremen, Osterort / Mittelsbüren', 53.121, 8.6997], [17.3, 'Lemwerder, Hafen', 53.1638, 8.6217], [17.7, 'Bremen-Vegesack, Hafen', 53.1679, 8.6234], [40.5, 'Brake, Hafen', 53.3302, 8.4848], [58.2, 'Nordenham, Midgard', 53.4877, 8.4935], [62.1, 'Blexen', 53.5154, 8.5332], [65.3, 'Bremerhaven, Fischereihafen', 53.5322, 8.577], [65.6, 'Bremerhaven, Geestevorhafen', 53.5354, 8.5774], [68.3, 'Bremerhaven, Kaiserhafen', 53.5601, 8.5613], [71.8, 'Bremerhaven, Containerterminal', 53.58482, 8.52919], [115, 'Leuchtturm Alte Weser']],
  HU: [[0, 'Oldenburg'], [0.5, 'Oldenburg, Hafen', 53.1402, 8.234], [17.8, 'Huntebrück', 53.2003, 8.4474], [22.4, 'Elsfleth, Stadthafen', 53.23469, 8.46494]],
  UE: [[0.1, 'Papenburg, Seeschleuse', 53.10179, 7.36481], [7.7, 'Weener, Hafen', 53.1681, 7.3678], [15.1, 'Leer, Seeschleuse', 53.21553, 7.44916], [41, 'Emden, Außenhafen / Borkumanleger', 53.34334, 7.18653], [41, 'Emden, Große Seeschleuse', 53.33708, 7.18856], [71.2, 'Eemshaven']],
  JA: [[4.9, 'Wilhelmshaven, Vierte Einfahrt', 53.54097, 8.16964], [7.1, 'Wilhelmshaven, NWO-Ölhafen', 53.55858, 8.16748], [9.8, 'Wilhelmshaven, Niedersachsenbrücke', 53.58488, 8.15528], [10.6, 'Wilhelmshaven, JadeWeserPort', 53.59203, 8.14731], [23.8, 'Schillig']],
  EJ: [[22.44, 'Aurich, Hafen', 53.4641, 7.4747], [64.54, 'Sande / Mariensiel', 53.5122, 8.06], [69.03, 'Wilhelmshaven, Großer Hafen', 53.51216, 8.12536]]
};
// Funkkanäle nach Handbuch Binnenschifffahrtsfunk 2026: Name, Kanal, gilt von km, bis km, amtliche Reichweite.
// Die Reichweiten überlappen. Gewechselt wird etwa in der Mitte zwischen zwei Stationen, dort wo beide zu hören sind. Gleiche km = einzelne Stelle.
const GW_FUNK = {
  MO: [["Koblenz Schleuse", "20", 0, 12.5, "0–16,8"], ["Lehmen Schleuse", "78", 12.5, 29.9, "12,5–35,3"], ["Müden Schleuse", "79", 29.9, 51.1, "29,9–55,7"], ["Fankel Schleuse", "81", 51.1, 65, "51,1–65"], ["St.-Aldegund Schleuse", "82", 68.5, 93, "68,5–104,1"], ["Enkirch Schleuse", "18", 93, 113.5, "93–117,6"], ["Zeltingen Schleuse", "20", 113.5, 132.7, "112,9–135,7"], ["Wintrich Schleuse", "22", 132.7, 155.2, "130,9–162,4"], ["Detzem Schleuse", "78", 155.2, 181.3, "155,2–181,9"], ["Trier Schleuse", "79", 181.3, 204.4, "175,8–207,1"], ["Grevenmacher Schleuse", "18", 204.4, 221.4, "203,4–222,3"], ["Stadtbredimus-Palzem Schleuse", "20", 221.4, 242.3, "211,5–242,3"], ["Apach Schleuse", "20", 242.4, 242.4, ""]],
  MA: [["Kostheim Schleuse", "20", 0, 9.4, "0–14"], ["Eddersheim Schleuse", "78", 9.4, 22.1, "4–28"], ["Raunheim Hafen DEA", "14", 12, 12, ""], ["Griesheim Schleuse", "79", 22.1, 33.6, "16–38"], ["Frankfurt Hafen", "74", 33, 33, ""], ["Offenbach Schleuse", "81", 33.6, 48, "30–52"], ["Mühlheim Schleuse", "82", 48, 58.5, "48–59"], ["Hanau Hafen", "12", 56.8, 56.8, ""], ["Krotzenburg Schleuse", "18", 58.5, 70.9, "46,4–82,9"], ["Kleinostheim Schleuse", "20", 70.9, 85.4, "63,7–93"], ["Obernau Schleuse", "22", 85.4, 97.1, "74,6–101,2"], ["Wallstadt Schleuse", "78", 97.1, 107.2, "93–120,8"], ["Klingenberg Schleuse", "79", 107.2, 117.8, "101,2–122,5"], ["Heubach Schleuse", "81", 117.8, 128.2, "112,7–134,4"], ["Freudenberg Schleuse", "82", 128.2, 140.5, "122,5–141,1"], ["Faulbach Schleuse", "18", 140.5, 153.8, "133,7–156,4"], ["Eichel Schleuse", "20", 153.8, 167.5, "150,3–173,2"], ["Lengfurt Schleuse", "22", 167.5, 180.2, "167–182,9"], ["Rothenfels Schleuse", "78", 180.2, 193.3, "177,5–195,8"], ["Steinbach Schleuse", "79", 193.3, 210.1, "190,4–212,1"], ["Harrbach Schleuse", "81", 210.1, 225.9, "203,4–234,5"], ["Himmelstadt Schleuse", "82", 225.9, 236.8, "219,4–241,8"], ["Erlabrunn Schleuse", "18", 236.8, 249.9, "226,5–253,3"], ["Würzburg Hafen", "11", 245, 245, ""], ["Würzburg Schleuse", "20", 249.9, 255.7, "249,9–259,3"], ["Randersacker Schleuse", "22", 255.7, 263.9, "252,2–269,1"], ["Goßmannsdorf Schleuse", "78", 263.9, 272.4, "257,9–277,2"], ["Marktbreit Schleuse", "79", 272.4, 279.9, "269,1–282,9"], ["Kitzingen Schleuse", "81", 279.9, 289.7, "275,1–291"], ["Dettelbach Schleuse", "82", 289.7, 297.9, "275,4–306,9"], ["Gerlachshausen Schleuse", "18", 297.9, 308.4, "281,3–313,8"], ["Wipfeld Schleuse", "20", 308.4, 319.9, "307,7–328,3"], ["Garstadt Schleuse", "22", 319.9, 327.8, "308,5–332,1"], ["Schweinfurt Schleuse", "78", 327.8, 338.6, "322,8–339,6"], ["Ottendorf Schleuse", "80", 338.6, 352.6, "336,7–360,6"], ["Knetzgau Schleuse", "01", 352.6, 363.5, "343,4–371,6"], ["Limbach Schleuse", "02", 363.5, 371.4, "350,4–371,4"], ["Viereth Schleuse", "18", 371.4, 384, "367,8–384"]],
  NE: [["Feudenheim Schleuse", "20", 0, 11.9, "0–28"], ["Schwabenheim Schleuse", "78", 11.9, 21.9, "0–32"], ["Heidelberg Schleuse", "79", 21.9, 29, "13–32"], ["Neckargemünd Schleuse", "81", 29, 35, "29–36"], ["Neckarsteinach Schleuse", "82", 35, 40, "32–40"], ["Hirschhorn Schleuse", "18", 40, 54.5, "38–55"], ["Rockenau Schleuse", "20", 54.5, 66, "54–66"], ["Guttenbach Schleuse", "22", 67, 79, "67–79"], ["Neckarzimmern Schleuse", "78", 79, 90, "77,9–91,1"], ["Gundelsheim Schleuse", "79", 90, 98.8, "90–99"], ["Kochendorf Schleuse", "81", 98.8, 109, "90–109"], ["Heilbronn Schleuse", "82", 109, 115.5, "109–116"], ["Heilbronn Hafen", "14", 110, 110, ""], ["Horkheim Schleuse", "18", 115.5, 121.3, "113,5–127,4"], ["Lauffen Schleuse", "20", 121.3, 130.6, "117,2–134"], ["Besigheim Schleuse", "22", 130.6, 139.6, "130–143"], ["Hessigheim Schleuse", "78", 139.6, 146.6, "135,2–148,2"], ["Pleidelsheim Schleuse", "79", 146.6, 153.8, "143–163,2"], ["Marbach Schleuse", "81", 153.8, 161.3, "152,6–163"], ["Poppenweiler Schleuse", "82", 161.3, 168.2, "159,8–172"], ["Aldingen Schleuse", "18", 168.2, 173.8, "166–180"], ["Hofen Schleuse", "20", 173.8, 179.4, "169,4–184,9"], ["Cannstatt Schleuse", "22", 179.4, 184.7, "175,5–189,5"], ["Untertürkheim Schleuse", "78", 184.7, 188.1, "175,7–189,5"], ["Obertürkheim Schleuse", "79", 188.1, 191.8, "176,2–200,2"], ["Esslingen Schleuse", "81", 191.8, 194.4, "189,5–201,5"], ["Oberesslingen Schleuse", "82", 194.4, 197.2, "189,5–201,5"], ["Deizisau Schleuse", "18", 197.2, 201.5, "193,2–201,5"]],
  RHK: [["Duisburg-Meiderich Schleuse", "82", 0, 5, "0–6"], ["Oberhausen Schleuse", "81", 5, 16, "5–18"], ["Gelsenkirchen Schleuse", "79", 16, 27.1, "16–30"], ["Wanne-Eickel Schleuse", "78", 27.1, 34.2, "25–37"], ["Herne-Ost Schleuse", "22", 34.2, 45.6, "32–45,6"]],
  WDK: [["Friedrichsfeld Schleuse", "20", 0, 7.4, "0–10"], ["Hünxe Schleuse", "78", 7.4, 21.8, "4–25"], ["Dorsten Schleuse", "79", 21.8, 38, "20–38"], ["Marl Hafen", "11", 35.2, 35.2, ""], ["Flaesheim Schleuse", "81", 38, 52.2, "33–60"], ["Ahsen Schleuse", "82", 52.2, 57.6, "42–60,3"], ["Datteln Schleuse", "78", 57.6, 60.3, "55–60,3"]],
  DHK: [["Hamm Schleuse", "18", 15, 40, "15–43"], ["Werries Schleuse", "22", 40, 47.2, "40–47,2"]],
  DEK: [["Henrichenburg/Waltrop Schleuse", "20", 0, 45, "0–50"], ["Münster Schleuse", "22", 45, 90, "45–90"], ["Bevergern Schleuse", "20", 90, 110.8, "88–112"], ["Rodde Schleuse", "18", 110.8, 115.2, "106,8–118,2"], ["Altenrheine Schleuse", "82", 115.2, 122, "108,1–132,2"], ["Venhaus Schleuse", "81", 122, 130.2, "117–149,3"], ["Hesselte Schleuse", "79", 130.2, 136.2, "120,1–149,3"], ["Gleesen Schleuse", "78", 136.2, 148, "120,9–150,2"], ["Hanekenfähr Schleuse", "22", 141, 141, ""], ["Varloh Schleuse", "20", 148, 161, "145,1–167,7"], ["Meppen Schleuse", "18", 161, 169, "144,8–183,9"], ["Hüntel Schleuse", "82", 169, 180, "158–186,9"], ["Hilter Schleuse", "81", 180, 190.5, "174,1–201,6"], ["Düthe Schleuse", "79", 190.5, 201, "176,2–212,5"], ["Bollingerfähr Schleuse", "78", 201, 209.8, "190,9–212,5"], ["Herbrum Schleuse", "22", 209.8, 226, "187,9–226"]],
  KUK: [["Oldenburg Schleuse", "20", 0, 20, "0–20"], ["Dörpen Schleuse", "82", 20, 69.6, "15–69,6"]],
  WE: [["Hameln Schleuse", "20", 134.8, 134.8, ""], ["Minden Schleuse", "22", 204, 209.6, "204–232,3"], ["Petershagen Schleuse", "20", 209.6, 222.1, "208,1–233"], ["Schlüsselburg Schleuse", "18", 222.1, 242, "213,9–255,2"], ["Landesbergen Schleuse", "21", 242, 262.8, "242–280,7"], ["Drakenburg Schleuse", "62", 262.8, 291.9, "257,3–301,1"], ["Dörverden Schleuse", "61", 291.9, 317.7, "271,7–333,6"], ["Langwedel Schleuse", "60", 317.7, 354, "314–355"], ["Hemelingen Schleuse", "20", 354, 366.7, "354–366,7"]],
  ESK: [["Revierzentrale Minden (Wittingen)", "63", 35.4, 43.7, "35,4–43,7"], ["Uelzen Schleuse", "65", 43.7, 92, "38,6–92"], ["Lüneburg Hebewerk", "64", 93.8, 115, "93,8–115"]],
  MLK: [["Hollage und Haste Schleuse", "78", 9, 40, "9–40"], ["Revierzentrale Minden (Bad Essen)", "01", 40, 83.3, "39,6–90,1"], ["Minden Schleuse", "22", 83.3, 115.6, "60,4–136,2"], ["Revierzentrale Minden (Nienbrügge)", "81", 115.6, 136.4, "108–150,9"], ["Hannover-Linden", "82", 136.4, 160.3, "122,9–163,9"], ["Seelze Nord", "14", 151.16, 151.16, ""], ["Anderten Schleuse", "18", 160.3, 183.3, "160,3–193,8"], ["Bolzum Schleuse", "78", 183.3, 205.9, "176,1–208,7"], ["Wedtlenstedt Schleuse", "79", 205.9, 228.1, "202,1–236,7"], ["Sülfeld Schleuse", "20", 228.1, 262.9, "226,6–268,7"], ["Revierzentrale Minden (Velsdorf)", "04", 262.9, 307, "257,7–320"], ["Hohenwarthe Schleuse", "01", 307, 325, "300–325"]],
  EL: [["Revierzentrale Magdeburg (Prossen, Rathen)", "22", 0, 22.5, "0–24,2"], ["Meldestelle Prossen", "19", 6.4, 6.4, ""], ["Revierzentrale Magdeburg (Pirna)", "78", 22.5, 46.4, "19,3–46,4"], ["Revierzentrale Magdeburg (Dresden)", "79", 46.4, 73.2, "40,1–88,2"], ["Revierzentrale Magdeburg (Meißen)", "81", 73.2, 103.9, "58,6–106,1"], ["Revierzentrale Magdeburg (Mühlberg)", "82", 103.9, 142.6, "91,5–159,6"], ["Revierzentrale Magdeburg (Torgau)", "18", 142.6, 185.1, "122,8–196,6"], ["Revierzentrale Magdeburg (Wittenberg)", "20", 185.1, 233.4, "172,6–248,4"], ["Revierzentrale Magdeburg (Dessau)", "22", 233.4, 279.4, "227,6–285,1"], ["Revierzentrale Magdeburg (Barby)", "78", 279.4, 318, "271,7–333,4"], ["Rothensee Schleuse", "79", 318, 364.8, "302,1–364,8"], ["Wahrschauer Magdeburg", "18", 340, 340, ""], ["Revierzentrale Magdeburg (Tangermünde)", "81", 369.8, 414.4, "369,8–414,4"], ["Revierzentrale Magdeburg (Wittenberge)", "82", 414.4, 479, "412,2–481"], ["Revierzentrale Magdeburg (Hitzacker)", "18", 479, 550, "472,6–550"], ["Lauenburg Schleuse / Revierzentrale Magdeburg", "22", 550, 571, "550–571"], ["Geesthacht Schleuse", "02", 571, 607.5, "571–607,5"], ["Hamburg Port Traffic", "74", 607.5, 638.98, "607,5–639"], ["Hamburg Port Traffic (Anmeldung ab 100 m Länge)", "14", 607.5, 607.5, ""], ["Schleuse Tiefstack", "11", 618, 618, ""], ["Hamburg Port Traffic (Anmeldung ab 100 m Länge)", "14", 638.9, 638.9, ""], ["Brunsbüttel Elbe Traffic", "68", 638.98, 703.6, "639–703,6"], ["Kiel Kanal I (Schleuse Brunsbüttel)", "13", 696.9, 696.9, ""], ["Cuxhaven Elbe Traffic", "71", 703.6, 760.57, "703,6 bis See"], ["Cuxhaven Port", "69", 724, 724, ""]],
  RVK: [["Rothensee Schleuse", "79", 0, 5.6, "0–5,6"], ["Niedrigwasserschleuse Magdeburg", "63", 4.8, 4.8, ""]],
  VKN: [["Minden Schleuse", "22", 0, 1.3, "0–1,29"]],
  SE: [["Hamburg Port Traffic", "74", 608, 624.55, "608–624,5"], ["Harburg Lock", "13", 615.2, 615.2, ""], ["Kattwyk Bridge", "13", 618.9, 618.9, ""], ["Rethe Bridge", "13", 621.7, 621.7, ""]],
  UW: [["Bremen Weser Traffic", "81", 1.37, 15, "1,4–15"], ["Bremen Weser Traffic", "78", 15, 25.2, "15–25,2"], ["Bremen Weser Traffic", "19", 25.2, 36.3, "25,2–36,3"], ["Bremerhaven Weser Traffic", "21", 36.3, 48, "36,3–48"], ["Bremerhaven Weser Traffic", "82", 48, 60.6, "48–60,6"], ["Bremerhaven Weser Traffic", "05", 60.6, 64.9, "60,6–64,9"], ["Fischereihafen Lock", "10", 65.6, 65.6, ""], ["Bremerhaven Weser Traffic", "07", 64.9, 77.8, "64,9–77,8"], ["Bremerhaven Weser Traffic", "04", 77.8, 86.5, "77,8–86,5"]],
  HU: [["Hunte Traffic", "63", 0, 20.7, "0–Eisenbahnbrücke Elsfleth-Ohrt"], ["Bremen Weser Traffic", "19", 20.7, 24.96, "Elsfleth-Ohrt bis Weser"]],
  UE: [["Papenburg Lock", "13", 0.1, 0.1, ""], ["Ems Traffic", "15", 0, 38.9, "0–39"], ["Weener Bridge", "15", 6.9, 6.9, ""], ["Leer Bridge", "15", 15.1, 15.1, ""], ["Emden Lock", "13", 40.5, 40.5, ""], ["Ems Traffic", "74", 38.9, 109.59, "39 bis See"]]
};
// Schleusen: km, Name, Kammern (nutzbare Länge und Breite nach EuRIS, auf ganze Meter gerundet; leer = nicht bekannt)
const GW_SCHLEUSEN = {
  DEK: [[14.8, "Henrichenburg/Waltrop", [[90, 12], [190, 12]]], [71.6, "Münster", [[67, 9], [165, 10], [223, 12]]], [109.3, "Bevergern", [[163, 10]]], [112.5, "Rodde", [[163, 10]]], [117.9, "Altenrheine", [[190, 12]]], [126.7, "Venhaus", [[67, 9], [163, 10]]], [134.5, "Hesselte", [[67, 9], [163, 10]]], [137.8, "Gleesen", [[163, 10]]], [158.1, "Varloh", [[153, 12], [163, 10]]], [163.9, "Meppen", [[100, 12], [165, 12]]], [174.2, "Hüntel", [[165, 10], [225, 12]]], [185.9, "Hilter", [[165, 10], [165, 12]]], [195.1, "Düthe", [[165, 10], [165, 12]]], [205.9, "Bollingerfähr", [[163, 10], [165, 12]]], [212.6, "Herbrum", [[165, 10], [165, 12]]]],
  DHK: [[37, "Hamm", [[82, 10]]], [40.4, "Werries", [[102, 12]]]],
  VKN: [[0.5, "Minden", [[85, 10], [139, 12.5]]]],
  WE: [[134.8, "Hameln", []], [213.1, "Petershagen", [[215, 12]]], [231, "Schlüsselburg", [[214, 12]]], [250.2, "Landesbergen", [[221, 12]]], [275.4, "Drakenburg", [[223, 12]]], [308.3, "Dörverden", [[85, 12], [225, 12]]], [327.1, "Langwedel", [[214, 12]]], [362.2, "Hemelingen", [[225, 12]]]],
  ESK: [[60.6, "Uelzen", [[185, 12], [190, 12]]], [106.1, "Lüneburg Hebewerk", [[100, 12]]]],
  KUK: [[1.9, "Oldenburg", [[105, 12]]], [64.8, "Dörpen", [[102, 12]]]],
  NE: [[6.2, "Feudenheim", [[105, 12], [190, 12]]], [17.7, "Schwabenheim", [[108, 12]]], [26.1, "Heidelberg", [[110, 12]]], [30.9, "Neckargemünd", [[108, 12]]], [39.3, "Neckarsteinach", [[108, 12]]], [47.7, "Hirschhorn", [[108, 12]]], [61.4, "Rockenau", [[108, 12]]], [72.2, "Guttenbach", [[110, 12]]], [85.9, "Neckarzimmern", [[110, 12]]], [93.9, "Gundelsheim", [[110, 12]]], [103.9, "Kochendorf", [[110, 12]]], [113.6, "Heilbronn", [[110, 12]]], [117.5, "Horkheim", [[110, 12]]], [125.2, "Lauffen", [[109, 12]]], [136.2, "Besigheim", [[106, 12]]], [143, "Hessigheim", [[110, 12]]], [150.1, "Pleidelsheim", [[110, 12]]], [157.6, "Marbach", [[110, 12]]], [165, "Poppenweiler", [[110, 12]]], [172, "Aldingen", [[110, 12]]], [176.3, "Hofen", [[110, 12]]], [182.7, "Cannstatt", [[110, 12]]], [186.5, "Untertürkheim", [[110, 12]]], [189.5, "Obertürkheim", [[110, 12]]], [194, "Esslingen", [[110, 12]]], [194.8, "Oberesslingen", [[110, 12]]], [199.6, "Deizisau", [[110, 12]]]],
  MA: [[3.2, "Kostheim", [[215, 15], [339, 12]]], [15.5, "Eddersheim", [[215, 15], [216, 12]]], [28.6, "Griesheim", [[214, 15], [216, 12]]], [38.5, "Offenbach", [[110, 12], [230, 13]]], [53.2, "Mühlheim", [[300, 12]]], [63.9, "Krotzenburg", [[300, 12], [302, 12]]], [77.9, "Kleinostheim", [[298, 12]]], [92.9, "Obernau", [[299, 12]]], [101.2, "Wallstadt", [[300, 12]]], [113.1, "Klingenberg", [[301, 12]]], [122.4, "Heubach", [[300, 12]]], [133.9, "Freudenberg", [[300, 12]]], [147.1, "Faulbach", [[300, 12]]], [160.5, "Eichel", [[300, 12]]], [174.5, "Lengfurt", [[300, 12]]], [185.9, "Rothenfels", [[298, 12]]], [200.7, "Steinbach", [[299, 12]]], [219.5, "Harrbach", [[299, 12]]], [232.3, "Himmelstadt", [[300, 12]]], [241.2, "Erlabrunn", [[299, 12]]], [252.5, "Würzburg", [[293, 12]]], [258.8, "Randersacker", [[165, 12]]], [269, "Goßmannsdorf", [[168, 12]]], [275.6, "Marktbreit", [[164, 12]]], [284.1, "Kitzingen", [[115, 12]]], [295.3, "Dettelbach", [[168, 12]]], [300.4, "Gerlachshausen", [[170, 12]]], [316.2, "Wipfeld", [[170, 12]]], [323.6, "Garstadt", [[112, 12]]], [332.1, "Schweinfurt", [[114, 12]]], [345.2, "Ottendorf", [[169, 12]]], [359.7, "Knetzgau", [[169, 12]]], [367.3, "Limbach", [[113, 12]]], [380.7, "Viereth", [[290, 12]]]],
  WDK: [[1.8, "Friedrichsfeld", [[112, 12], [222, 12]]], [13.3, "Hünxe", [[112, 12], [222, 12]]], [30.5, "Dorsten", [[112, 12], [220, 12]]], [49.4, "Flaesheim", [[112, 12], [222, 12]]], [55.9, "Ahsen", [[112, 12], [222, 12]]], [59.3, "Datteln", [[112, 12], [222, 12]]]],
  MO: [[1.9, "Koblenz", [[122, 12], [170, 12]]], [20.8, "Lehmen", [[170, 12]]], [37.1, "Müden", [[170, 12]]], [59.4, "Fankel", [[170, 12], [210, 12]]], [78.4, "St.-Aldegund", [[170, 12]]], [103, "Enkirch", [[170, 12]]], [123.8, "Zeltingen", [[170, 12], [230, 12]]], [141.5, "Wintrich", [[170, 12]]], [166.2, "Detzem", [[170, 12]]], [195.8, "Trier", [[170, 12]]], [212.8, "Grevenmacher", []], [229.9, "Stadtbredimus-Palzem", []]],
  RHK: [[0.8, "Duisburg-Meiderich", [[190, 12]]], [5.7, "Oberhausen", [[190, 12]]], [23.3, "Gelsenkirchen", [[190, 12]]], [31.3, "Wanne-Eickel", [[163, 10], [190, 12]]], [37.1, "Herne-Ost", [[190, 12]]]],
  RVK: [[0.7, "Rothensee", [[190, 12]]]],
  MLK: [[174.2, "Anderten", [[220, 12]]], [236.9, "Sülfeld", [[223, 12], [225, 12]]], [325.1, "Hohenwarthe", [[190, 12]]]],
  EL: [[585.9, "Geesthacht", [[221, 24]]]],
  EJ: [[0.19, "Emden, Kesselschleuse", [[33, 6.2]]], [20.04, "Rahe", [[33, 6.2]]], [29.96, "Wiesens", [[33, 6.2]]], [41.51, "Upschört", [[33, 6.2]]], [43.52, "Wiesede", [[33, 6.2]]], [65.23, "Mariensiel", [[33, 6.2]]], [72.1, "Wilhelmshaven, Seeschleuse", []]]
};
// ----- Rechnen mit Kilometern über mehrere Gewässer -----
const gwIst = k => k != null && k > 5000;
const gwNr = k => gwIst(k) ? Math.floor(k / 10000) : 0;                         // 0 = Rhein
function gwKm(id, km){ const i = GW_NR[id], g = GW[i]; return 10000 * i + (g.auf ? 5000 - km : 1000 + km); }
function gwEcht(k){ if (!gwIst(k)) return k; const i = gwNr(k), r = k - 10000 * i; return Math.round((GW[i].auf ? 5000 - r : r - 1000) * 1000) / 1000; }   // echter Kilometer auf der Tafel
function gwName(k){ return gwIst(k) ? GW[gwNr(k)].name : 'Rhein'; }
const gwZahl = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
// „km 590“ am Rhein, sonst „Mosel-km 51,6“; bis = Ende des Bereichs auf demselben Gewässer
function kmWo(k, bis){
  if (!gwIst(k)) return 'km ' + kmText(k) + (bis != null ? '–' + kmText(bis) : '');
  const a = gwEcht(k), b = bis != null ? gwEcht(bis) : null;
  return gwName(k) + '-km ' + (b == null ? gwZahl(a) : gwZahl(Math.min(a, b)) + '–' + gwZahl(Math.max(a, b)));
}
function kmWoRhein(k){ return gwIst(k) ? kmWo(k) : 'Rhein-km ' + kmText(k); }
function kmSprechen(k){ return (gwIst(k) ? gwName(k) + ' Kilometer ' : 'Rheinkilometer ') + zahlSprech(gwEcht(k)); }
const GW_LINKS = GW_KNOTEN.map(([a, ka, b, kb]) => [gwKm(a, ka), b === 'RH' ? kb : gwKm(b, kb)]);
// Kürzester Weg als Teilstücke [[von, bis], …], je Gewässer eins. Nur Rhein: ein Stück wie bisher.
function gwWege(k1, k2){
  if (k1 == null || k2 == null) return null;
  if (gwNr(k1) === gwNr(k2)) return [[k1, k2]];
  let best = null;
  const geh = (ort, weg, laenge, war) => {
    if (best && laenge >= best.laenge) return;
    if (gwNr(ort) === gwNr(k2)){ const l = laenge + Math.abs(k2 - ort); if (!best || l < best.laenge) best = {laenge: l, weg: [...weg, [ort, k2]]}; return; }
    for (const [x, y] of GW_LINKS) for (const [a, b] of [[x, y], [y, x]])
      if (gwNr(a) === gwNr(ort) && !war.includes(gwNr(b))) geh(b, [...weg, [ort, a]], laenge + Math.abs(a - ort), [...war, gwNr(b)]);
  };
  geh(k1, [], 0, [gwNr(k1)]);
  return best && best.weg.filter((t, i, l) => l.length === 1 || Math.abs(t[1] - t[0]) > 0.001);
}
const gwTeile = s => s.teile && s.teile.length ? s.teile : [[s.start, s.ziel]];
const gwLaenge = teile => teile.reduce((l, [a, b]) => l + Math.abs(b - a), 0);
// Weg in km vom Start der Strecke bis zum Punkt k; null = liegt nicht auf der Strecke. Vor dem Start und hinter dem Ziel wird weitergezählt.
function gwWeg(s, k){
  if (!s || k == null) return null;
  const T = gwTeile(s); let vor = 0, nah = null;
  for (let i = 0; i < T.length; i++){
    const [a, b] = T[i], len = Math.abs(b - a);
    if (gwNr(a) === gwNr(k)){
      const w = b >= a ? k - a : a - k;
      if ((w >= 0 || i === 0) && (w <= len || i === T.length - 1)) return vor + w;
      if (w < 0 && w > -3) nah = vor; else if (w > len && w < len + 3) nah = vor + len;   // knapp neben einer Abzweigung
    }
    vor += len;
  }
  return nah;
}
// Ort auf der Strecke nach w km
function gwOrtBei(s, w){
  const T = gwTeile(s);
  for (let i = 0; i < T.length; i++){ const [a, b] = T[i], len = Math.abs(b - a); if (w <= len || i === T.length - 1) return a + (b >= a ? w : -w); w -= len; }
}
// Geht es an dieser Stelle der Strecke zu Tal?
function gwTal(s, k){
  const T = gwTeile(s), t = T.find(([a, b]) => gwNr(a) === gwNr(k) && k >= Math.min(a, b) - 0.5 && k <= Math.max(a, b) + 0.5) || T.find(([a]) => gwNr(a) === gwNr(k)) || T[0];
  return t[1] > t[0];
}
// Überschneidung eines Abschnitts mit der Strecke: [Anfang, Ende] in Fahrtrichtung oder null
function gwSchnitt(teile, von, bis){
  for (const [a, b] of teile){
    if (gwNr(a) !== gwNr(von)) continue;
    const lo = Math.max(Math.min(a, b), Math.min(von, bis)), hi = Math.min(Math.max(a, b), Math.max(von, bis));
    if (hi > lo) return b >= a ? [lo, hi] : [hi, lo];
  }
  return null;
}
const gwAbschnitt = (id, a, b) => { const x = gwKm(id, a), y = gwKm(id, b); return {von: Math.min(x, y), bis: Math.max(x, y)}; };

// ----- Listen für die App -----
const GW_SCHLEUSEN_LISTE = Object.entries(GW_SCHLEUSEN).flatMap(([id, l]) => l.map(([km, name, kammern]) => ({name, km: gwKm(id, km), kammern})));
function gwOrteListe(){
  const o = [];
  GW.forEach(g => { if (!g) return;
    const l = (GW_ORTE[g.id] || []).map(([km, name, lat, lon]) => ({name, km: gwKm(g.id, km), gw: g.id, ...(lat ? {lat, lon} : {})})).concat((GW_SCHLEUSEN[g.id] || []).map(([km, name]) => ({name: 'Schleuse ' + name.replace(/ Hebewerk$/, ' (Hebewerk)'), km: gwKm(g.id, km), gw: g.id})));
    o.push(...l.sort((a, b) => gwEcht(a.km) - gwEcht(b.km))); });
  return o;
}
function gwFunkListe(){
  return Object.entries(GW_FUNK).flatMap(([id, l]) => l.map(([ruf, kanal, von, bis, amtlich]) => {
    const a = gwAbschnitt(id, von, bis);
    return [GW[GW_NR[id]].name, von === bis ? 'km ' + String(von).replace('.', ',') : 'zu hören km ' + amtlich, ruf, kanal, a.von, a.bis, von !== bis];
  })).sort((a, b) => a[4] - b[4]);
}
const GW_HW = GW_MARKEN.map(([id, a, b, pegel, anzeige, ...m]) => {
  const x = {...gwAbschnitt(id, a, b), id, pegel, anzeige, sperre: m[m.length - 1]};
  if (id === 'MO') Object.assign(x, {m1: m[0] || null, m2: m[1] || null}); else x.m1 = m[0] || null;
  return x;
});
function gwHwText(h, w, wo){
  const t = {MO: ['nur mit Sprechfunk, möglichst in der Flussmitte, zu Tal höchstens 20 km/h.', 'Talfahrt nur noch, wenn genug Maschinenleistung da ist (höchstens 2,7 t je kW).']}[h.id] || ['möglichst weit vom Ufer bleiben, zu Tal nur so schnell wie nötig.'];
  if (w >= h.sperre) return {stufe: 'rot', text: '🌊 <b>Höchster Schifffahrtswasserstand erreicht</b> – ' + wo + (h.id === 'EL' ? ': Mit der Einstellung der Schifffahrt ist zu rechnen.' : ': Schifffahrt in diesem Abschnitt verboten.')};
  if (h.m2 && w >= h.m2) return {stufe: 'rot', text: '🌊 <b>Hochwassermarke II erreicht</b> – ' + wo + ': ' + t[1]};
  if (h.m1 && w >= h.m1) return {stufe: 'orange', text: '🌊 <b>Hochwassermarke I überschritten</b> – ' + wo + ' (Sperrung bei ' + h.sperre + ' cm): ' + t[0]};
  if (w >= (h.m1 || h.sperre) - 30) return {stufe: 'orange', text: '🌊 Nahe der Hochwassermarke – ' + wo + ' (Marke bei ' + (h.m1 || h.sperre) + ' cm).'};
  return null;
}
// Begegnen: auf den Kanälen und auf dem Main bis Aschaffenburg Backbord an Backbord (BinSchStrO §§ 11.06, 15.06), sonst weist der Bergfahrer den Weg (§ 6.04)
const GW_BEGEGNUNG = [
  ['MO', 0, 242.2, 'tafel', 'Mosel'], ['NE', 0, 201.5, 'tafel', 'Neckar'], ['MA', 0, 83.5, 'kanal', 'Main bis Hafen Aschaffenburg'], ['MA', 83.5, 387.4, 'tafel', 'Main ab Hafen Aschaffenburg'],
  ['RHK', 0, 45.6, 'kanal', 'Rhein-Herne-Kanal'], ['WDK', 0, 60.23, 'kanal', 'Wesel-Datteln-Kanal'], ['DHK', 0, 47.2, 'kanal', 'Datteln-Hamm-Kanal'], ['DEK', 0, 164, 'kanal', 'Dortmund-Ems-Kanal'], ['DEK', 164, 225.8, 'tafel', 'Ems unterhalb Meppen'],
  ['KUK', 0, 69.63, 'kanal', 'Küstenkanal'], ['MLK', 0, 325.7, 'kanal', 'Mittellandkanal'], ['RVK', 0, 5.6, 'kanal', 'Rothenseer Verbindungskanal'], ['VKN', 0, 1.29, 'kanal', 'Verbindungskanal Nord'], ['ESK', 0, 115.18, 'kanal', 'Elbe-Seitenkanal'],
  ['WE', 0, 366.7, 'tafel', 'Weser'], ['EL', 0, 607.5, 'tafel', 'Elbe'],
  ['EL', 607.5, 760.57, 'see', 'Elbe ab Hamburg'], ['SE', 608, 624.55, 'see', 'Süderelbe und Köhlbrand'], ['UW', 0, 136.21, 'see', 'Unterweser'], ['HU', 0, 24.96, 'see', 'Hunte'], ['UE', 0, 109.59, 'see', 'Unterems'], ['JA', 1.5, 56.66, 'see', 'Jade'], ['EJ', 0, 72.3, 'kanal', 'Ems-Jade-Kanal']
].map(([id, a, b, art, ort]) => ({...gwAbschnitt(id, a, b), art, ort}));

// ----- Seeschifffahrtsstraßen und Hafen Hamburg -----
const GW_SEE = {EL: 607.5, SE: 608, UW: 0, HU: 0, UE: 0, JA: 1.5};   // ab diesem Kilometer Ebbe und Flut
// Fahrtgebiete nach BinSchUO Anhang I: [Gewässer, von, bis, Zone]. Kilometer der Grenzlinien aus der Karte, auf etwa 1 km genau.
const GW_ZONEN = [['EL', 638.98, 727, '2'], ['EL', 727, 760.57, '1'], ['UW', 1.3, 82, '2'], ['UW', 82, 136.21, '1'], ['HU', 0, 24.96, '2'], ['UE', 0, 71, '2'], ['UE', 71, 109.59, '1'], ['JA', 1.5, 24, '2'], ['JA', 24, 56.66, '1']];
// Pegel mit Ebbe und Flut: [Gewässer, km, Name bei PEGELONLINE, Anzeige, mittleres Hochwasser, mittleres Niedrigwasser in cm]
const GW_TIDE = [['EL', 623.1, 'HAMBURG ST. PAULI', 'Hamburg St. Pauli', 711, 347], ['EL', 654.9, 'STADERSAND', 'Stadersand', 684, 368], ['EL', 674, 'GLÜCKSTADT', 'Glückstadt', 662, 375], ['EL', 724, 'CUXHAVEN STEUBENHÖFT', 'Cuxhaven', 655, 363], ['UW', 0, 'GROSSE WESERBRÜCKE', 'Bremen, Große Weserbrücke', 758, 335], ['UW', 17.8, 'VEGESACK', 'Vegesack', 739, 340], ['UW', 39.2, 'BRAKE', 'Brake', 712, 316], ['UW', 66.6, 'BHV ALTER LEUCHTTURM', 'Bremerhaven', 686, 308], ['HU', 0.5, 'OLDENBURG-DRIELAKE', 'Oldenburg-Drielake', 722, 447], ['HU', 17.8, 'HUNTEBRÜCK', 'Huntebrück', 716, 365], ['UE', 0.4, 'PAPENBURG', 'Papenburg', 692, 325], ['UE', 14.8, 'LEERORT', 'Leerort', 682, 325], ['UE', 40.5, 'EMDEN NEUE SEESCHLEUSE', 'Emden', 650, 320], ['JA', 4.1, 'WHV NEUER VORHAFEN', 'Wilhelmshaven', 679, 308]];
// Wasserstand jetzt und das nächste Hoch-/Niedrigwasser, geschätzt aus der letzten gemessenen Tide
async function gwTide(name){
  const r = await fetch('https://www.pegelonline.wsv.de/webservices/rest-api/v2/stations/' + encodeURIComponent(name) + '/W/measurements.json?start=P1DT3H', {cache: 'no-store'}); if (!r.ok) throw new Error(r.status);
  return gwTideAus((await r.json()).map(x => ({t: Date.parse(x.timestamp), w: x.value})).filter(x => x.t && isFinite(x.w)), Date.now());
}
function gwTideAus(l, jetzt){
  const letzte = l[l.length - 1]; if (!letzte || jetzt - letzte.t > 3 * 36e5) throw new Error('veraltet');
  const TIDE = 745 * 60000, F = 3 * 36e5;
  // Hoch- bzw. Niedrigwasser: höchster/niedrigster Wert im Umkreis von 3 Stunden, der danach auch wirklich gedreht hat
  const extrem = v => { let e = null; for (const x of l){ if (x.t - l[0].t < F || letzte.t - x.t < 36e5) continue; if (l.every(y => Math.abs(y.t - x.t) > F || v * y.w <= v * x.w)) e = x; }
    if (!e) return null; let t = e.t; while (t < jetzt) t += TIDE; return new Date(t); };
  const vor = l.filter(x => letzte.t - x.t >= 14 * 60000).pop() || l[0];
  return {w: Math.round(letzte.w), trend: Math.sign(Math.round(letzte.w - vor.w)), hw: extrem(1), nw: extrem(-1)};
}
const gwSeeTeile = teile => (teile || []).map(([a, b]) => { const g = GW[gwNr(a)]; return g && GW_SEE[g.id] != null ? gwSchnitt([[a, b]], gwKm(g.id, GW_SEE[g.id]), gwKm(g.id, g.bis)) : null; }).filter(Boolean);
// Hinweise für die berechnete Strecke: Zone, Tiefe, Wasserstände
async function gwSeeHtml(teile){
  const see = gwSeeTeile(teile); if (!see.length) return '';
  const zone = z => GW_ZONEN.filter(x => x[3] === z).map(([id, a, b]) => gwSchnitt(teile, gwKm(id, a), gwKm(id, b))).filter(Boolean).map(t => kmWo(t[0], t[1]));
  const z1 = zone('1'), z2 = zone('2');
  const tide = [], ohne = see.map(t => { const g = GW[gwNr(t[0])], M = GW_MASSE[g.id] || [];
    M.forEach(x => { const u = x.tide && gwSchnitt([t], gwKm(g.id, x.von), gwKm(g.id, x.bis)); if (u) tide.push(kmWo(u[0], u[1]) + ': ' + x.tide); });
    const ab = Math.max(GW_SEE[g.id], ...M.map(x => x.bis)); return ab >= g.bis - 0.2 ? null : gwSchnitt([t], gwKm(g.id, ab), gwKm(g.id, g.bis)); }).filter(Boolean);
  let h = '<br><b>🌊 Ebbe und Flut</b>' + tide.map(t => '<br><span class="orange">⚠️ Tiefgang ' + t + '.</span>').join('') + (!ohne.length ? '' : '<br><span class="orange">❗ Wassertiefe hier nicht eingerechnet: ' + ohne.map(t => kmWo(t[0], t[1])).join(', ') + '. Tide vorher prüfen (<a href="https://www.bsh.de" target="_blank" rel="noopener">BSH</a>, <a href="https://www.elwis.de" target="_blank" rel="noopener">ELWIS</a>).</span>');
  if (z1.length) h += '<br><span class="rot">⛔ Zone 1 (See): ' + z1.join(', ') + '. Nur mit Schiffsattest für Zone 1.</span>';
  if (z2.length) h += '<br><span class="orange">⚠️ Zone 2: ' + z2.join(', ') + '. Schiffsattest muss Zone 2 abdecken, beim Patent die Berechtigung für diese Strecke prüfen.</span>';
  const P = GW_TIDE.filter(p => see.some(([a, b]) => { const k = gwKm(p[0], p[1]); return k >= Math.min(a, b) - 2 && k <= Math.max(a, b) + 2; }));
  const w = (await Promise.all(P.map(async p => { try { return [p, await gwTide(p[2])]; } catch(e) { return null; } }))).filter(Boolean);
  if (w.length) h += w.map(([p, x]) => '<div class="zeile" style="font-size:15px"><span>' + p[3] + ' (' + kmWo(gwKm(p[0], p[1])) + ')</span><span>' + x.w + ' cm ' + (x.trend > 0 ? '↗ steigt' : x.trend < 0 ? '↘ fällt' : '→') + '</span></div><div class="klein">' + (x.hw ? 'Nächstes Hochwasser ca. ' + zeitText(x.hw) + ', ' : '') + (x.nw ? 'Niedrigwasser ca. ' + zeitText(x.nw) + '. ' : '') + 'Im Mittel ' + p[4] + ' / ' + p[5] + ' cm.</div>').join('') + '<div class="klein">Zeiten geschätzt aus der letzten gemessenen Tide (plus 12 Std. 25 Min.), Wind kann sie verschieben. Amtlich ist die Vorhersage des BSH.</div>';
  return h;
}

// ----- Karte: Linien und Lage (gewaesser.json) -----
let gwDaten = null, gwRaster = null, gwLauf = null;
function gwLaden(){
  if (gwDaten) return Promise.resolve(gwDaten);
  return gwLauf = gwLauf || fetch('gewaesser.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    gwRaster = new Map();
    for (const id in d.wasser){
      const w = d.wasser[id], n = w.km.length / 3; w.p = [];
      for (let i = 0; i < n; i++) w.p.push({km: gwKm(id, w.km[i * 3]), lat: w.km[i * 3 + 1], lon: w.km[i * 3 + 2]});
      for (let i = 0; i + 1 < n; i++) for (const q of [w.p[i], w.p[i + 1]]){
        const z = Math.floor(q.lat / 0.01) + ':' + Math.floor(q.lon / 0.01); if (!gwRaster.has(z)) gwRaster.set(z, new Set()); gwRaster.get(z).add(w.p[i]);
      }
      w.p.forEach((q, i) => { q.nach = w.p[i + 1] || null; });
    }
    return gwDaten = d;
  }).catch(e => { gwLauf = null; throw e; });
}
// Nächste Stelle auf einem der neuen Gewässer: {km, d}, höchstens etwa 1 km weit weg
function gwSuche(la, lo){
  if (!gwDaten) return null;
  const y = Math.floor(la / 0.01), x = Math.floor(lo / 0.01), c = Math.cos(la * Math.PI / 180), mLa = 111195, mLo = mLa * c; let best = null;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of gwRaster.get((y + i) + ':' + (x + j)) || []){
    const q = p.nach; if (!q) continue;
    const ax = (p.lon - lo) * mLo, ay = (p.lat - la) * mLa, bx = (q.lon - lo) * mLo, by = (q.lat - la) * mLa, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy);
    if (!best || d < best.d) best = {km: p.km + t * (q.km - p.km), d};
  }
  return best;
}
// Unterläufe und See: dort ist das Wasser breit und Häfen liegen weiter weg, darum bis 4 km neben der Linie
function gwSucheSee(la, lo){
  if (!gwDaten || la < 53.05 || lo < 6.3 || lo > 10.2) return null;
  const c = Math.cos(la * Math.PI / 180); let best = null;
  for (const g of GW){
    const s = g && GW_SEE[g.id]; if (s == null) continue;
    for (const p of gwDaten.wasser[g.id].p){ if (gwEcht(p.km) < s) continue; const d = Math.hypot(p.lat - la, (p.lon - lo) * c) * 111195; if (d < 4000 && (!best || d < best.d)) best = {km: p.km, d}; }
  }
  return best;
}
// Kilometer am Standort, wenn er auf einem der neuen Gewässer liegt; sonst null (dann gilt der Rhein)
function gwHier(la, lo){
  let g = gwSuche(la, lo); if (!g || g.d > 700) g = gwSucheSee(la, lo); if (!g) return null;
  if (typeof netz !== 'undefined' && netz && netz.rhein){   // nahe der Mündung: Ist der Rhein näher?
    const c = Math.cos(la * Math.PI / 180), nah = 1500 / 111195;
    for (let k = 0; k < netz.rhein.length; k += 2){
      const a = netz.rhein[k], b = netz.rhein[k + 1], ay = netz.lat[a] - la, ax = (netz.lon[a] - lo) * c; if (Math.abs(ay) > nah || Math.abs(ax) > nah) continue;
      const dy = netz.lat[b] - netz.lat[a], dx = (netz.lon[b] - netz.lon[a]) * c, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0;
      if (Math.hypot(ax + t * dx, ay + t * dy) * 111195 <= g.d) return null;
    }
  }
  return g.km;
}
function gwLage(k){
  const w = gwDaten && gwDaten.wasser[GW[gwNr(k)].id]; if (!w) return {km: k};
  const P = w.p, auf = P[0].km < P[P.length - 1].km; let a = 0, b = P.length - 1;
  while (b - a > 1){ const m = (a + b) >> 1; if ((P[m].km <= k) === auf) a = m; else b = m; }
  const p = P[a], q = P[b], t = q.km === p.km ? 0 : Math.max(0, Math.min(1, (k - p.km) / (q.km - p.km)));
  return {lat: p.lat + (q.lat - p.lat) * t, lon: p.lon + (q.lon - p.lon) * t, km: k};
}
// Neue Linien an das Rhein-Netz hängen. Der Rhein selbst bleibt Punkt für Punkt gleich.
function gwAnNetz(lat, lon, kanten){
  if (!gwDaten) return {lat, lon, kanten};
  lat = lat.slice(); lon = lon.slice(); kanten = kanten.slice();
  const nr = new Map(); lat.forEach((a, i) => nr.set(a.toFixed(4) + ',' + lon[i].toFixed(4), i));
  const knoten = (a, o) => { const s = a.toFixed(4) + ',' + o.toFixed(4); let i = nr.get(s); if (i === undefined){ i = lat.length; nr.set(s, i); lat.push(+a.toFixed(4)); lon.push(+o.toFixed(4)); } return i; };
  for (const id in gwDaten.wasser) for (const l of gwDaten.wasser[id].linien){
    let vor = null; for (let i = 0; i + 1 < l.length; i += 2){ const k = knoten(l[i], l[i + 1]); if (vor !== null && vor !== k) kanten.push(vor, k); vor = k; }
  }
  return {lat, lon, kanten};
}
// Meldungen: Lage aus den ISRS-Codes, die der Abruf mitliefert („MO12.3“)
function gwMeldungWasser(e){   // welche der neuen Gewässer nennt die Meldung?
  if (!/^(DE|LU)$/.test(e.land || '')) return [];
  const t = (e.wasser || '') || (e.titelOrig || ''); return GW.filter(g => g && !/Verbindungskanal/.test(g.name) && new RegExp('(^|[^\\p{L}-])' + (g.id === 'SE' ? '(S(ü|ue)derelbe|K(ö|oe)hlbrand)' : g.name) + '($|[^\\p{L}-])', 'iu').test(t));
}
const gwEinfach = t => String(t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/st\.[- ]/g, 'sankt ').replace(/[^a-z0-9]+/g, ' ').trim();
const GW_ALLGEMEIN = /^(strassen|eisenbahn|bahn|fussgaenger|rad|weg|wege)?bruecken?(anlage)?$|^(schleuse|schleusengebiet|schleusengruppe|kammer|nordkammer|suedkammer|ostkammer|westkammer|grosse|kleine|neue|alte|hafen|blockage|clearance|height|special|caution|changed|service|partial|obstruction|limitations|announcement|multiple|waterways|berthing|anchoring|traffic|direction|passing|alternate|others|wash|waves|sankt|stadthafen|schutzhafen|kanal|elbe|weser|unterweser|hunte|ems|unterems|jade|main|mosel|neckar)$/;
function gwMeldungKm(e){
  if (e.gw && e.gw.length) return e.gw.map(s => { const m = /^([A-Z]+)([\d.]+)$/.exec(s); return m && GW_NR[m[1]] ? gwKm(m[1], +m[2]) : null; }).filter(k => k != null);
  // ohne Code: Kilometer aus der Meldung, sonst Name der Schleuse, Brücke oder des Hafens
  if (/\bRhein\b(?!-)/.test((e.wasser || '') || (e.titelOrig || ''))) return [];
  const w = gwMeldungWasser(e); if (w.length !== 1) return [];
  const g = w[0], km = (e.km || []).filter(k => k >= g.von && k <= g.bis); if (km.length) return km.map(k => gwKm(g.id, k));
  const t = gwEinfach((e.titelOrig || '').replace(/^[^-–]*[-–]\s/, '')), woerter = t.split(' ').filter(x => x.length > 4 && !GW_ALLGEMEIN.test(x));
  const sch = (GW_SCHLEUSEN[g.id] || []).find(x => (' ' + t + ' ').includes(' ' + gwEinfach(x[1].replace(/ Hebewerk| \(.*/, '').split('/')[0]) + ' '));
  const alsBruecke = /bruecke/.test(t), br = alsBruecke && woerter.length && gwDaten && gwDaten.wasser[g.id].br.find(b => { const n = gwEinfach(b[1]); return woerter.every(x => n.includes(x)); });
  if (br) return [gwKm(g.id, br[0])];
  if (sch) return [gwKm(g.id, sch[0])];
  if (GW_SEE[g.id] != null && g.id !== 'EL') return [];   // Hafenstädte sind viele Kilometer lang: lieber auf dem ganzen Gewässer zeigen als am falschen Kilometer
  const ort = woerter.length && (GW_ORTE[g.id] || []).find(x => woerter.includes(gwEinfach(x[1]).split(' ')[0])); return ort ? [gwKm(g.id, ort[0])] : [];
}
function gwWetterpunkte(teile){
  const o = [];
  teile.forEach(([a, b]) => { if (!gwIst(a)) return; const n = Math.max(1, Math.round(Math.abs(b - a) / 40)); for (let i = 0; i <= n; i++){ const k = a + (b - a) * i / n, l = gwLage(k); if (l.lat != null) o.push({name: kmWo(k), km: k, lat: +l.lat.toFixed(2), lon: +l.lon.toFixed(2)}); } });
  return o;
}

// ----- Passt das Schiff durch? Länge, Breite und Brücken auf der Strecke -----
// mehr(k) = so viele Meter liegt der heutige Wasserstand unter dem höchsten Schifffahrtswasserstand (nur wo ein Pegel dafür taugt, sonst null)
function gwPasst(teile, s, mehr){
  const L = +(s && s.laenge) || 0, B = +(s && s.breite) || 0, H = +(s && s.hoehe) || 0, m2 = v => v.toFixed(2).replace('.', ',') + ' m';
  const verband = /verband|koppel|schub/i.test((s && s.typ) || ''), rot = [], orange = [], gut = [];
  let bruecken = 0, tiefste = null; const grob = [], tief = [], hoch = [];
  for (const [a, b] of teile){
    const g = GW[gwNr(a)];
    if (g){
      for (const x of GW_MASSE[g.id] || []){
        const w = gwAbschnitt(g.id, x.von, x.bis), t = gwSchnitt([[a, b]], w.von, w.bis); if (!t || !L || !B) continue;
        const liste = verband && x.v.length ? x.v : x.f, ok = liste.some(q => L <= q[0] && B <= q[1]), wo = kmWo(t[0], t[1]);
        if (!ok) rot.push(wo + ': zugelassen sind höchstens ' + liste.map(q => gwMass(q[0]) + ' × ' + gwMass(q[1]) + ' m').join(' oder ') + ', dein Schiff hat ' + gwMass(L) + ' × ' + gwMass(B) + ' m.');
        else if (x.bug && L > x.bug) orange.push(wo + ': über ' + x.bug + ' m Länge nur mit aktiver Bugsteuerung.');
      }
      for (const x of GW_SCHLEUSEN[g.id] || []){
        if (!gwSchnitt([[a, b]], gwKm(g.id, x[0]) - 0.01, gwKm(g.id, x[0]) + 0.01) || !x[2].length || !L) continue;
        const max = Math.max(...x[2].map(q => q[0])); if (L > max) orange.push('Schleuse ' + x[1] + ' (' + kmWo(gwKm(g.id, x[0])) + '): EuRIS nennt nur ' + gwMass(max) + ' m nutzbare Kammerlänge. Vorher bei der Schleuse nachfragen.');
      }
    }
    const liste = !gwDaten ? [] : g ? gwDaten.wasser[g.id].br.map(q => [gwKm(g.id, q[0]), q[1], q[2], q[3] && g.id !== 'EL']) : gwDaten.rheinbruecken;
    for (const [k, name, h, genau] of liste){
      if (k < Math.min(a, b) || k > Math.max(a, b)) continue;
      bruecken++;
      // Kanal: Höhe gilt fest. Fluss: Höhe gilt beim höchsten Schifffahrtswasserstand, mit passendem Pegel auf heute umgerechnet.
      const plus = g && g.kanal ? null : (mehr ? mehr(k) : null), luft = h - H + (plus || 0), unsicher = genau ? 0 : 0.5;
      const was = (name || 'Brücke') + ' (' + kmWo(k) + ', ' + (genau ? m2(h) : 'rund ' + gwMass(Math.round(h * 10) / 10) + ' m') + (plus != null ? ', heute etwa ' + gwMass(Math.round((h + plus) * 10) / 10) + ' m' : '') + ')';
      if (!tiefste || h + (plus || 0) - unsicher < tiefste.h) tiefste = {h: h + (plus || 0) - unsicher, was, luft: luft - unsicher};
      if (!H) continue;
      if (luft + unsicher < 0){
        if ((g && g.kanal) || plus != null) tief.push([k, was, luft]);
        else hoch.push([k, was, luft]);
      }
      else if (luft - unsicher < 0) grob.push([k, h + (plus || 0)]);
      else if (luft - unsicher < 0.295) orange.push(was + ': nur ' + m2(luft - unsicher) + ' Luft.');
    }
  }
  // Zu niedrige Brücken je Gewässer in einer Zeile, die niedrigste zuerst
  const zeile = (l, ziel, text) => { const je = new Map(); l.forEach(x => { const n = gwNr(x[0]); if (!je.has(n)) je.set(n, []); je.get(n).push(x); });
    je.forEach((x, n) => { x.sort((p, q) => p[2] - q[2]); ziel.push((n ? GW[n].name : 'Rhein') + ': ' + (x.length === 1 ? x[0][1] + ' ist ' : x.length + ' Brücken zu niedrig, die niedrigste: ' + x[0][1] + ', ') + m2(-x[0][2]) + ' zu niedrig' + text); }); };
  zeile(tief, rot, ' für dein Schiff.');
  zeile(hoch, orange, ' bei höchstem Schifffahrtswasserstand. Bei normalem Wasser ist mehr Luft, vorher am Pegel oder bei der Schleuse prüfen.');
  if (grob.length){   // EuRIS rundet auf ganze Meter: eine Zeile je Gewässer
    const je = new Map(); grob.forEach(([k, h]) => { const n = gwNr(k); if (!je.has(n)) je.set(n, []); je.get(n).push(gwZahl(gwEcht(k)) + ' (rund ' + gwMass(Math.round(h * 10) / 10) + ' m)'); });
    je.forEach((l, n) => orange.push((l.length === 1 ? '1 Brücke ist' : l.length + ' Brücken sind') + ' knapp und nur mit gerundeter Höhe bekannt, bitte vorher genau prüfen: ' + (n ? GW[n].name : 'Rhein') + '-km ' + l.slice(0, 5).join(', ') + (l.length > 5 ? ' und ' + (l.length - 5) + ' weitere' : '') + '.'));
  }
  return {rot, orange, bruecken, tiefste, hoehe: H, gw: teile.some(t => gwIst(t[0])), rhein: teile.some(t => !gwIst(t[0])), nl: teile.some(t => !gwIst(t[0]) && Math.max(t[0], t[1]) > 866), geladen: !!gwDaten};
}
const gwZahl2 = v => v.toFixed(2).replace('.', ',');
const gwMass = v => String(Math.round(v * 100) / 100).replace('.', ',');
function gwPasstHtml(teile, s, mehr, tiefgang){
  // Beladen liegt das Schiff tiefer: Höhe um den Unterschied zum leeren Schiff verringern
  const tiefer = s && s.hoehe && s.tiefgang && tiefgang > s.tiefgang ? tiefgang - s.tiefgang : 0; if (tiefer) s = {...s, hoehe: s.hoehe - tiefer};
  const p = {...gwPasst(teile, s, mehr), tiefer}, li = (l, k) => l.slice(0, 8).map(x => '<br><span class="' + k + '" style="font-weight:normal">• ' + esc(x) + '</span>').join('') + (l.length > 8 ? '<br><span class="klein">und ' + (l.length - 8) + ' weitere Stellen</span>' : '');
  if (!p.geladen) return '<br><span class="orange">❗ Brücken und Schleusenmaße noch nicht geladen, dein Schiff wurde nicht abgeglichen.</span>';
  if (p.rot.length || p.orange.length || !p.hoehe){
    const f = p.rot.length ? 'gefahr' : 'warn', kopf = p.rot.length ? '⛔ <b>Dein Schiff passt hier nicht durch</b>' : p.orange.length ? '⚠️ <b>Durchfahrt vorher prüfen</b>' : '⚠️ <b>Brücken nicht geprüft</b>';
    return '<div style="background:var(--' + f + 'bg);border:2px solid var(--' + f + ');border-radius:8px;padding:8px;margin:8px 0">' + kopf + li(p.rot, 'rot') + li(p.orange, 'orange') +
      (p.hoehe ? '' : '<br><span class="orange" style="font-weight:normal">• Die Höhe deines Schiffs fehlt in den Schiffsdaten.' + (p.tiefste ? ' Niedrigste Brücke: ' + esc(p.tiefste.was) + '.' : '') + '</span>') + gwPasstNote(p) + '</div>';
  }
  return '<div class="gruen" style="margin:8px 0">✅ ' + (p.gw ? 'Länge, Breite und Brückenhöhen passen' : 'Die Brückenhöhen passen') + (p.tiefste ? '. Niedrigste Brücke: ' + esc(p.tiefste.was) : '') + '.</div>' + gwPasstNote(p);
}
function gwPasstNote(p){
  return '<div class="klein">Brückenhöhen über dem höchsten Schifffahrtswasserstand bzw. oberen Kanalstand (ELWIS, EuRIS), an der Elbe über dem Bemessungswasserstand. In Hamburg, Bremen, an Hunte und Unterems nennt EuRIS den Bezug nicht, dort mit Ebbe und Flut rechnen. Gerechnet mit ' + (p.hoehe ? gwZahl2(p.hoehe) + ' m Höhe über Wasser (' + (p.tiefer ? 'bei deinem aktuellen Tiefgang' : 'leeres Schiff') + ').' : 'der Höhe aus den Schiffsdaten.') + (p.rhein ? ' Am Rhein auf den heutigen Pegel umgerechnet (Näherung).' : '') +
    (p.rhein ? ' Für den Rhein sind Länge, Breite und Schleusen nicht hinterlegt.' : '') + (p.nl ? ' Brücken in Holland und Belgien fehlen.' : '') + ' Maßgeblich sind BinSchStrO und die aktuellen Meldungen.</div>';
}
// ----- Zulässige Abladung auf den neuen Gewässern -----
// Liefert die engste Stelle {abl, ft, name, km} und die Abschnitte ohne festen Wert. pegel(name) = heutiger oder vorhergesagter Wert in cm.
function gwTiefe(teile, s, kiel, pegel, handwert){
  const L = +(s && s.laenge) || 0, B = +(s && s.breite) || 0, verband = /verband|koppel|schub/i.test((s && s.typ) || ''); let engste = null; const offen = [], ohnePegel = [], hand = [];
  for (const [a, b] of teile){
    const g = GW[gwNr(a)]; if (!g) continue;
    for (const x of GW_MASSE[g.id] || []){
      const w = gwAbschnitt(g.id, x.von, x.bis), t = gwSchnitt([[a, b]], w.von, w.bis); if (!t) continue;
      const wo = kmWo(t[0], t[1]); let abl = null, ft = null, amtlich = false;
      if (x.wasser){
        if (!(handwert > 0)){ offen.push(wo); continue; }
        ft = handwert; abl = ft - kiel; hand.push(wo);
      } else if (x.pegel){ const p = pegel(x.pegel); if (p == null){ ohnePegel.push(wo); continue; } ft = x.ft + (p - x.glw) / 100; abl = ft - kiel; }
      else if (x.ft){ ft = x.ft; abl = ft - kiel; }
      else if (x.abl){ abl = x.abl; amtlich = true; }
      else { const l = verband && x.v.length ? x.v : x.f, q = l.filter(q => L <= q[0] && B <= q[1]).sort((m, n) => n[2] - m[2])[0] || l.reduce((m, n) => n[2] < m[2] ? n : m); abl = q[2]; amtlich = true; }
      if (!engste || abl < engste.abl) engste = {abl, ft, name: wo, w: null, erf: null, gw: true, amtlich};
    }
  }
  return {engste, offen, ohnePegel, hand};
}

// ----- Flusssohle auf der Mosel: Wasserspiegel aus den Schleusenpegeln, dazwischen geradlinig -----
// [km Unterpegel, Name, Nullpunkt m, km Oberpegel, Name, Nullpunkt m] je Schleuse. Oberhalb von etwa km 78 unterscheidet der Dienst die Höhen nicht mehr, dort bleibt das Relief grau.
const GW_SPIEGEL = [[1.9, 'Koblenz UP', 58.025, 2.111, 'Koblenz OP', 63.075], [20.37, 'Lehmen UP', 63.081, 21.04, 'Lehmen OP', 63.081], [36.8, 'Müden UP', 70.516, 37.47, 'Müden OP', 70.516], [58.9, 'Fankel UP', 77.022, 59.7, 'Fankel OP', 77.022], [78.1, 'Sankt Aldegund UP', 84.022, 78.48, 'Sankt Aldegund OP', 84.022]];
const gwPegelWerte = {};
let gwPegelZeit = 0;
async function gwPegelHolen(){
  if (Date.now() - gwPegelZeit < 14 * 60000) return;
  gwPegelZeit = Date.now();
  await Promise.all(GW_SPIEGEL.flatMap(p => [p[1], p[4]]).map(async n => { try { const x = await poReihe(encodeURIComponent(n)); gwPegelWerte[n] = {w: x.w, zeit: +x.zeit}; } catch(e) {} }));
  if (Object.keys(gwPegelWerte).length) sohleNeuerPegel();
}
function gwSpiegel(la, lo){
  const g = gwSuche(la, lo); if (!g || g.d > 350 || gwNr(g.km) !== GW_NR.MO) return null;
  const k = gwEcht(g.km), wert = (n, null0) => { const v = gwPegelWerte[n]; return v && Date.now() - v.zeit < 12 * 36e5 ? null0 + v.w / 100 : null; };
  for (let i = 0; i + 1 < GW_SPIEGEL.length; i++){
    const u = GW_SPIEGEL[i], o = GW_SPIEGEL[i + 1]; if (k < u[3] || k > o[0]) continue;
    const a = wert(u[4], u[5]), b = wert(o[1], o[2]); if (a === null || b === null) return null;
    const s = Math.max(a, a + (b - a) * (k - u[3]) / (o[0] - u[3])); return {spiegel: s, ufer: s + 0.6};
  }
  return null;
}
