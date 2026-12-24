#!/usr/bin/env python3
"""P2-13. puentes.json: tramos de calle, vía y andador que cruzan agua por un puente (marca is_bridge de OpenStreetMap vía Overture).
El trazo es dato. El ancho sale de la clase de vía y la altura del tablero la supone el visor. El Puente Tampico y el Puente de las Artes tienen modelo propio.
Se agrega el andador del malecón del Carpintero (w960829713), que va sobre el agua aunque OSM no lo marque como puente."""
from p2_comun import *
import shapely.ops, math
O = [-97.8574, 22.2159]; C = 40030228.88407185*math.cos(math.radians(O[1]))
mx = lambda l: (180+l)/360; my = lambda l: (180-180/math.pi*math.log(math.tan(math.pi/4+l*math.pi/360)))/360
def local(g): return shapely.transform(g, lambda a: np.array([[(mx(x)-mx(O[0]))*C, (my(y)-my(O[1]))*C] for x, y in a]))
ag = pq.read_table(TMP+'agua.parquet').to_pydict(); L = [local(g) for g in shapely.from_wkb(ag['wkb'])]; T = shapely.STRtree(L)
W = dict(motorway=11, trunk=10.5, primary=10, secondary=8.5, tertiary=7.5, residential=6, unclassified=6, living_street=5.5, service=4.5, track=4, unknown=5, footway=2.6, path=2.2, pedestrian=4, cycleway=2.6, steps=2.4)
MIAS = {'a81c4b89'}; CAJA = shapely.box(*LIMITES) if 'LIMITES' in globals() else shapely.box(-98.06, 22.10, -97.74, 22.56); R = []
for x in lee('segment').to_pylist():
    if x['subtype'] == 'water': continue
    g = shapely.from_wkb(x['geometry']); n = nombre(x) or ''
    if not g.intersects(CAJA) or n in ('Puente Tampico', 'Puente de las Artes'): continue
    fl = [q for q in (x['road_flags'] or [])+(x['rail_flags'] or []) if 'is_bridge' in (q['values'] or [])]
    if not fl and x['id'][:8] not in MIAS: continue
    u = local(g); D = u.length
    for q in fl or [{'between': (0, 1)}]:
        a, b = q['between'] or (0, 1); p = shapely.ops.substring(u, a*D, b*D)
        if p.geom_type != 'LineString' or p.length < 4: continue
        i = [j for j in T.query(p, 'intersects') if p.intersection(L[j]).length > 2]; m = sum(p.intersection(L[j]).length for j in i)
        if m < 3 or not CAJA.contains(shapely.Point(*[g.centroid.x, g.centroid.y])): continue
        k = 'via' if x['subtype'] == 'rail' else 'andador' if x['class'] in ('footway', 'path', 'pedestrian', 'cycleway', 'steps') else 'calle'
        R.append(dict(n=n, k=k, w=3.4 if k == 'via' else 6 if x['id'][:8] in MIAS else W.get(x['class'], 5), agua=round(m), sobre=ag['nombre'][i[0]] or ag['tipo'][i[0]], bajo=int(x['id'][:8] in MIAS), p=[round(float(v), 1) for c in shapely.simplify(p, .15).coords for v in c]))
json.dump(R, open(ATLAS+'web/public/datos/puentes.json', 'w'), ensure_ascii=False, separators=(',', ':'))
for r in sorted(R, key=lambda r: -r['agua']): print(r['agua'], r['k'], r['w'], r['n'] or '(sin nombre)', '|', r['sobre'], len(r['p'])//2, r['p'][:2])
print(len(R), 'puentes')
