# Abgleich der Relief-Farben mit den Höhenlinien entlang der Mosel (nur zum Messen, gehört nicht zur App)
import json, math, io, re, urllib.request, urllib.parse, sys
from PIL import Image
import numpy as np
U='https://via.bund.de/wsv/inspire/el/wms?SERVICE=WMS&VERSION=1.3.0&CRS=EPSG:25832&'
def utm(la,lo):
    a=6378137;f=1/298.257222101;e2=f*(2-f);k0=.9996;r=math.pi/180;p=la*r;l=(lo-9)*r;s=math.sin(p);c=math.cos(p);t=math.tan(p)**2;ep=e2/(1-e2);C=ep*c*c;A=l*c;N=a/math.sqrt(1-e2*s*s)
    M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*math.sin(4*p)-(35*e2**3/3072)*math.sin(6*p))
    return 500000+k0*N*(A+(1-t+C)*A**3/6+(5-18*t+t*t+72*C-58*ep)*A**5/120), k0*(M+N*math.tan(p)*(A*A/2+(5-t+9*C+4*C*C)*A**4/24+(61-58*t+t*t+600*C-330*ep)*A**6/720))
def hol(q):
    for n in range(4):
        try: return urllib.request.urlopen(U+q,timeout=60).read()
        except Exception as e: f=e
    raise f
W=[]
for i in ['MO','MA','NE','RHK','WDK','DHK','DEK','KUK','MLK','WE','EL','ESK']:
    P=[]
    for w in json.load(open('roh/%s.json'%i))['wege']:
        g=w['g'];P+=[(g[j],g[j+1]) for j in range(0,len(g)-1,2)]
    P.sort();w=[]
    for p in P:
        if all(math.hypot((p[0]-q[0])*111,(p[1]-q[1])*69)>(9 if i in('EL','MLK') else 6) for q in w): w.append(p)
    W+=[(i,)+p for p in w]
print(len(W),'Orte',flush=True)
aus=[]
def eins(arg):
    try: return punkt(*arg)
    except Exception as e: return [['F',arg[0],arg[1],arg[2],str(e)[:60]]]
G=600;S=600
def punkt(fl,la,lo):
    aus=[]
    x,y=utm(la,lo);bb='BBOX=%.2f,%.2f,%.2f,%.2f&WIDTH=%d&HEIGHT=%d'%(x-G/2,y-G/2,x+G/2,y+G/2,S,S)
    try:
        R=np.array(Image.open(io.BytesIO(hol('REQUEST=GetMap&LAYERS=Relief&STYLES=&FORMAT=image/png&TRANSPARENT=true&'+bb))).convert('RGBA')).astype(float)
        L=np.array(Image.open(io.BytesIO(hol('REQUEST=GetMap&LAYERS=ContourLine&STYLES=Hoehenlinien&FORMAT=image/png&TRANSPARENT=true&'+bb))).convert('RGBA'))
    except Exception as e: return [['F',fl,la,lo,str(e)[:60]]]
    if (R[...,3]>0).mean()<.05: return [['LEER',fl,round(la,4),round(lo,4)]]
    ys,xs=np.nonzero(L[...,3]>120);n=0
    if not len(ys): return [['OHNE',fl,round(la,4),round(lo,4)]]
    rng=np.random.RandomState(1)
    for i in rng.permutation(len(ys))[:9]:
        a,b=int(ys[i]),int(xs[i])
        if not(6<a<S-6 and 6<b<S-6): continue
        F=R[a-3:a+4,b-3:b+4]
        if (F[...,3]==0).any(): continue
        t=hol('REQUEST=GetFeatureInfo&LAYERS=ContourLine&QUERY_LAYERS=ContourLine&STYLES=Hoehenlinien&FORMAT=image/png&INFO_FORMAT=text/plain&FEATURE_COUNT=3&I=%d&J=%d&%s'%(b,a,bb)).decode('utf8','ignore')
        h=[float(v) for v in re.findall(r'elev[:=]\s*\'?([\d.]+)',t)]
        if len(set(h))!=1: continue
        q=F[...,0]/np.maximum(1,F[...,1])
        aus.append([h[0],round(float(F[...,0].mean()),2),round(float(F[...,1].mean()),2),round(float(F[...,2].mean()),2),fl,round(la,4),round(lo,4)])
    return aus
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(eins,W): aus+=r
print('WERTE '+json.dumps(aus))
