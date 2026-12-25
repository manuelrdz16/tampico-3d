#!/usr/bin/env python3
"""Tiendas reconocibles de Tampico, Madero y Altamira -> web/public/datos/tiendas.json
Puntos: Overture places 2026-12-16 (~/work/raw/place.parquet) y los datos revisados a mano de grandes.json. Huellas: las del atlas.
Cada tienda toma una huella cercana al punto y mira a la calle principal más próxima. Lo que se supone queda marcado en `como`:
  huella  el modelo sustituye a la huella; local  va al frente de un edificio mayor, que se conserva; suelta  no había huella y se puso junto a la calle.
Marco local de la web: x este, z sur, metros de Mercator a la latitud del origen. Decímetros enteros en el archivo."""
import sys, os, re, json, math, collections, unicodedata
import numpy as np, shapely, pyarrow.parquet as pq
from shapely import affinity as af
W = os.path.expanduser('~/work/'); AQUI = os.path.dirname(os.path.abspath(__file__)); SAL = os.path.join(AQUI, '../../web/public/datos/tiendas.json')
O = (-97.8574, 22.2159); mx = lambda lo: (180+np.asarray(lo))/360; my = lambda la: (180-np.degrees(np.log(np.tan(np.pi/4+np.radians(la)/2))))/360
E = 1/(2*np.pi*6371008.8*math.cos(math.radians(O[1]))); OX, OY = mx(O[0]), my(O[1])
loc = lambda g: shapely.transform(g, lambda c: np.column_stack([(mx(c[:, 0])-OX)/E, (my(c[:, 1])-OY)/E]))
def geo(x, z): a, b = x*E+OX, z*E+OY; return round(float(a*360-180), 6), round(float(math.degrees(2*math.atan(math.exp(math.radians(180-b*360)))-math.pi/2)), 6)
sin = lambda s: unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower().strip()
P = np.array

# ---------- insumos
t = pq.read_table(W+'tmp_p2/edificios.parquet').to_pydict(); H = loc(shapely.from_wkb(t['wkb'])); hid, hh, ha = P(t['i']), P(t['h']), shapely.area(H); por = {i: k for k, i in enumerate(hid)}; TH = shapely.STRtree(H)
MITAD = dict(motorway=6.3, trunk=6.3, primary=5.4, secondary=4, tertiary=4, residential=2.7, unclassified=2.7, living_street=2.7, unknown=2.7); RANGO = dict(motorway=0, trunk=0, primary=0, secondary=1, tertiary=3, residential=9, unclassified=9, living_street=9, unknown=12)
seg = pq.read_table(W+'raw/segment.parquet').to_pylist(); via, cl, serv, nomv = [], [], [], []
for s in seg:
    if s['subtype'] != 'road': continue
    c = s['class']; g = loc(shapely.from_wkb(s['geometry']))
    if c in MITAD: via.append(g); cl.append(c); nomv.append((s['names'] or {}).get('primary') or '')
    elif c == 'service': serv.append(g)
via, serv = P(via), P(serv); TV, TS = shapely.STRtree(via), shapely.STRtree(serv)
ag = pq.read_table(W+'tmp_p2/agua.parquet').to_pydict(); AGUA = loc(shapely.from_wkb(ag['wkb'])); TA = shapely.STRtree(AGUA)
EST = [loc(shapely.from_wkb(x['geometry'])) for x in pq.read_table(W+'raw/infrastructure.parquet').to_pylist() if x['class'] == 'parking']; EST = P([p for g in EST if g.geom_type in ('Polygon', 'MultiPolygon') for p in shapely.get_parts(g)]); TE = shapely.STRtree(EST)
lug = pq.read_table(W+'raw/place.parquet').to_pylist(); nm = lambda x: ((x['names'] or {}).get('primary') or '')

VACIAS = set('calle avenida boulevard blvd ave del las los prolongacion prol sur norte carretera carr esq col colonia zona centro tampico madero ciudad altamira esquina general doctor licenciado num tamaulipas oriente poniente entre'.split())
pal = lambda s: {q for q in re.findall('[a-z0-9]{3,}', sin(s)) if q not in VACIAS and not q.isdigit()}
pv = [pal(n) for n in nomv]
def calle(p, max_=70, dirp=frozenset()):
    """Calle a la que mira algo que está en p: pesa la distancia al arroyo y la clase. (punto, distancia al borde, clase, nombre, dirección)"""
    m = None
    for i in TV.query(p.buffer(max_)):
        d = via[i].distance(p)
        if d > max_: continue
        w = d-MITAD[cl[i]]+RANGO[cl[i]]-(14+RANGO[cl[i]] if dirp & pv[i] else 0)   # la calle que dice la dirección manda
        if m is None or w < m[0]: m = (w, i, d)
    if m is None: return None
    _, i, d = m; s = via[i].project(p); q = via[i].interpolate(s); a, b = via[i].interpolate(max(0, s-3)), via[i].interpolate(min(via[i].length, s+3)); u = P([b.x-a.x, b.y-a.y]); u = u/(np.hypot(*u) or 1)
    return dict(q=P([q.x, q.y]), d=d-MITAD[cl[i]], c=cl[i], n=nomv[i], u=u, si=bool(dirp & pv[i]))
def rect(x, z, w, d, az):
    """Rectángulo con el centro del FRENTE en x, z. az: hacia dónde mira, grados desde el norte."""
    r = shapely.box(-w/2, 0, w/2, d); return af.translate(af.rotate(r, az, origin=(0, 0)), x, z)   # en el marco z crece al sur: girar az horario = ángulo positivo
mira = lambda az: P([math.sin(math.radians(az)), -math.cos(math.radians(az))])
libre_calle = lambda g, holg=.3: not any(via[i].buffer(MITAD[cl[i]]-holg).intersects(g) for i in TV.query(g.buffer(8)))
en_agua = lambda g: any(AGUA[i].intersects(g) for i in TA.query(g))

# ---------- tiendas con modelo propio
G = json.load(open(os.path.join(AQUI, 'grandes.json'))); tiendas, usadas, ocup = [], set(), []
def simplifica(p, tol=.7): p = shapely.get_parts(shapely.make_valid(p)); p = max(p, key=lambda q: q.area); p = shapely.Polygon(p.exterior).simplify(tol); return shapely.orient_polygons(p)
dm = lambda c: [int(round(v*10)) for v in np.asarray(c).ravel()]
estac = []
def estacionamiento(p, az, n, amplio=75):
    """Cajones sobre el estacionamiento real: polígono de OpenStreetMap o, si no hay, la franja de sus pasillos; cajones a los dos lados de cada pasillo."""
    f = mira(az); cen = P([p.centroid.x, p.centroid.y]); otras = [k for k in TH.query(p.buffer(130)) if hid[k] not in usadas]
    pol = [EST[i] for i in TE.query(p.buffer(28)) if EST[i].distance(p) < 28 and EST[i].area > 700]
    pas = [serv[i] for i in TS.query(p.buffer(130))]
    if pol: zona = shapely.union_all(pol).buffer(1); origen = 'osm'
    else:
        l = [s for s in pas if s.distance(p) < amplio and (P([s.centroid.x, s.centroid.y])-cen)@f > 0 and s.length > 8]
        may = [via[i] for i in TV.query(p.buffer(130)) if RANGO[cl[i]] < 5]; l = [s for s in l if not any(m.intersects(shapely.shortest_line(s.centroid, p)) for m in may)]   # nada del otro lado de una avenida
        if not l: return None
        zona = shapely.union_all([s.buffer(9.5, cap_style='flat') for s in l]).buffer(3).buffer(-3); origen = 'pasillos'
    zona = zona.difference(p.buffer(4.5)); v = [via[i].buffer(MITAD[cl[i]]+1.6) for i in TV.query(zona)]
    if v: zona = zona.difference(shapely.union_all(v))
    toldos, estorbo, motas = [], [], []
    for k in otras:
        if not zona.intersects(H[k]): continue
        r = H[k].minimum_rotated_rectangle; c = P(r.exterior.coords); l1, l2 = np.hypot(*(c[1]-c[0])), np.hypot(*(c[2]-c[1])); L, A = max(l1, l2), min(l1, l2)
        if ha[k] < 75 and hh[k] < 4.6 and H[k].within(zona): motas.append(int(hid[k])); continue   # manchas de auto o carritos que la detección tomó por casa
        if L/A > 2.3 and hh[k] <= 4.6 and 3 < A < 13 and H[k].intersection(zona).area > .7*ha[k]: u = c[1]-c[0] if l1 >= l2 else c[2]-c[1]; toldos.append((r.centroid, L, A, math.degrees(math.atan2(u[1], u[0])), int(hid[k])))
        else: estorbo.append(H[k].buffer(.8))
    red = [s.intersection(zona.buffer(4)) for s in pas]; red = [g for s in red for g in shapely.get_parts(s) if g.geom_type == 'LineString' and g.length > 5]
    # tramos rectos
    rec = []
    for g in red:
        c = P(g.simplify(.8).coords)
        for a, b in zip(c, c[1:]):
            L = np.hypot(*(b-a))
            if L > 12: rec.append((a, b, L))
    rec.sort(key=lambda r: -r[2]); todas = shapely.union_all(red) if red else None; puesto = [x for x in estorbo]; filas = []; W_, D_ = 2.6, 5.0
    est_u = shapely.union_all(estorbo) if estorbo else None
    ang = collections.Counter()
    for a, b, L in rec: ang[round(math.degrees(math.atan2(*(b-a)[::-1])) % 180/12) % 15] += L
    manda = {k for k, _ in ang.most_common(1)} if ang else set(); manda |= {(k+s) % 15 for k in manda for s in (-1, 1)}
    hechas = []
    for a, b, L in rec:
        if round(math.degrees(math.atan2(*(b-a)[::-1])) % 180/12) % 15 not in manda: continue   # cajones solo en los pasillos del rumbo dominante; los demás son para circular
        u = (b-a)/L; nrm = P([-u[1], u[0]]); n = int((L-1)//W_); s0 = (L-n*W_)/2
        for lado in (-1, 1):
            corre = None
            for i in range(n+1):
                ok = False
                if i < n:
                    c = a+u*(s0+(i+.5)*W_)+nrm*lado*(3.05+D_/2); q = shapely.Polygon([c+u*x*W_/2*.96+nrm*y*D_/2*.96 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); pt = shapely.Point(c)
                    ok = zona.buffer(1.2).contains(q) and todas.distance(q) > 2.4 and not (est_u is not None and est_u.intersects(q)) and not any(h.intersects(q) for h in hechas if abs(h.centroid.x-pt.x) < 60 and abs(h.centroid.y-pt.y) < 60)
                if ok: corre = (i, 1) if corre is None else (corre[0], corre[1]+1)
                elif corre:
                    if corre[1] >= 3:
                        m = a+u*(s0+(corre[0]+corre[1]/2)*W_)+nrm*lado*(3.05+D_/2); az_ = math.degrees(math.atan2(-lado*nrm[0], lado*nrm[1])) % 360   # hacia el pasillo
                        filas.append([*dm(m), int(round(az_*10)), corre[1]]); hechas.append(shapely.Polygon([m+u*x*corre[1]*W_/2*.98+nrm*y*D_/2*.96 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
                    corre = None
    tol = [[*dm([c.x, c.y]), int(L*10), int(A*10), int(round(an*10))] for c, L, A, an, _ in toldos if any(shapely.box(c.x-6, c.y-6, c.x+6, c.y+6).intersects(h) for h in hechas)]
    quita = [i for c, L, A, an, i in toldos if any(shapely.box(c.x-6, c.y-6, c.x+6, c.y+6).intersects(h) for h in hechas)]
    quita += motas
    if sum(f[3] for f in filas) < 20: return None
    zona = zona.simplify(.6); po = [q for q in shapely.get_parts(zona) if q.geom_type == 'Polygon' and q.area > 300 and any(q.intersects(h) for h in hechas)]
    return dict(p=[[dm(q.exterior.coords[:-1]), *[dm(r.coords[:-1]) for r in q.interiors if shapely.Polygon(r).area > 12]] for q in po], f=filas, t=tol, q=quita, de=origen, n=sum(f[3] for f in filas))
for g in G: usadas.update([g['id'], *g.get('mas', [])])
for g in G:
    p = simplifica(H[por[g['id']]]); az = g['frente'] % 360; por_ = []
    x = dict(c=g['c'], n=g['n'], niv='propio', como='huella', a=az, h=g.get('h') or float(hh[por[g['id']]]), q=[g['id'], *g.get('mas', [])], dir=g['dir'], fu=g['fuente'], p=dm(p.exterior.coords[:-1]))
    if g.get('nota'): x['nota'] = g['nota']
    for c, lo, la in g.get('portales', []): por_.append([c, *dm([(mx(lo)-OX)/E, (my(la)-OY)/E])])
    x['por'] = por_
    if g.get('mas'):
        p2 = simplifica(H[por[g['mas'][0]]]); x['p2'] = dm(p2.exterior.coords[:-1])
        r = P(p2.minimum_rotated_rectangle.exterior.coords); a_, b_ = (r[0], r[1]) if np.hypot(*(r[1]-r[0])) > np.hypot(*(r[2]-r[1])) else (r[1], r[2]); L = np.hypot(*(b_-a_)); u = (b_-a_)/L; nrm = P([-u[1], u[0]]); c0 = P([p2.centroid.x, p2.centroid.y]); x['azo'] = []; den = p2.buffer(-3)
        for k in (-26, -10.5, -5.2, 10.5, 15.7, 26):   # filas de cajones sobre la azotea del estacionamiento: supuestas
            corre = None; n = int(L/2.6)
            for i in range(n+1):
                m = c0+u*(i-n/2+.5)*2.6+nrm*k; ok = i < n and den.contains(shapely.Polygon([m+u*q*1.25+nrm*w*2.5 for q, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))]))
                if ok: corre = (i, 1) if corre is None else (corre[0], corre[1]+1)
                elif corre:
                    if corre[1] > 3: x['azo'].append([*dm(c0+u*(corre[0]+corre[1]/2-n/2)*2.6+nrm*k), int(round(math.degrees(math.atan2(u[1], u[0])) % 360*10)), corre[1]])
                    corre = None
    if g.get('volumenes'):   # el conjunto se parte en volúmenes: cajas [x0, x1, z0, z1] en metros desde la esquina de atrás del marco girado (null = hasta el final); lo que sobra es el volumen 0
        q = af.rotate(p, -az, origin=p.centroid); x0, z0, x1, z1 = q.bounds; x['partes'] = []; resto = q; v = []
        for i, (a_, b_, c_, d_) in enumerate(g['volumenes']):
            k = shapely.box(x0-1 if a_ is None else (x0 if a_ >= 0 else x1)+a_, z0-1 if c_ is None else z0+c_, x1+1 if b_ is None else (x0 if b_ >= 0 else x1)+b_, z1+1 if d_ is None else z0+d_); v.append((i+1, resto.intersection(k))); resto = resto.difference(k)
        for i, w in [(0, resto), *v]:
            for w in shapely.get_parts(w):
                if w.geom_type == 'Polygon' and w.area > 60: x['partes'].append([i, dm(shapely.orient_polygons(af.rotate(w, az, origin=p.centroid)).exterior.coords[:-1])])
    e = estacionamiento(p, az, g['n'])
    if e: x['est'] = e
    c = p.representative_point(); x['lon'], x['lat'] = geo(c.x, c.y); tiendas.append(x); ocup.append(p.buffer(1)); 
    if e: ocup += [shapely.Polygon(P(r[0]).reshape(-1, 2)/10) for r in e['p']]; usadas.update(e['q'])
    if g.get('mas'): ocup.append(H[por[g['mas'][0]]])
nprop = len(tiendas)

# ---------- cadenas
CAD = {   # patrón, lo que no es, ancho y fondo típicos, [mín, máx] de huella que se sustituye, tope de ancho
 'oxxo': (r'\boxxo\b', r'gas|bodega|cedis|oficina|reclut', 13, 14, (70, 420), 20),
 'tresb': (r'^tiendas? 3 ?b$', r'x^', 16, 22, (150, 700), 26),
 'guadalajara': (r'farmacias? guadalajara|^guadalajara$|^super farmacia guad', r'x^', 20, 20, (150, 750), 28),
 'similares': (r'farmacias? (de )?similares|dr\.? ?simi', r'an.lisis|sindicato|laborat|consult', 7, 10, (40, 220), 13),
 'benavides': (r'^farmacias? benavides|^benavides (suc|plaza)', r'tacos', 13, 14, (60, 450), 20),
 'ahorro': (r'del ahorro', r'banco|caja', 12, 14, (60, 450), 20),
 'coppel': (r'^coppel( muebles| canad.|$| y )', r'ban|afore|cedis|bodega', 24, 30, (300, 2300), 48),
 'elektra': (r'^elektra', r'motos|telefon', 18, 24, (200, 1500), 34),
 'autozone': (r'autozone', r'x^', 22, 22, (250, 1000), 32),
 'gasolinera': (r'gasolin|pemex|servicio|g ?500|valero|gulf|oxxo ?gas|mobil|shell|repsol|hidrosina|petro|estaci.n de serv', r'compresi|planta|intertek|refiner|l\.?p\.?|sindicato|hospital|oficina|constru|terminal|tar |hilda|plataforma|museo|escuela|secci', 20, 12, (90, 800), 30)}
def buena(x): ds = {q['dataset'] for q in x['sources'] if q['dataset'] != 'Overture'}; return (x['confidence'] >= .5 or len(ds) > 1) and x['operating_status'] not in ('closed', 'permanently_closed')
MAN = {'tresb': [dict(lon=-97.8624, lat=22.21582, dir='Dr. Carlos Canseco 304, Cascajal', fu='Cruce de Canseco y Pedro J. Méndez, según la cuenta local de la tienda', esq=1), dict(lon=-97.88235, lat=22.31477, dir='Haití y Córcega, col. Roma', fu='Cruce de Haití y Córcega, según prensa local (Eje Conurbado), septiembre de 2026', esq=1)]}
cuenta = collections.OrderedDict(); fuera = []
def poner(c, x0, z0, W0, D0, rango, tope, info):
    """Busca huella y calle para un punto. Devuelve la tienda o None."""
    dp = pal(info.get('dir')); p = shapely.Point(x0, z0); cerca = any(dp & pv[i] for i in TV.query(p.buffer(75)) if via[i].distance(p) < 75); R = 58 if cerca else 40; cand = []
    for k in TH.query(p.buffer(R)):
        if hid[k] in usadas: continue
        d = H[k].distance(p)
        if d > R or ha[k] < rango[0]*.8: continue
        if any(o.intersects(H[k].centroid) for o in ocup): continue
        via_ = calle(H[k].centroid if ha[k] < rango[1]*1.3 else p, 90, dp)
        if not via_: continue
        q = shapely.Point(via_['q']); fr = H[k].distance(q)-MITAD[via_['c']]
        w = d+max(0, fr-14)*.7+(0 if via_['si'] else RANGO[via_['c']]*.9+(20 if cerca else 0))+(max(0, rango[0]-ha[k])*.12)+max(0, ha[k]-rango[1])/rango[1]*5
        cand.append((w, k, via_))
    cand.sort(key=lambda q: q[0])
    def tapado(m, q, k): l = shapely.LineString([m, q]); return any(j != k and H[j].intersection(l).length > 1.5 for j in TH.query(l) if hid[j] not in usadas)   # otra casa entre la tienda y su calle
    for w, k, v, estricto in [(*q, e) for e in (True, False) for q in cand[:7]]:
        g = simplifica(H[k], .4); q = shapely.Point(v['q'])
        if ha[k] <= rango[1]:
            r = P(g.minimum_rotated_rectangle.exterior.coords)[:4]; mejor = None
            for i in range(4):
                a, b, c2 = r[i], r[(i+1) % 4], r[(i+2) % 4]; m = (a+b)/2; nn = m-(r.sum(0)/4); nn /= np.hypot(*nn); de = v['q']-m; de = de/(np.hypot(*de) or 1); s = nn@de-.02*np.hypot(*(v['q']-m))
                if mejor is None or s > mejor[0]: mejor = (s, m, nn, np.hypot(*(b-a)), np.hypot(*(c2-b)))
            _, m, nn, an, fo = mejor; an2, fo2 = min(an, tope), min(fo, tope*1.35)
            if an2 < W0*.45 or fo2 < 4: continue
            az = math.degrees(math.atan2(nn[0], -nn[1])) % 360; R_ = rect(*m, an2, fo2, az)
            if not libre_calle(R_) or en_agua(R_) or any(o.intersects(R_) for o in ocup) or (estricto and tapado(m, v['q'], k)): continue
            # otras huellas que el modelo tapa casi por completo salen también
            q2 = [int(hid[k])]; malo = False
            for j in TH.query(R_):
                if j == k: continue
                s = H[j].intersection(R_).area
                if s > .55*ha[j]: q2.append(int(hid[j]))
                elif s > 6: malo = True
            if malo: continue
            return dict(como='huella', x=m[0], z=m[1], w=an2, d=fo2, a=az, q=q2, h=float(hh[k]), via=v, R=R_)
        # edificio mayor: la tienda ocupa un tramo del frente
        ext = g.exterior; c_ = P(ext.coords); mejor = None
        for a, b in zip(c_, c_[1:]):
            L = np.hypot(*(b-a))
            if L < min(W0*.7, 7): continue
            u = (b-a)/L; nn = P([u[1], -u[0]]); 
            if g.contains(shapely.Point((a+b)/2+nn*.5)): nn = -nn
            W1 = min(W0, L-.6); s = np.clip((P([x0, z0])-a)@u, W1/2+.3, L-W1/2-.3); m = a+u*s; de = calle(shapely.Point(m+nn*2), 70, dp)
            if not de: continue
            h_ = de['q']-m; dl = np.hypot(*h_); co = nn@h_/(dl or 1)
            if co < .5: continue
            pun = np.hypot(*(m-[x0, z0]))+(0 if de['si'] else RANGO[de['c']]*1.2+(10 if cerca else 0))+dl*.25
            if mejor is None or pun < mejor[0]: mejor = (pun, m, nn, W1, de)
        if mejor and mejor[0] < 75:
            _, m, nn, W1, de = mejor; m = m+nn*.7; az = math.degrees(math.atan2(nn[0], -nn[1])) % 360; D1 = 5; R_ = rect(*m, W1, D1, az)
            if not libre_calle(R_) or en_agua(R_) or any(o.intersects(R_) for o in ocup) or (estricto and tapado(m, de['q'], k)): continue
            if any(H[j].intersection(R_).area > 4 for j in TH.query(R_) if j != k and hid[j] not in usadas): continue
            return dict(como='local', x=m[0], z=m[1], w=W1, d=D1, a=az, q=[], h=float(hh[k]), via=de, R=R_, ed=int(hid[k]))
    # sin huella: junto a la calle, donde quepa
    v = calle(p, 75, dp)
    if not v: return None
    for ds in (0, 4, -4, 8, -8, 13, -13, 19, -19, 26, -26, 34, -34):
        for lado in ((1, -1) if (P([-v['u'][1], v['u'][0]])@(P([x0, z0])-v['q'])) >= 0 else (-1, 1)):
            for ret in (6, 3, 10):
                nn = P([-v['u'][1], v['u'][0]])*lado; m = v['q']+v['u']*ds+nn*(MITAD[v['c']]+2+ret); az = math.degrees(math.atan2(-nn[0], nn[1])) % 360; R_ = rect(*m, W0, D0, az)
                if not libre_calle(R_, -.8) or en_agua(R_.buffer(3)) or any(o.intersects(R_) for o in ocup) or any(H[j].intersects(R_) for j in TH.query(R_) if hid[j] not in usadas): continue
                return dict(como='suelta', x=m[0], z=m[1], w=W0, d=D0, a=az, q=[], h=0, via=v, R=R_)
    return None
for c, (pat, no, W0, D0, rango, tope) in CAD.items():
    l = [x for x in lug if re.search(pat, nm(x), re.I) and not re.search(no, nm(x), re.I)]
    if c == 'gasolinera': l = [x for x in l if x['basic_category'] == 'gas_station' and x['confidence'] >= .6]
    tot = len(l); l = [x for x in l if buena(x)]; l.sort(key=lambda x: -x['confidence']); vistos, n = [], collections.Counter(puntos=tot, baja=tot-len(l))
    pts = [dict(lon=lo, lat=la, dir=(x['addresses'] or [{}])[0].get('freeform'), fu='Overture, '+max(q['update_time'][:7] for q in x['sources'] if q['dataset'] != 'Overture'), cf=x['confidence']) for x in l for lo, la in [shapely.get_coordinates(shapely.from_wkb(x['geometry']))[0]]]
    if c == 'tresb':
        for q in pts: q['dir'] = 'Av. Álvaro Obregón 4, Ciudad Madero'; q['fu'] = 'Localizador de Tiendas 3B (AllThePlaces), octubre de 2026'
    for q in MAN.get(c, [])+pts:
        x0, z0 = float((mx(q['lon'])-OX)/E), float((my(q['lat'])-OY)/E); d_ = re.sub(r'\W+', '', sin(q['dir']))
        num = bool(re.search(r'\d{2,}', d_)); rad = 90 if c == 'gasolinera' else 60
        if any(math.hypot(x0-a, z0-b) < rad or (num and d_ == e and math.hypot(x0-a, z0-b) < 400) for a, b, e in vistos): n['repetidas'] += 1; continue
        vistos.append((x0, z0, d_)); s = poner(c, x0, z0, W0, D0, rango, tope, q)
        if not s: n['sin_lugar'] += 1; fuera.append((c, q['lon'], q['lat'], q['dir'])); continue
        usadas.update(s['q']); ocup.append(s['R'].buffer(.4)); n[s['como']] += 1; n['quedan'] += 1; lo, la = geo(s['x'], s['z'])
        dis = max(0, shapely.Point(s['x'], s['z']).distance(shapely.Point(s['via']['q']))-MITAD[s['via']['c']])
        dirn = re.sub(r'\s+', ' ', (q['dir'] or '').replace('?lvaro Obreg?n', 'Álvaro Obregón')).strip(' ,')
        if '?' in dirn or len(dirn) > 70 or not re.search('[a-z]', dirn, re.I): dirn = ''
        tiendas.append(dict(c=c, niv='cadena', como=s['como'], x=int(round(s['x']*10)), z=int(round(s['z']*10)), w=int(s['w']*10), d=int(s['d']*10), a=round(s['a'], 1), h=round(s['h'], 1), q=s['q'], dir=dirn, fu=q['fu'], lon=lo, lat=la, pat=int(round(min(dis, 30)*10)), mov=int(round(math.hypot(s['x']-x0, s['z']-z0)))))
    cuenta[c] = n
# banqueta o patio libre al frente: cajones solo donde no estorban calles, huellas ni otras tiendas
for s in tiendas[nprop:]:
    f = mira(s['a']); x, z = s['x']/10, s['z']/10; k = 0; n = int(s['w']/10//2.6)
    if s['c'] in ('gasolinera', 'similares') or s['pat'] < 58: s.pop('pat'); continue
    r = rect(x+f[0]*5.9, z+f[1]*5.9, n*2.6, 5.4, s['a'])
    if n >= 2 and libre_calle(r, 0) and not any(H[j].intersects(r) for j in TH.query(r) if hid[j] not in usadas) and not any(o.intersects(r.buffer(-.6)) for o in ocup): s['caj'] = n
    s.pop('pat')
fuentes = []; 
for s in tiendas:
    if s['fu'] not in fuentes: fuentes.append(s['fu'])
    s['fu'] = fuentes.index(s['fu'])
    if not s.get('dir'): s.pop('dir', None)
json.dump(dict(version='2026-12-16', fuentes=fuentes, t=tiendas), open(SAL, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{"cadena":12} puntos baja repet sin_lugar | huella local suelta | quedan')
for c, n in cuenta.items(): print(f'{c:12} {n["puntos"]:6} {n["baja"]:4} {n["repetidas"]:5} {n["sin_lugar"]:9} | {n["huella"]:6} {n["local"]:5} {n["suelta"]:6} | {n["quedan"]:6}')
print('con modelo propio:', nprop); [print(' ', s['n'], '| h', s['h'], '| cajones', s.get('est', {}).get('n', 0), s.get('est', {}).get('de', ''), '| toldos', len(s.get('est', {}).get('t', []))) for s in tiendas[:nprop]]
for q in fuera: print('  fuera:', *q)
print(os.path.getsize(SAL)/1e3, 'kB'); json.dump([s for s in tiendas[nprop:]], open(W+'tiendas_tmp/cadenas.json', 'w'))
