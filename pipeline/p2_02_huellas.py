#!/usr/bin/env python3
"""P2-02. Limpia las huellas de Overture: válidas, sin duplicados ni encimes, sin las que reemplaza un monumento.
Prioridad al encimarse: OSM > Google > Microsoft, y a igualdad la de mayor área.
Regla: si el traslape cubre >= 50 % de la menor, se quita la de menor prioridad (salvo que OSM sea un
contenedor mucho mayor sin altura, ver abajo). Si cubre menos, se recorta la de menor prioridad.
Salida: ~/work/tmp_p2/huellas.parquet (wkb en UTM 14N) y huellas.json con las cuentas."""
from p2_comun import *
import pyarrow as pa, collections
t = lee('building', ['id', 'names', 'sources', 'height', 'num_floors', 'subtype', 'class', 'geometry', 'is_underground'])
g = a_utm(shapely.make_valid(geoms(t))); n0 = len(g)
src = np.array([s[0]['dataset'] for s in t['sources'].to_pylist()]); ids = t['id'].to_numpy(zero_copy_only=False)
pri = np.where(src == 'OpenStreetMap', 3, np.where(src == 'Google Open Buildings', 2, 1))
cnt = collections.OrderedDict(entrada=n0)
# solo la parte poligonal mayor
def mayor(x):
    p = partes(x); return max(p, key=lambda q: q.area) if p else shapely.Polygon()
idx = np.flatnonzero(shapely.get_type_id(g) != 3)
for i in idx: g[i] = mayor(g[i])
cnt['multipoligonos_a_parte_mayor'] = len(idx)
area = shapely.area(g)
viva = (area >= 8) & (shapely.get_type_id(g) == 3)
cnt['menores_de_8_m2'] = int((~viva).sum())
cen = shapely.point_on_surface(g); shapely.prepare(CAJA_U); dentro = shapely.contains_properly(CAJA_U, cen)
cnt['fuera_del_area'] = int((viva & ~dentro).sum()); viva &= dentro
sub = np.array([bool(x) for x in t['is_underground'].to_pylist()]); viva &= ~sub; cnt['subterraneas'] = int(sub.sum())
# monumentos que reemplazan huellas
mon = json.load(open(ATLAS+'monumentos/expedientes/indice.json'))
quita = {h for m in mon for h in m.get('huellas', [])} | {'b6747420-76c6-4b1c-92ec-93bb21bb83fa'}
esmon = np.isin(ids, list(quita)); cnt['reemplazadas_por_monumento'] = int((esmon & viva).sum())
FLORES = 'e86372f6-db5d-4149-8627-4e13d9abc3a9'
extra = []
if FLORES in quita:
    # La mancha junta el techo de la pirámide con casas vecinas: se quita el rectángulo del techo (25.5 x 32.5 m,
    # lado largo a azimut 163) con 1.5 m de holgura y el resto se conserva como casas de altura supuesta.
    i = int(np.flatnonzero(ids == FLORES)[0]); c = a_utm(np.array([shapely.Point(-97.876828, 22.249495)]))[0]
    az = np.radians(163); u = np.array([np.sin(az), np.cos(az)]); v = np.array([u[1], -u[0]]); cc = np.array([c.x, c.y])
    r = shapely.Polygon([cc+a*(16.25+1.5)*u+b*(12.75+1.5)*v for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))])
    # el patio de acceso queda al oeste-suroeste; solo se conservan piezas compactas
    resto = [p.buffer(-1.5).buffer(1.5, join_style='mitre') for p in partes(g[i].difference(r))]
    extra = [q for p in resto for q in partes(p) if q.area > 40]
    cnt['piezas_vecinas_piramide'] = [round(p.area) for p in extra]
viva &= ~esmon
# encimes
vi = np.flatnonzero(viva); gv = g[vi]; tr = shapely.STRtree(gv)
a, b = tr.query(gv, predicate='intersects'); m = a < b; a, b = vi[a[m]], vi[b[m]]
it = shapely.area(shapely.intersection(g[a], g[b])); m = it > 1; a, b, it = a[m], b[m], it[m]
cnt['pares_encimados'] = len(a)
alto = np.array([h is not None or f is not None for h, f in zip(t['height'].to_pylist(), t['num_floors'].to_pylist())])
fr = it/np.minimum(area[a], area[b]); orden = np.argsort(-fr); quitadas = recortes = 0
for k in orden:
    i, j = a[k], b[k]
    if not (viva[i] and viva[j]): continue
    gana, pierde = (i, j) if (pri[i], alto[i], area[i]) >= (pri[j], alto[j], area[j]) else (j, i)
    x = shapely.intersection(g[i], g[j]).area/min(g[i].area, g[j].area)
    if x < .01: continue
    if x >= .5:
        if g[pierde].area > 4*g[gana].area:   # la que perdería es mucho mayor: se le hace el hueco
            d = g[pierde].difference(g[gana].buffer(.3, join_style='mitre'))
        else: viva[pierde] = False; quitadas += 1; continue
    else: d = g[pierde].difference(g[gana].buffer(.2, join_style='mitre'))
    d = mayor(d.buffer(-.4, join_style='mitre').buffer(.4, join_style='mitre')); recortes += 1
    if d.area < 8 or d.area < .25*area[pierde]: viva[pierde] = False; quitadas += 1
    else: g[pierde] = d
cnt['duplicadas_quitadas'], cnt['recortadas'] = quitadas, recortes
g = shapely.simplify(shapely.remove_repeated_points(g, .05), .15)
k = np.flatnonzero(viva)
f = lambda c: [t[c][int(i)].as_py() for i in k]
fin = dict(id=list(ids[k]), wkb=list(shapely.to_wkb(g[k])), fuente=list(src[k]), height=f('height'), num_floors=f('num_floors'), subtype=f('subtype'), clase=f('class'),
           nombre=[(x or {}).get('primary') for x in f('names')])
for q, p in enumerate(extra):
    for c, v in zip(fin, (f'{FLORES}#{q}', shapely.to_wkb(p), 'Microsoft ML Buildings', None, None, None, None, None)): fin[c].append(v)
# tanques que Overture trae como infraestructura y no como edificio (OSM): se agregan si nada los cubre
tq = [(x['id'], mayor(a_utm(shapely.make_valid(shapely.from_wkb(x['geometry'])))), nombre(x)) for x in lee('infrastructure').to_pylist() if x['class'] in ('storage_tank', 'gasometer', 'water_tower')]
gf = shapely.from_wkb(fin['wkb']); tr = shapely.STRtree(gf); na = nc = 0
for i, p, nm in tq:
    if p.area < 8 or not CAJA_U.contains(p): continue
    j = tr.query(p, 'intersects'); cub = [(gf[q].intersection(p).area, q) for q in j]
    if sum(c[0] for c in cub) > .3*p.area:
        c, q = max(cub)
        if c > .5*max(p.area, gf[q].area): fin['clase'][q] = 'storage_tank'; nc += 1
        continue
    na += 1
    for c, v in zip(fin, (i, shapely.to_wkb(p), 'OpenStreetMap', None, None, 'industrial', 'storage_tank', nm)): fin[c].append(v)
cnt['tanques_agregados'], cnt['tanques_ya_estaban'] = na, nc
cnt['salida'] = len(fin['id']); cnt['por_fuente'] = dict(collections.Counter(fin['fuente']))
pq.write_table(pa.table(fin), TMP+'huellas.parquet'); json.dump(cnt, open(TMP+'huellas.json', 'w'), indent=1)
ar = shapely.area(shapely.from_wkb(fin['wkb'])); print(json.dumps(cnt)); print('área', np.percentile(ar, [1, 5, 25, 50, 75, 95, 99, 100]).round(), 'vértices', shapely.get_num_coordinates(shapely.from_wkb(fin['wkb'])).mean())
