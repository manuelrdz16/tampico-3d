#!/usr/bin/env python3
"""P2-91. Valida lo publicado: decodifica las teselas, cuenta edificios por tesela z14 contra la entrada, revisa agua y árboles,
compara alturas conocidas y lista los 25 edificios más altos."""
from p2_comun import *
import gzip, mapbox_vector_tile as mvt
from pmtiles.reader import Reader, MmapSource, all_tiles
t = pq.read_table(TMP+'edificios.parquet').to_pydict(); N = 2**14; X = (np.array(t['lon'])+180)/360*N; Y = (1-np.arcsinh(np.tan(np.radians(t['lat'])))/np.pi)/2*N
ent = {}
for x, y in zip(X.astype(int), Y.astype(int)): ent[(x, y)] = ent.get((x, y), 0)+1
s = MmapSource(open(SAL+'edificios.pmtiles', 'rb')); sal = {}; ids = set(); dup = 0; mal = 0; mx = {}; props = {}
for (z, x, y), b in all_tiles(s):
    mx[z] = max(mx.get(z, 0), len(b)); l = mvt.decode(gzip.decompress(b), default_options={'y_coord_down': True})['edificios']; E = l['extent']
    for q in l['features']:
        g = q['geometry']; r = g['coordinates'][0] if g['type'] == 'Polygon' else max((p[0] for p in g['coordinates']), key=len)
        if z == 14:
            v = r[:-1]; cx, cy = sum(p[0] for p in v)/len(v), sum(p[1] for p in v)/len(v)   # mismo criterio que el visor
            if 0 <= cx < E and 0 <= cy < E:
                sal[(x, y)] = sal.get((x, y), 0)+1; i = q['properties']['i']; dup += i in ids; ids.add(i)
            if not (q['properties'].get('h', 0) > 0): mal += 1
print('teselas z14 con edificios', len(ent), 'entrada', len(t['i']), 'leídos por centro', sum(sal.values()), 'únicos', len(ids), 'repetidos', dup, 'sin altura', mal, 'peso máx por zoom', mx)
print('teselas con diferencia > 3:', [(k, v, sal.get(k, 0)) for k, v in ent.items() if abs(v-sal.get(k, 0)) > 3][:10])
falta = set(t['i'])-ids; k = [t['area'][j] for j, i in enumerate(t['i']) if i in falta]; print('faltan', len(falta), 'área mediana', np.median(k) if k else 0, 'máx', max(k, default=0))
# base
sb = MmapSource(open(SAL+'base.pmtiles', 'rb')); capas = {}; pes = {}; enc = 0; area = {}
for (z, x, y), b in all_tiles(sb):
    pes[z] = max(pes.get(z, 0), len(b)); d = mvt.decode(gzip.decompress(b), default_options={'y_coord_down': True})
    for c, l in d.items():
        capas.setdefault(c, set()).add(z)
        if z == 14 and c == 'agua':
            E = l['extent']; cj = shapely.box(0, 0, E, E); P = [shapely.make_valid(shapely.geometry.shape(q['geometry'])).intersection(cj) for q in l['features']]; inv = sum(not shapely.geometry.shape(q['geometry']).is_valid for q in l['features']); area['invalidas'] = area.get('invalidas', 0)+inv
            enc += sum(p.area for p in P)-shapely.union_all(P).area; area['px'] = area.get('px', 0)+shapely.union_all(P).area
print('capas base', {k: (min(v), max(v)) for k, v in capas.items()}, 'peso máx', pes, 'agua z14 encimada (fracción)', enc/area['px'], 'polígonos inválidos', area['invalidas'])
# árboles
J = json.load(open(SAL+'arboles.json')); B = np.fromfile(SAL+'arboles.bin', dtype=[('x', '<u2'), ('y', '<u2'), ('h', 'u1'), ('v', 'u1')]); assert sum(v[1] for v in J.values()) == len(B); print('árboles', len(B), 'altura m', B['h'].min()/5, np.median(B['h'])/5, B['h'].max()/5)
rng = np.random.default_rng(5); k, o, n = [], [], []
for kk, (of, m) in J.items():
    _, x, y = map(int, kk.split('/')); q = B[of//6:of//6+m]; k.append(np.column_stack([(x+q['x']/65535)/N*360-180, np.degrees(np.arctan(np.sinh(np.pi*(1-2*(y+q['y']/65535)/N))))]))
k = np.concatenate(k); pt = shapely.points(k[rng.choice(len(k), 60000)]); g = shapely.from_wkb(t['wkb']); w = shapely.from_wkb(pq.read_table(TMP+'agua.parquet')['wkb'].to_numpy(zero_copy_only=False))
print('muestra 60000: dentro de huella', len(np.unique(shapely.STRtree(g).query(pt, 'intersects')[0])), 'en agua', len(np.unique(shapely.STRtree(w).query(pt, 'intersects')[0])))
# alturas OSM contra satélite
h = np.array(t['h']); f = np.array(t['f']); p90, p50 = np.array(t['p90']), np.array(t['p50']); H = pq.read_table(TMP+'huellas.parquet', columns=['height', 'num_floors']).to_pydict(); m = np.array([bool(q) for q in H['num_floors']]); Mu = np.load(TMP+'muestreo.npz')['q'][:, 1]
al = np.array([(q or 0)*3+1 for q in H['num_floors']]); d = Mu[m]-al[m]; d = d[np.isfinite(d)]; print('niveles OSM (3 m + 1) contra satélite p75: n', len(d), 'sesgo mediano', np.median(d), 'error absoluto medio', round(np.abs(d).mean(), 1))
m = np.array([bool(q) and q != 20 for q in H['height']]); d = Mu[m]-np.array([q or 0 for q in H['height']])[m]; d = d[np.isfinite(d)]; print('height OSM (sin los 20 de relleno): n', len(d), 'sesgo', np.median(d), 'EAM', round(np.abs(d).mean(), 1))
lu = [(shapely.from_wkb(x['geometry']), nombre(x)) for x in lee('land_use').to_pylist() if nombre(x) and x['class'] in ('industrial', 'commercial', 'retail', 'university')]; pl = lee('place').to_pylist(); pg = shapely.STRtree([shapely.from_wkb(x['geometry']) for x in pl])
print('25 más altos'); mu = municipios(); P = shapely.points(t['lon'], t['lat'])
for i in np.argsort(-h)[:25]:
    z = next((n for q, n in lu if q.contains(P[i])), None); c = sorted((pl[j] for j in pg.query(P[i], 'dwithin', .00035)), key=lambda x: -x['confidence'])[:2]
    print(h[i], 'f', f[i], 'u', t['u'][i], f"{t['lat'][i]:.5f},{t['lon'][i]:.5f}", next((n for n, q in mu.items() if q.contains(P[i])), ''), round(t['area'][i]), 'm2', t['n'][i] or '', z or '', [nombre(x) for x in c])
