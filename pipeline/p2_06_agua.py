#!/usr/bin/env python3
"""P2-06. Agua limpia y sin encimes: ~/work/tmp_p2/agua.parquet (tipo, nombre, wkb geo).
Fuente: Overture water (OSM). Prioridad: mar > rio > laguna > canal > estanque; cada tipo se resta de los anteriores.
Los ríos sin nombre en OSM se nombran por su línea o su posición (Pánuco, Tamesí). Los canales que OSM trae como línea se
vuelven franjas (canal 8 m, dren 4 m de ancho SUPUESTO); los entubados (level < 0) se omiten. Los puentes no cortan el agua.
Tres lagunas grandes sin nombre en OSM se nombran por superficie y posición con la ficha CONABIO del sitio GM51 Pueblo Viejo - El Chairel
(Chairel 4,174 ha, La Vega Escondida 1,264 ha, Mayorazgo 1,909 ha): conabio.gob.mx .../GM51_Pueblo_Viejo_El_Chairel_caracterizacion.pdf"""
from p2_comun import *
import pyarrow as pa
CB = shapely.box(-98.075, 22.085, -97.725, 22.575)   # un poco más que el área, para que la orilla de la tesela no quede cortada
def geo_u(x): return a_utm(shapely.make_valid(shapely.from_wkb(x['geometry'])).intersection(CB))
P = []; L = []
for x in lee('water').to_pylist():
    g = geo_u(x)
    if g.is_empty: continue
    n, c, s = nombre(x), x['class'], x['subtype']
    if 'Line' in g.geom_type or g.geom_type == 'GeometryCollection' and not partes(g): L.append((g, s, c, n, x.get('level') or 0)); continue
    if c in ('swimming_pool', 'fountain') or g.area < 60 or (n or '').lower().startswith(('alberca', 'chapot')): continue
    lo, la = shapely.centroid(a_geo(g)).coords[0]
    if s == 'ocean': t, n = 'mar', 'Golfo de México'
    elif s == 'river': t = 'rio'; n = n or ('Río Tamesí' if la > 22.2145 and lo < -97.86 and not (g.area > 3e6 and la < 22.24) else 'Río Pánuco')
    elif c == 'canal': t = 'canal'
    elif c in ('pond', 'reservoir', 'basin') and g.area < 40000: t = 'estanque'
    elif s == 'stream': t = 'canal'
    else: t = 'laguna'
    if t == 'laguna' and not n and lo > -98.03: n = 'Laguna del Chairel' if 3.5e7 < g.area < 5e7 else 'Laguna La Vega Escondida' if 1.2e7 < g.area < 1.4e7 and la < 22.33 and lo > -97.95 else 'Laguna Mayorazgo' if 1.4e7 < g.area < 1.7e7 and la < 22.36 and lo < -97.97 else None
    if t == 'laguna' and n == 'Laguna Champayan': n = 'Laguna de Champayán'
    if n == 'Laguna Pueblo Viejo': n = 'Laguna de Pueblo Viejo'
    if n == 'Laguna La Ilusion': n = 'Laguna La Ilusión'
    P.append([t, n, g])
isl = [geo_u(x) for x in lee('land').to_pylist() if x['class'] in ('islet', 'island')]; isl = shapely.union_all([i for i in isl if not i.is_empty])
# franjas de canal
cub = shapely.union_all([p[2] for p in P])
for g, s, c, n, niv in L:
    if niv < 0: continue
    r = g.difference(cub)
    if r.length < 40: continue
    w = {'canal': 4, 'drain': 2, 'stream': 2, 'river': 6}.get(c, 2); P.append(['canal' if c != 'river' else 'rio', n, r.buffer(w, cap_style='flat')])
    print('franja', c, n, round(r.length), a_geo(shapely.centroid(r)).coords[0] if hasattr(shapely.centroid(r), 'coords') else '')
ORD = ['mar', 'rio', 'laguna', 'canal', 'estanque']; sal = []; prev = shapely.Polygon()
for t in ORD:
    por = {}
    for q, n, g in P:
        if q == t: por.setdefault(n, []).append(g)
    for n in sorted(por, key=lambda k: -shapely.area(shapely.union_all(por[k])) if k else 1):
        u = shapely.union_all(por[n], grid_size=.05).difference(isl, grid_size=.05)
        # tapa rendijas de menos de 3 m entre polígonos vecinos y con lo ya puesto
        u = shapely.union_all([u, u.union(prev.intersection(u.buffer(20)), grid_size=.05).buffer(1.5, join_style='mitre').buffer(-1.5, join_style='mitre')], grid_size=.05).difference(isl).difference(prev, grid_size=.05)
        for p in partes(u):
            if p.area < 60: continue
            p = shapely.Polygon(p.exterior, [h for h in p.interiors if shapely.Polygon(h).area > 30]); sal.append((t, n, p))
        prev = shapely.union_all([prev, u], grid_size=.05)
sal = [(t, n, shapely.simplify(p, .3)) for t, n, p in sal]
g = [s[2] for s in sal]; ar = np.array([p.area for p in g]); tr = shapely.STRtree(g); a, b = tr.query(g, 'intersects'); m = a < b
print('encimes m2', shapely.area(shapely.intersection(np.array(g)[a[m]], np.array(g)[b[m]])).sum())
for t in ORD: print(t, round(sum(p.area for q, n, p in sal if q == t)/1e6, 3), 'km2', sum(q == t for q, _, _ in sal), {n for q, n, _ in sal if q == t})
# rompeolas: OSM dibuja las escolleras de la boca del Pánuco como tierra angosta dentro del mar; se sacan por cierre morfológico
agua = shapely.union_all([p for (t, n, _), p in zip(sal, g) if t in ('mar', 'rio')], grid_size=.05); rom = []
for zona in (shapely.box(-97.795, 22.25, -97.77, 22.275), shapely.box(-97.862, 22.475, -97.83, 22.5)):
    z = agua.intersection(a_utm(zona).buffer(60)); r = z.buffer(25).buffer(-25.5).difference(z).buffer(-1.5).buffer(1.5).intersection(a_utm(zona))
    rom += [p for p in partes(r) if p.area > 600 and p.length > 250]
print('rompeolas', [(round(p.area), round(p.length), [round(v, 4) for v in a_geo(np.array([p]))[0].bounds]) for p in rom])
pq.write_table(pa.table(dict(wkb=list(shapely.to_wkb(a_geo(np.array(rom)))))), TMP+'rompeolas.parquet')
pq.write_table(pa.table(dict(tipo=[s[0] for s in sal], nombre=[s[1] for s in sal], wkb=list(shapely.to_wkb(a_geo(np.array(g)))))), TMP+'agua.parquet')
