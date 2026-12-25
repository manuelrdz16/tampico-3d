import re,json,math
t=open('acb.md').read()
ms=[m for m in re.finditer(r'\*\*Tabla (\d+) Derrotero de la Ruta (R\d+A?)\*\*',t)]
L=dict(re.findall(r'\n(R\d+A?) (\d+\.\d\d)\n',t[t.find('**Tabla 17 Longitud'):][:3000]))
end=t.find('**Tabla 47 ')
def dist(a,b): return math.hypot((a[0]-b[0])*110.75,(a[1]-b[1])*103.0)
R={}
for k,m in enumerate(ms):
    s=t[m.end():ms[k+1].start() if k+1<len(ms) else end]
    s=s.replace('\\','').replace('*',''); s=re.sub(r'\s+',' ',s); s=re.sub(r'- (?=9[78]\.)','-',s); s=re.sub(r'(?<=\d)\. (?=\d)','.',s); s=re.sub(r'(?<=-9[78]) \.','.',s)
    s=re.sub(r'(-9[78]|22) (\.\d)',r'\1\2',s)
    pts=[(m2.start(),float(m2.group(1)),float(m2.group(2))) for m2 in re.finditer(r'(2[123]\.\d+)(?: \d{1,3})? (-9[78]\.\d+)',s)]
    tr=[((a[1],a[2]),(b[1],b[2])) for a,b in zip(pts[::2],pts[1::2])]
    gaps=[dist(tr[i][1],tr[i+1][0]) for i in range(len(tr)-1)]
    la=len(re.findall(r'2[123]\.\d{3,}',s)); lo=len(re.findall(r'-9[78]\.\d{3,}',s))
    R[m.group(2)]=dict(tramos=tr)
    print(m.group(2),'tramos',len(tr),'impares',len(pts)%2,'lat/lon',la,lo,'recta km %.1f'%sum(dist(*x) for x in tr),'tabla',L.get(m.group(2)),'saltos',[(i,round(g,2)) for i,g in enumerate(gaps) if g>.05][:12])
json.dump(R,open('acb.json','w'))
