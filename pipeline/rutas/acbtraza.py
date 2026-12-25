import json,sys
from traza import *
from corre import mide
from multiprocessing import Pool
R=json.load(open('acb.json')); L={}
import re
t=open('acb.md').read()
for a,b in re.findall(r'\n(R\d+A?) (\d+\.\d\d)\n',t[t.find('**Tabla 17 Longitud'):][:1500]): L.setdefault(a,float(b))
ga2,gb2,gi2,gw2=ga,gb,gi,gw
def xy(p): return np.array([(p[1]-O[0])*KX,(p[0]-O[1])*KY])
from scipy.spatial import cKDTree
KT=cKDTree(XY)
def una(k):
    tr=R[k]['tramos']; W=[xy(tr[0][0])]+[xy(b) for a,b in tr]
    W=[w for w in W if KT.query(w)[0]<400]
    # quita puntos disparados: ida y vuelta de más de 3 km
    ok=[True]*len(W)
    for i in range(1,len(W)-1):
        a,b,c=W[i-1],W[i],W[i+1]
        if np.hypot(*(b-a))>1500 and np.hypot(*(b-c))>1500 and np.hypot(*(c-a))<.35*np.hypot(*(b-a)): ok[i]=False
    W=[w for w,o in zip(W,ok) if o]
    def cerca(w):
        i=KT.query_ball_point(w,70); 
        if len(i)<1: i=[int(KT.query(w)[1])]
        i=np.array(i); return i,np.hypot(*(XY[i]-w).T)*4
    i,c=cerca(W[0]); d=np.full(N,np.inf); d[i]=c; H=[]
    for w in W[1:]:
        g,P=corre(ga,gb,gw,d); i,c=cerca(w); n=np.full(N,np.inf); n[i]=g[i]+c; H.append(P); d=n
    v=int(np.argmin(d)); S=[]
    for q in range(len(H)-1,-1,-1):
        P=H[q]
        while P[v]!=N and P[v]>=0: u=int(P[v]); S.append((GM[(u,v)],q)); v=u
    S=S[::-1]
    # recorta rebotes: ir y volver por el mismo tramo menor a 120 m
    ch=True
    while ch:
        ch=False
        for j in range(len(S)-1):
            a,b=S[j][0],S[j+1][0]
            if IDX[a]==IDX[b] and a!=b and LEN[IDX[a]]<120: del S[j:j+2]; ch=True; break
    km=sum(LEN[IDX[z]] for z,_ in S)/1000
    return k,dict(km=km,tabla=L.get(k),malos=ok.count(False),linea=ll(linea(S)),ed=[int(IDX[z]) for z,_ in S],et=[q for _,q in S],W=[[round(float(w[0]/KX+O[0]),5),round(float(w[1]/KY+O[1]),5)] for w in W])
if __name__=='__main__':
    with Pool(2) as p: D=dict(p.imap_unordered(una,list(R)))
    json.dump(D,open('acbtrazos.json','w'))
    for k in R: r=D[k]; print(k,'%.1f km'%r['km'],'tabla',r['tabla'],'r=%.2f'%(r['km']/r['tabla']),'malos',r['malos'],len(r['linea']))
