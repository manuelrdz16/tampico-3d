import json,sys,time,os
from traza import *
from multiprocessing import Pool
P=json.load(open('pasos.json')); 
def esq(s):
    s=re.sub(r'\([^)]*\)?','',s); p=re.split(r'(?i) y | e | esquina | / |, ',s); 
    return cruce(p[0],p[1]) if len(p)>1 else []
def giros(R,ps):
    """compara izquierda/derecha del texto con lo trazado"""
    ok=n=0; prev=None
    for j in range(1,len(R)):
        a,b=R[j-1],R[j]
        k=b[1]
        if k>=0 and a[1]!=k and ps[k][1]:
            ca=linea([a]);cb=linea([b]); u=ca[-1]-ca[max(0,len(ca)-3)]; v=cb[min(len(cb)-1,2)]-cb[0]
            # rumbo de entrada: 2 tramos antes
            c=u[0]*v[1]-u[1]*v[0]; s=c/(np.hypot(*u)*np.hypot(*v)+1e-9)
            if abs(s)<.25: continue
            n+=1; ok+= (s>0)==(ps[k][1]=='I')
    return ok,n
def mide(R,ps):
    L=sum(LEN[IDX[z]] for z,_ in R); us={q for _,q in R if q>=0}; falta=[ps[i][0] for i in range(len(ps)) if i not in us]; hu=0
    for z,q in R:
        if q<0 or not any(x in pega(tuple(tk(ps[q][0]))) for x in EN[IDX[z]]): hu+=LEN[IDX[z]]
    return dict(km=L/1000,hueco=hu/1000,falta=falta,n=len(ps),giros=giros(R,ps),linea=ll(linea(R)),ed=[int(IDX[z]) for z,_ in R],et=[q for _,q in R])
def lazo(k):
    r=P[k]; a,b=r['ida'],r['vta']; 
    if not a: return k,None
    if not b: b=[(s,None) for s,_ in a[::-1]]
    t=esq(r['term'])
    try: R,c=sigue([tk(s) for s,_ in a+b],t or None,t or None)
    except Exception as e: return k,None
    j=next((i for i,(z,q) in enumerate(R) if q>=len(a)),len(R))
    # el hueco previo al primer paso de regreso va con el regreso
    while j>0 and R[j-1][1]<0: j-=1
    ra,rb=R[:j],[(z,q-len(a) if q>=0 else q) for z,q in R[j:]]
    if not ra or not rb: return k,None
    return k,dict(ida=mide(ra,a),vta=mide(rb,b))
def una(a):
    k,sen=a; r=P[k]; ps=r[sen]
    if len(ps)<1: return k,sen,None
    t,f=esq(r['term']),esq(r['fin']) if r['fin'] else []
    ini,fin=(t,f) if sen=='ida' else (f,t)
    try: R,c=sigue([tk(s) for s,_ in ps],ini or None,fin or None)
    except Exception as e: return k,sen,repr(e)
    if not R: return k,sen,'vacío'
    L=sum(LEN[IDX[z]] for z,_ in R); H=sum(LEN[IDX[z]] for z,q in R if q<0 ) 
    us={q for _,q in R if q>=0}; falta=[ps[i][0] for i in range(len(ps)) if i not in us]
    g=giros(R,ps)
    # 'hueco' lleva la etiqueta del paso: se mide aparte con el nombre
    hu=0
    for z,q in R:
        if q<0: hu+=LEN[IDX[z]]; continue
        s=pega(tuple(tk(ps[q][0]))); 
        if not any(x in s for x in EN[IDX[z]]): hu+=LEN[IDX[z]]
    return k,sen,dict(km=L/1000,hueco=hu/1000,falta=falta,n=len(ps),giros=g,ini=bool(ini),fin=bool(fin),linea=ll(linea(R)),ed=[int(IDX[z]) for z,_ in R],et=[q for _,q in R])
if __name__=='__main__':
    q=sys.argv[1:] or list(P); t0=time.time()
    D={}
    if os.environ.get('LAZO'):
        with Pool(int(os.environ.get('NP',4))) as p: O_=[(k,s,(d or {}).get(s)) for k,d in p.map(lazo,q,chunksize=1) for s in('ida','vta')]
    else:
        with Pool(int(os.environ.get('NP',4))) as p: O_=p.map(una,[(k,s) for k in q for s in('ida','vta')],chunksize=1)
    for k,s,r in O_: D.setdefault(k,{})[s]=r
    json.dump(D,open(os.environ.get('SAL','trazos.json'),'w'),default=lambda o:o.item())
    for k,d in D.items():
        print(k,*[(s,'%.1f km hueco %.1f falta %d/%d giros %d/%d %s%s'%(r['km'],r['hueco'],len(r['falta']),r['n'],*r['giros'],'',''),r['falta'][:6]) if isinstance(r,dict) else (s,r) for s,r in d.items()])
    print('%.0f s'%(time.time()-t0))
