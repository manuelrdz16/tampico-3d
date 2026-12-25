import json,sys,os
T=json.load(open('tabla39.json')); km=lambda k: float(T[k][2][-1]) if k in T else None
fs=[f for f in ['n1.json','n3.json','l1.json','l2.json','l3.json','n2.json']+sys.argv[1:] if os.path.exists(f)]
B={}
def nota(d,k):
    a=[d.get(s) for s in('ida','vta')]
    if not all(isinstance(x,dict) for x in a): return None
    t=sum(x['km'] for x in a); h=sum(x['hueco'] for x in a)/max(t,.01); f=sum(len(x['falta']) for x in a)/max(1,sum(x['n'] for x in a)); g0,g1=[sum(x['giros'][i] for x in a) for i in(0,1)]; r=t/km(k) if km(k) else None
    e=abs(r-1) if r else .1
    return dict(t=round(t,1),r=r and round(r,2),h=round(h,2),f=round(f,2),g=round(g0/max(g1,1),2),n=e*1.5+h*.6+f*.8+(1-g0/max(g1,1))*.4)
for f in fs:
    for k,d in json.load(open(f)).items():
        q=nota(d,k)
        if q and (k not in B or q['n']<B[k][0]['n']): B[k]=(q,f,d)
ok=[k for k,(q,f,d) in B.items() if (q['r'] is None or .87<=q['r']<=1.13) and q['h']<.3 and q['g']>=.7]
print(len(B),'buenas',len(ok))
for k,(q,f,d) in B.items():
    if k not in ok: print(k,q,f,d['ida']['falta'][:4],d['vta']['falta'][:4])
json.dump({k:dict(q=q,d=d,ok=k in ok) for k,(q,f,d) in B.items()},open('mejor.json','w'))
