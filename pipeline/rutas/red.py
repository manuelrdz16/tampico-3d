import pyarrow.parquet as pq, shapely, numpy as np, re, unicodedata, pickle, math
from shapely.ops import substring
KX,KY=103.0*1000,110.75*1000
O=(-97.8574,22.2159)
def m(c): c=np.asarray(c,float); return np.c_[(c[:,0]-O[0])*KX,(c[:,1]-O[1])*KY]
AB={'av':'','avenida':'','avda':'','calle':'','blvd':'','boulevard':'','bulevar':'','blv':'','prol':'prolongacion','priv':'privada','carr':'carretera','calz':'calzada','de':'','del':'','la':'','las':'','los':'','el':'','lic':'','licenciado':'','ingeniero':'','doctor':'','arquitecto':'','capitan':'','ciudad':'','numero':'','num':'','ing':'','dr':'','gral':'','general':'','profr':'','prof':'','profesor':'','y':'','gob':'','gobernador':'','don':'','cap':'','mtro':'',
'1o':'primero','1ro':'primero','1':'primero','primera':'primero','2a':'segundo','2':'segundo','segunda':'segundo','3a':'tercero','3':'tercero','tercera':'tercero','cuarta':'cuarto','4':'cuarto','5':'cinco','quinta':'quinto','sexta':'sexto','fco':'francisco','ma':'maria','gpe':'guadalupe','hgo':'hidalgo','cardenaz':'cardenas','gonzales':'gonzalez','heroe':'heroes','dunat':'dunant','ejto':'ejercito'}
def norm(s):
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn'); s=re.sub(r'[^a-z0-9 ]',' ',s)
    return [x for x in (AB.get(w,w) for w in s.split()) if x and len(x)>0]
if __name__=='__main__':
    T=pq.read_table('datos/crudos/segment.parquet',columns=['names','subtype','class','connectors','access_restrictions','geometry','road_flags']).to_pylist()
    ND={}; E=[]
    skip={'footway','steps','path','cycleway','pedestrian','track','bridleway'}
    for s in T:
        if s['subtype']!='road' or s['class'] in skip: continue
        g=shapely.from_wkb(s['geometry']); xy=m(g.coords); ls=shapely.LineString(xy)
        if xy[:,1].min()>75000 or ls.length<.1: continue
        nm=set()
        n=s['names']
        if n:
            if n['primary']: nm.add(n['primary'])
            for r in n['rules'] or []: nm.add(r['value'])
        ow=0
        for a in s['access_restrictions'] or []:
            w=a.get('when') or {}
            if a['access_type']=='denied' and w.get('heading') in('backward','forward') and not w.get('mode'): ow=1 if w['heading']=='backward' else -1
        cs=sorted(((c['at'],c['connector_id']) for c in s['connectors']),key=lambda c:c[0])
        for (a,ia),(b,ib) in zip(cs,cs[1:]):
            if b-a<1e-9: continue
            p=substring(ls,a,b,normalized=True)
            if p.geom_type!='LineString': continue
            for i,q in((ia,p.coords[0]),(ib,p.coords[-1])): ND.setdefault(i,(len(ND),q))
            E.append((ND[ia][0],ND[ib][0],p.length,ow,s['class'],tuple(sorted(nm)),np.array(p.coords)))
    XY=np.array([q for _,q in ND.values()]); print(len(ND),len(E),sum(1 for e in E if e[5]))
    pickle.dump((XY,E),open('red.pkl','wb'))
    import collections
    c=collections.Counter(e[3] for e in E); print(c)
    nn=sorted({x for e in E for x in e[5]}); print(len(nn)); open('nombres.txt','w').write('\n'.join(nn))
