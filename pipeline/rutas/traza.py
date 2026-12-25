import pickle,json,re,sys,numpy as np,math,difflib
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from red import norm,O,KX,KY
XY,E=pickle.load(open('red.pkl','rb')); N=len(XY)
NUM={'uno':'1','primero':'1','dos':'2','segundo':'2','tres':'3','tercero':'3','cuatro':'4','cuarto':'4','cinco':'5','quinto':'5','seis':'6','sexto':'6','siete':'7','septimo':'7','septima':'7','ocho':'8','octavo':'8','octava':'8','nueve':'9','diez':'10','once':'11','doce':'12','trece':'13','quince':'15','dieciseis':'16','dieciocho':'18','veinte':'20','cero':'0'}
VAC={'prolongacion','miguel','costilla','avenida','sur','norte','oriente','poniente','i'}
def tk(s):
    r=[NUM.get(w,w) for w in norm(s)]; q=[w for w in r if len(w)>1 or w.isdigit()]; return q or r
U=np.array([e[0] for e in E]);V=np.array([e[1] for e in E]);LEN=np.array([e[2] for e in E]);OW=np.array([e[3] for e in E])
CF={'service':1.6,'residential':1.05,'unclassified':1.05,'unknown':1.3,'living_street':1.2}
FC=np.array([CF.get(e[4],1.) for e in E])
NOM=sorted({x for e in E for x in e[5]}); NT=[tk(n) for n in NOM]; NI={n:i for i,n in enumerate(NOM)}
EN=[[NI[x] for x in e[5]] for e in E]
# dos sentidos por tramo
IDX=np.r_[np.arange(len(E)),np.arange(len(E))]; A=np.r_[U,V]; B=np.r_[V,U]; REV=np.r_[np.zeros(len(E),bool),np.ones(len(E),bool)]
CTR=np.where((REV&(OW[IDX]==1))|(~REV&(OW[IDX]==-1)),4.,1.)
W0=LEN[IDX]*FC[IDX]*CTR
def grafo(sel,w):
    a,b,i=A[sel],B[sel],np.flatnonzero(sel) if sel.dtype==bool else sel
    o=np.lexsort((w,b,a)); a,b,i,w=a[o],b[o],i[o],w[o]; k=np.r_[True,(a[1:]!=a[:-1])|(b[1:]!=b[:-1])]
    return a[k],b[k],i[k],w[k]
ga,gb,gi,gw=grafo(np.ones(len(A),bool),W0)
GM={(x,y):z for x,y,z in zip(ga.tolist(),gb.tolist(),gi.tolist())}
def corre(a,b,w,d,lim=np.inf):
    f=np.flatnonzero(np.isfinite(d)); M=csr_matrix((np.r_[w,d[f]+1e-3],(np.r_[a,np.full(len(f),N)],np.r_[b,f])),shape=(N+1,N+1))
    D,P=dijkstra(M,indices=N,return_predecessors=True,limit=lim); return D[:N],P[:N]
cache={}
ALIAS=[({'carretera','tampico','mante'},['Carretera Federal Número 80','Boulevard Altamira','Avenida de la Industria','Altamira','Carretera Tampico-Mante','Carretera Tampico-Ciudad Mante','Carretera Ciudad Mante-Tampico']),
({'antigua','mante'},['Sexta Avenida','Calle Antiguo Camino Tampico-Mante']),({'puerto','industrial'},['Avenida Puerto Industrial','Calle Puerto Industrial','Carretera Puerto Industrial','Boulevard Julio Rodolfo Moctezuma']),
({'transito','pesado'},['Carretera Libramiento Altamira']),({'primex'},['Boulevard Primex','Calle Primex - Lerdo de Tejada']),({'prolongacion','hidalgo'},['Avenida Miguel Hidalgo y Costilla','Avenida Hidalgo','Boulevard Altamira']),({'miguel','hidalgo'},['Avenida Hidalgo','Avenida Miguel Hidalgo y Costilla']),
({'aldama'},['Carretera Las Flores-Altamira','Boulevard de los Rios'])]
def pega(q):
    q=tuple(q)
    if q in cache: return cache[q]
    r={}
    for i,t in enumerate(NT):
        if not t or not q: continue
        def cu(x,y): return sum(1 for a in x if any(a==b or (len(a)>4 and len(b)>4 and difflib.SequenceMatcher(None,a,b).ratio()>=.84) for b in y))
        # descarte rápido
        if not any(a[:2]==b[:2] or a[1:4]==b[1:4] for a in q for b in t): continue
        qa=[x for x in q if x not in VAC] or q; ta=[x for x in t if x not in VAC] or t
        c1,c2=cu(qa,ta),cu(ta,qa)
        if not c1 or not c2: continue
        s=(c1+c2)/(len(qa)+len(ta))
        if s>=.99: s=1. if sorted(q)==sorted(t) else .97
        if c1==len(qa) and qa[-1] in ta[-2:] and len(ta)<=len(qa)+3: s=max(s,.84)
        if 'privada' in t and 'privada' not in q: s*=.6
        if s>=.6: r[i]=s
    sq=set(norm(' '.join(q)))|set(q)
    for cl,ns in ALIAS:
        if cl<=sq and not('antigua' in sq and 'antigua' not in cl):
            for n in ns:
                if n in NI: r[NI[n]]=max(r.get(NI[n],0),.97)
    cache[q]=r; return r
def tramos(q):
    r=pega(q)
    if not r: return None
    s=np.array([max((r.get(n,0) for n in ns),default=0) for ns in EN]); return s
def cruce(a,b):
    sa,sb=tramos(tk(a)),tramos(tk(b))
    if sa is None or sb is None: return []
    na=set(np.r_[U[sa>.7],V[sa>.7]].tolist()); nb=set(np.r_[U[sb>.7],V[sb>.7]].tolist())
    if na&nb or not na or not nb: return list(na&nb)
    from scipy.spatial import cKDTree
    a,b=np.array(sorted(na)),np.array(sorted(nb)); d,i=cKDTree(XY[a]).query(XY[b]); m=d.min()
    return [int(b[j]) for j in np.flatnonzero(d<=m+60)] if m<2500 else []
import os; GAP=1.; CALLE=float(os.environ.get('CALLE','.07')); SALTO=float(os.environ.get('SALTO','900'))
def sigue(pasos,ini=None,fin=None):
    """pasos: nombres en orden. Devuelve lista de tramos (idx,rev) por paso."""
    d=np.zeros(N) 
    if ini: d=np.full(N,SALTO*2.5); d[ini]=0
    H=[]
    for q in pasos:
        s=tramos(q)
        if s is None: H.append(None); continue
        g,Pg=corre(ga,gb,gw*GAP,d)
        sel=np.flatnonzero(s[IDX]>0); w=W0[sel]*np.where(s[IDX[sel]]>=.95,CALLE,np.where(s[IDX[sel]]>=.8,CALLE*1.7,CALLE*4))
        a,b,i,w=grafo(sel,w)
        D,P=corre(a,b,w,g)
        x=D[a]+w; o=np.lexsort((x,b)); bb=b[o]; k=np.r_[True,bb[1:]!=bb[:-1]]; r=o[k]
        n=np.full(N,np.inf); via=np.full(N,-1); n[b[r]]=x[r]; via[b[r]]=r
        nx=np.minimum(n,d+SALTO); H.append((Pg,P,via,a,b,i,n<=d+SALTO)); d=nx
    if fin:
        g,Pg=corre(ga,gb,gw*GAP,d); v=min(fin,key=lambda z:g[z]); 
        if g[v]>d.min()+4000: fin=None
    if not fin: v=int(np.argmin(d)); g=d; Pg=None
    costo=float(g[v]); R=[]
    def hueco(P,v,et):
        while P[v]!=N and P[v]>=0: u=int(P[v]); R.append((GM[(u,v)],et)); v=u
        return v
    if Pg is not None: v=hueco(Pg,v,-1)
    for k in range(len(H)-1,-1,-1):
        h=H[k]
        if h is None: continue
        Pg,P,via,a,b,i,usa=h
        if not usa[v]: continue
        r=via[v]; R.append((int(i[r]),k)); v=int(a[r]); EM={(x,y):z for x,y,z in zip(a.tolist(),b.tolist(),i.tolist())}
        while P[v]!=N and P[v]>=0: u=int(P[v]); R.append((EM[(u,v)],k)); v=u
        v=hueco(Pg,v,-1)
    return R[::-1],costo
def linea(R):
    out=[]
    for z,_ in R:
        c=E[IDX[z]][6]; c=c[::-1] if REV[z] else c
        out.append(c if not out else c[1:])
    return np.vstack(out) if out else np.zeros((0,2))
def ll(c): return [[round(float(x/KX+O[0]),5),round(float(y/KY+O[1]),5)] for x,y in c]
