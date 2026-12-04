# Holt die Seezeichen (Tonnen, Baken, Tafeln, Kilometertafeln) entlang der ganzen Strecke
# einmal aus OpenStreetMap (Overpass API) und speichert sie in zeichen.json.
# Die App liest dann nur noch diese Datei – unabhängig davon, ob Overpass gerade überlastet ist.
# Aufruf:  python holen-zeichen.py
import json, time, urllib.request, urllib.parse

SERVER = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter',
          'https://overpass.private.coffee/api/interpreter']
# Rechtecke (Süd, West, Nord, Ost) entlang der Strecke Rheinfelden – Rotterdam/Antwerpen/Amsterdam
GEBIETE = [
    (47.50, 7.50, 49.00, 8.40), (49.00, 8.10, 50.10, 8.60), (49.90, 7.50, 50.50, 8.30),
    (50.30, 6.60, 51.50, 7.70), (51.40, 5.80, 52.00, 6.80), (51.60, 4.00, 52.10, 5.90),
    (51.15, 3.95, 51.75, 4.60), (51.90, 4.70, 52.45, 5.40),
]
ARTEN = {'beacon_lateral', 'buoy_lateral', 'beacon_cardinal', 'buoy_cardinal', 'beacon_special_purpose',
         'buoy_special_purpose', 'beacon_isolated_danger', 'buoy_isolated_danger', 'buoy_safe_water',
         'notice', 'distance_mark'}

def bild(t):
    # muss zu dreiZeichenBild() in index.html passen
    typ = t.get('seamark:type', '')
    farbe = t.get('seamark:' + typ + ':colour', '').split(';')[0]
    if typ == 'notice':
        f = t.get('seamark:notice:function', '')
        return 'z_tafel_blau' if f in ('information', 'recommendation') else 'z_tafel_rot'
    if typ == 'distance_mark':
        return 'z_km'
    art = 'tonne' if typ.startswith('buoy') else 'bake'
    if 'cardinal' in typ: return 'z_' + art + '_gelbschwarz'
    if 'isolated_danger' in typ: return 'z_' + art + '_rotschwarz'
    if farbe in ('red', 'green', 'yellow'): return 'z_' + art + '_' + {'red': 'rot', 'green': 'gruen', 'yellow': 'gelb'}[farbe]
    if 'special' in typ: return 'z_' + art + '_gelb'
    return 'z_' + art + '_rot'

def zusatz(t):
    # Kilometertafel: die Zahl; Tafel: die Schildart (z. B. "no_overtaking"), damit die App das passende Bild zeichnet
    typ = t.get('seamark:type', '')
    if typ == 'distance_mark':
        km = (t.get('seamark:distance_mark:distance') or t.get('distance') or '').replace(',', '.').strip()
        try: return ('%g' % float(km)).replace('.', ',')
        except ValueError: return ''
    if typ == 'notice':
        return t.get('seamark:notice:category', '').split(';')[0]
    return ''

def ohne_hektometer(liste):
    # 100-m-Tafeln stehen in OpenStreetMap oft nur mit ihrer Ziffer 1–9. Erkennbar daran, dass in unter 300 m
    # eine Tafel mit anderer Zahl steht (echte Kilometertafeln stehen 1000 m auseinander).
    import math
    km = [z for z in liste if z[2] == 'z_km' and len(z) > 3]
    def abstand(a, b): return math.hypot((a[0] - b[0]) * 111320 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 111320)
    weg = set()
    for a in km:
        if a[3].isdigit() and 1 <= int(a[3]) <= 9 and any(b is not a and b[3] != a[3] and abstand(a, b) < 300 for b in km):
            weg.add(id(a))
    return [z for z in liste if id(z) not in weg]

def frage(q):
    for runde in range(6):
        for url in SERVER:
            try:
                req = urllib.request.Request(url, data=urllib.parse.urlencode({'data': q}).encode(),
                                             headers={'User-Agent': 'Rhein-Navigation-Datenabruf/1.0'})
                with urllib.request.urlopen(req, timeout=120) as r:
                    j = json.load(r)
                if 'elements' in j and not (j.get('remark') and not j['elements']):
                    return j['elements']
            except Exception as e:
                print('  ', url.split('/')[2], 'Fehler:', str(e)[:60])
        time.sleep(20 * (runde + 1))
    raise SystemExit('Overpass nicht erreichbar, später nochmal versuchen.')

gesehen, liste = set(), []
for g in GEBIETE:
    print('Gebiet', g)
    q = '[out:json][timeout:110][bbox:%s];node["seamark:type"];out;' % ','.join(map(str, g))
    for e in frage(q):
        t = e.get('tags', {})
        if e['id'] in gesehen or t.get('seamark:type') not in ARTEN: continue
        if t.get('seamark:distance_mark:category') == 'not_installed': continue   # gedachter Punkt in der Flussmitte, keine echte Tafel
        gesehen.add(e['id'])
        z = [round(e['lon'], 6), round(e['lat'], 6), bild(t)]
        extra = zusatz(t)
        if z[2] == 'z_km' and ',' in extra: continue   # 100-m-Tafeln braucht die App nicht
        if extra: z.append(extra)
        liste.append(z)
    print('  bisher', len(liste), 'Zeichen')
    time.sleep(5)

liste = ohne_hektometer(liste)
with open('zeichen.json', 'w', encoding='utf-8') as f:
    json.dump({'stand': time.strftime('%Y-%m-%d'), 'quelle': 'OpenStreetMap-Mitwirkende (ODbL)', 'z': liste}, f, separators=(',', ':'))
print('Fertig:', len(liste), 'Zeichen in zeichen.json')
import collections
print(collections.Counter(z[3] for z in liste if len(z) > 3 and z[2] != 'z_km').most_common(60))
