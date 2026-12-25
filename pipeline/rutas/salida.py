import json,re,shapely,numpy as np,collections
from shapely.ops import linemerge
from traza import E,LEN,KX,KY,O
M=json.load(open('mejor.json')); A=json.load(open('acbtrazos.json')); C=json.load(open('con2026.json')); T=json.load(open('tabla39.json')); PS=json.load(open('pasos.json'))
csv=[l for l in open('csv.txt').read().split('\n') if 'Zona conurbada' in l]
import csv as c_
CS={r[2]:r for r in c_.reader(csv)}
num=lambda k:re.match(r'\d+',k).group(0)
con={num(a):(b,v) for a,b,v in C}
ACENT=[('AVIACION','AVIACIÓN'),('REVOLUCION','REVOLUCIÓN'),('HEROES','HÉROES'),('ECHEVERRIA','ECHEVERRÍA'),('CARDENAS','CÁRDENAS'),('CARD.GLZ','CÁRDENAS GONZÁLEZ'),('REFINERIA','REFINERÍA'),('POLVORIN','POLVORÍN'),('PANTEON','PANTEÓN'),('PEREZ','PÉREZ'),('MENDEZ','MÉNDEZ'),('LOPEZ','LÓPEZ'),('ESTACION','ESTACIÓN'),('CUAUHTEMOC','CUAUHTÉMOC'),('COLOCIO','COLOSIO'),('REV. VERDE','REVOLUCIÓN VERDE'),('FLORES MAGON','FLORES MAGÓN'),('SECCION','SECCIÓN'),('ARBOL ','ÁRBOL '),('KILOMETRO','KILÓMETRO'),('POLITECNICA','POLITÉCNICA'),('AGUILA','ÁGUILA'),('ARBOLEADAS','ARBOLEDAS'),('MADERA','MADERO'),('BATERIA7','BATERÍA 7'),('AMPLIACION','AMPLIACIÓN'),('LOPÉZ','LÓPEZ'),('LOPÉZ','LÓPEZ'),('GONZALEZ','GONZÁLEZ'),('JOSE','JOSÉ'),('REPUBLICA','REPÚBLICA'),('PUERTAS COLORADAS','PUERTAS COLORADAS'),('FOVISSTE','FOVISSSTE')]
def nombre(k):
    s=CS[k][3] if k in CS else M[k] if False else T[k][0]
    s=re.sub(r'\s+POR AV\. HIDALGO( Y AYUNTAMIENTO)?$|\s+POR AYUNTAMIENTO( Y AV\. HIDALGO)?$','',s.strip()); s=s.replace('U A T','UAT')
    for a,b in ACENT: s=re.sub(r'(?<![A-ZÁÉÍÓÚ])'+re.escape(a),b,s)
    s=re.sub(r'\s*[–-]\s*',', ',s); s=re.sub(r'\s+',' ',s)
    m={'UAT','CETIS','PEMEX','FOVISSSTE','UNAM','IMSS','II','MAUN'}; low={'DE','DEL','LA','LAS','LOS','EL','POR','Y'}
    pal=s.split(); o=' '.join(w if w.strip(',.') in m else w.lower() if w in low and i and not pal[i-1].endswith(',') else w.capitalize() for i,w in enumerate(pal)).strip(' .'); return o[0].upper()+o[1:]
def linea(l,tol=2.2):
    if len(l)<2: return []
    g=shapely.LineString([((x-O[0])*KX,(y-O[1])*KY) for x,y in l]).simplify(tol); p=[(round((x/KX+O[0])*1e5),round((y/KY+O[1])*1e5)) for x,y in g.coords]
    r=[*p[0]]; 
    for a,b in zip(p,p[1:]): r+=[b[0]-a[0],b[1]-a[1]]
    return r
TIPO=lambda k:(lambda s:'a' if 'AUTOMOVIL' in s or re.search(r'\bAUTO\b',s) else 'v' if re.search('VAN|URBAN',s) else 'b')(' '.join(map(str,T.get(k,['AUTOBUS'])))[0:400])
def lim(s):
    s=s.replace('Veite','Veinte').replace('Aol.','Col.').replace('Pasel','Paseo').replace('Escondico','Escondido').replace('Nivolás','Nicolás').replace('Morelos yu','Morelos y').replace('Godíns','Godínez').replace('Mpio. Atamira','Altamira').replace('S/D','')
    s=re.sub(r'\s+',' ',s).strip(' .,'); s=re.sub(r'\( ','(',s); return s
R=[]; red=collections.defaultdict(set)
ks=sorted({num(k) for k in M}|set(con)-{'130'},key=int)
rel=lambda q:q['r'] and .9<=q['r']<=1.1 and q['h']<=.36 and q['g']>=.66 and q['f']<.26
for n in ks:
    a='R'+n.zfill(3); r=dict(n=n,nombre=nombre(n if n in CS else n+'A' if n+'A' in CS else n),tipo=TIPO(n),con=con.get(n,(0,0))[1],nivel=0)
    var=[k for k in M if num(k)==n and M[k]['q']['r']]; b=min([k for k in var if M[k]['ok'] or k in('67','73','49','74','54')],key=lambda k:(k!=n,M[k]['q']['n']),default=None) or next((k for k in var if rel(M[k]['q'])),None)
    ed=[]
    if a in A: r.update(nivel=1,ida=linea(A[a]['linea']),km=round(A[a]['km'],1),parte=1 if A[a]['km']<.8*A[a]['tabla'] else 0); ed=A[a]['ed']
    elif b: d=M[b]['d']; r.update(nivel=2 if M[b]['ok'] or b in('67','73','49','74','54') else 3,ida=linea(d['ida']['linea']),vta=linea(d['vta']['linea']),km=M[b]['q']['t']); ed=d['ida']['ed']+d['vta']['ed']
    p=PS.get(n) or PS.get(n+'A') or {}
    c=CS.get(n); r['t1']=lim(c[4]) if c else ''; r['t2']=lim(c[5]) if c and c[5]!='S/D' else ''
    if not r['con']: r['sin']=1
    R.append(r)
    if r['con'] and r['nivel']:
        for e in set(ed): red[e].add(n)
g=collections.defaultdict(list)
for e,s in red.items(): g[tuple(sorted(s,key=int))].append(shapely.LineString(E[e][6]))
RED=[]
for s,l in g.items():
    q=linemerge(l) if len(l)>1 else l[0]
    for x in (q.geoms if q.geom_type=='MultiLineString' else [q]): RED.append([list(map(int,s)),linea([[px/KX+O[0],py/KY+O[1]] for px,py in x.coords],1.5)])
json.dump(dict(rutas=R,red=RED),open('web/public/datos/rutas.json','w'),ensure_ascii=False,separators=(',',':'))
print(collections.Counter((bool(r['con']),r['nivel']) for r in R),len(RED),collections.Counter(r['tipo'] for r in R))
import os; print(os.path.getsize('web/public/datos/rutas.json'))
for r in R: print(r['n'],r['nombre'],r['tipo'],r['con'],r['nivel'],r.get('km'),r['t1'][:40],'|',r['t2'][:40])
