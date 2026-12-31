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
m=json.load(open('mosel.json'));P=[]
for l in m['linien']:
    for i in range(0,len(l)-1,2): P.append((l[i],l[i+1]))
P.sort();W=[];aus=[]
for p in P:
    if all(math.hypot((p[0]-q[0])*111,(p[1]-q[1])*71)>3.2 for q in W): W.append(p)
print(len(W),'Orte')
G=600;S=600
for la,lo in W:
    x,y=utm(la,lo);bb='BBOX=%.2f,%.2f,%.2f,%.2f&WIDTH=%d&HEIGHT=%d'%(x-G/2,y-G/2,x+G/2,y+G/2,S,S)
    try:
        R=np.array(Image.open(io.BytesIO(hol('REQUEST=GetMap&LAYERS=Relief&STYLES=&FORMAT=image/png&TRANSPARENT=true&'+bb))).convert('RGBA')).astype(float)
        L=np.array(Image.open(io.BytesIO(hol('REQUEST=GetMap&LAYERS=ContourLine&STYLES=Hoehenlinien&FORMAT=image/png&TRANSPARENT=true&'+bb))).convert('RGBA'))
    except Exception as e: print('Fehler',la,lo,e);continue
    if (R[...,3]>0).mean()<.05: print('LEER',la,lo);continue
    ys,xs=np.nonzero(L[...,3]>120);n=0
    if not len(ys): continue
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
        aus.append([h[0],round(F[...,0].sum()/F[...,1].sum(),4),round(float(q.std()),4),round(la,4),round(lo,4)])
print('WERTE '+json.dumps(aus))
