#!/usr/bin/env python3
"""P2-07. base.pmtiles (z8-14): agua, suelo, calles, vias, obras, limites, etiquetas. También lugares.json y servicios.json.
Fuentes: Overture 2026-12-16.0 (OSM, Meta y otros), ESA WorldCover 2021 (manglar, humedal, bosque a 10 m), monumentos del atlas.
Las colonias de Tampico y Madero casi no están en OSM: se ubican con la mediana de los lugares cuya dirección dice
'Col. X' (mínimo 4 lugares y dispersión mediana <= 700 m). Son ubicaciones aproximadas, no límites."""
from p2_comun import *
import re, subprocess, collections as C, unicodedata, rasterio, rasterio.features as rf
sin = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
TP = TMP+'base/'; os.makedirs(TP, exist_ok=True)
CB = shapely.box(-98.075, 22.085, -97.725, 22.575); shapely.prepare(CB)
def feat(f, g, p, zmin=None, zmax=None):
    t = {k: v for k, v in (('minzoom', zmin), ('maxzoom', zmax)) if v is not None}
    f.write('{"type":"Feature",%s"properties":%s,"geometry":%s}\n' % ('"tippecanoe":%s,' % json.dumps(t) if t else '', json.dumps({k: v for k, v in p.items() if v is not None}, ensure_ascii=False), shapely.to_geojson(g)))
MIN = {'de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a'}
SIGLA = {'IMSS', 'ISSSTE', 'CBTIS', 'CETIS', 'CECATI', 'UAT', 'INFONAVIT', 'FOVISSTE', 'PEMEX', 'CFE', 'DIF', 'II', 'III', 'IV', 'I', 'S1', 'S2', 'S3', 'S4', 'S5'}
def titulo(n):
    """Pasa MAYÚSCULAS a tipo título en español y quita el prefijo de colonia."""
    if n.upper() == n: n = ' '.join(w if w in SIGLA else (w.lower() if i and w.lower() in MIN else w.capitalize()) for i, w in enumerate(n.split()))
    n = re.sub(r'-(\w)', lambda m: '-'+m[1].upper(), n)
    return ' '.join(ACENTO.get(w, w) for w in n.split())
# OSM trae muchas colonias en mayúsculas sin acento o con erratas: se corrige palabra por palabra
ACENTO = dict(p.split(':') for p in ('Ampliacion:Ampliación Apliacion:Ampliación Revolucion:Revolución Jardin:Jardín Lopez:López Lazaro:Lázaro Cardenas:Cárdenas Juarez:Juárez Bahia:Bahía Alamo:Álamo Gomez:Gómez Satelite:Satélite Champayan:Champayán '
  'Gudadalupe:Guadalupe Infonavid:Infonavit Velazquez:Velázquez Camprestre:Campestre Leon:León Cesar:César Educacion:Educación Eden:Edén Tomas:Tomás Jose:José Maria:María Cancun:Cancún Jazmin:Jazmín Angel:Ángel Americo:Américo Union:Unión Martin:Martín '
  'Martinez:Martínez Escandon:Escandón Nautico:Náutico Paraiso:Paraíso Sabalos:Sábalos Seccion:Sección Indutrial:Industrial Monica:Mónica Rios:Ríos Sipobladur:Sipobladur Gutierrez:Gutiérrez Higueron:Higuerón Andres:Andrés Fernandez:Fernández Garcia:García').split())
PRE = r'^(colonia|col\.?|fraccionamiento|fraccinamiento|conjunto habitacional|unidad habitacional|ampliacion colonia)\s+'
# ---------------- agua
ag = pq.read_table(TMP+'agua.parquet').to_pydict(); gag = shapely.from_wkb(ag['wkb'])
with open(TP+'agua.geojsonl', 'w') as f:
    for t, n, g in zip(ag['tipo'], ag['nombre'], gag): feat(f, g, dict(tipo=t, nombre=n), 8 if t != 'estanque' else 12)
# ---------------- suelo
S = []
PUERTO = re.compile(r'puerto|terminal|vopak|amports|cooper|oxbow|dragados|commsa|atemsa|astillero', re.I)
M = {'park': 'parque', 'garden': 'parque', 'playground': 'parque', 'recreation_ground': 'parque', 'nature_reserve': 'parque', 'industrial': 'industria', 'railway': 'industria', 'school': 'escuela', 'university': 'escuela', 'college': 'escuela', 'kindergarten': 'escuela',
     'hospital': 'hospital', 'clinic': 'hospital', 'commercial': 'comercio', 'retail': 'comercio', 'cemetery': 'panteon', 'grave_yard': 'panteon', 'pitch': 'cancha', 'track': 'cancha', 'stadium': 'cancha', 'grass': 'pasto', 'meadow': 'pasto', 'golf_course': 'pasto', 'plaza': 'plaza', 'pedestrian': 'plaza', 'beach': 'playa', 'sand': 'playa'}
nombrados = []
for tema in ('land_use', 'land'):
    for x in lee(tema).to_pylist():
        if x['subtype'] in ('protected',) and nombre(x) != 'Área Natural Protegida La Vega Escondida': continue
        t = M.get(x['class']); n = nombre(x)
        if not t: continue
        g = shapely.make_valid(shapely.from_wkb(x['geometry'])).intersection(CB)
        if g.is_empty or 'Polygon' not in g.geom_type and g.geom_type != 'GeometryCollection': continue
        if t == 'industria' and n and PUERTO.search(n): t = 'puerto'
        if x['class'] == 'nature_reserve': t = 'humedal'
        for p in partes(g): S.append((t, n, p))
        nombrados.append((t, x['class'], n, g))
for x in lee('infrastructure').to_pylist():
    if x['class'] in ('airport', 'apron'):
        for p in partes(shapely.from_wkb(x['geometry'])): S.append(('aeropuerto', nombre(x), p))
        if x['class'] == 'airport': nombrados.append(('aeropuerto', 'airport', nombre(x), shapely.from_wkb(x['geometry'])))
wc = W+'tmp_p1/worldcover.tif'
if os.path.exists(wc):
    with rasterio.open(wc) as d: a = d.read(1); T = d.transform
    todo = shapely.union_all(gag); shapely.prepare(todo)
    for cod, t in ((95, 'manglar'), (90, 'humedal'), (10, 'bosque')):
        m = rf.sieve((a == cod).astype('uint8'), 25 if cod != 95 else 8)
        n = 0
        for geo, v in rf.shapes(m, mask=m == 1, transform=T):
            p = shapely.geometry.shape(geo); p = shapely.simplify(p, .00011)
            for q in partes(p):
                if q.area > (3e-7 if cod == 10 else 6e-8) and q.intersects(CB): S.append((t, None, q)); n += 1
        print(t, n)
# Manglar de la Laguna del Carpintero: WorldCover lo marca como arbolado común. La especie sale del Periódico Oficial de
# Tamaulipas (25-ago-2020: 13.19 ha) y de BAGE (2025: 10.80 ha); el contorno es el arbolado de WorldCover a menos de 200 m
# del agua en la mitad norte del parque, así que es aproximado.
carp = shapely.union_all([g for g, n in zip(gag, ag['nombre']) if n == 'Laguna del Carpintero']); zc = a_geo(np.array([a_utm(np.array([carp]))[0].buffer(200)]))[0].intersection(shapely.box(-97.8625, 22.2325, -97.8505, 22.2425)); extra = []
for i, (t, n, g) in enumerate(S):
    if t == 'bosque' and g.intersects(zc):
        extra += [('manglar', 'Manglar de la Laguna del Carpintero', p) for p in partes(g.intersection(zc)) if p.area > 5e-8]; S[i] = (t, n, g.difference(zc))
print('manglar del Carpintero ha', round(sum(a_utm(np.array([e[2]]))[0].area for e in extra)/1e4, 1)); S = [s for s in S if not s[2].is_empty]+extra
S.sort(key=lambda s: ({'bosque': 0, 'humedal': 1, 'manglar': 2, 'playa': 3, 'aeropuerto': 3, 'industria': 4, 'puerto': 5}.get(s[0], 6), -s[2].area))
with open(TP+'suelo.geojsonl', 'w') as f:
    for t, n, g in S:
        ha = g.area*1.14e6; feat(f, g, dict(tipo=t, nombre=n), 8 if ha > 60 else 10 if ha > 12 else 12 if ha > 1.5 else 13)
# ---------------- calles y vías
ZC = dict(motorway=8, trunk=8, primary=9, secondary=10, tertiary=11, unclassified=12, residential=12, living_street=12, unknown=13, service=13, pedestrian=13, track=13, footway=14, path=14, cycleway=13, steps=14)
km = C.defaultdict(float); calles = C.defaultdict(list)
def corta(g, tramos):
    """Parte una línea por fracciones de longitud y devuelve [(geom, puente)]."""
    u = a_utm(g); L = u.length; c = sorted({0., 1.}|{max(0, min(1, v)) for t in tramos for v in t}); r = []
    for a, b in zip(c, c[1:]):
        if b-a < 1e-9: continue
        r.append((a_geo(shapely.ops.substring(u, a*L, b*L)), int(any(t[0] <= (a+b)/2 <= t[1] for t in tramos))))
    return r
import shapely.ops
with open(TP+'calles.geojsonl', 'w') as f, open(TP+'vias.geojsonl', 'w') as fv:
    for x in lee('segment').to_pylist():
        g = shapely.from_wkb(x['geometry'])
        if not g.intersects(CB): continue
        if x['subtype'] == 'rail': feat(fv, g, dict(nombre=nombre(x), clase=x['class']), 9); continue
        if x['subtype'] != 'road': continue
        tr = [tuple(q['between'] or (0, 1)) for q in x['road_flags'] or [] if 'is_bridge' in q['values']]
        n = nombre(x); c = x['class']
        for p, pu in (corta(g, tr) if tr else [(g, 0)]):
            if p.geom_type == 'LineString': feat(f, p, dict(clase=c, nombre=n, puente=pu), ZC.get(c, 13))
        if n: calles[n].append((c, g))
# ---------------- obras
CO = {'pier': 'muelle', 'power_line': 'linea_electrica', 'power_tower': 'torre', 'portal': 'torre', 'communication_tower': 'torre', 'pipeline': 'ducto', 'breakwater': 'rompeolas'}
with open(TP+'obras.geojsonl', 'w') as f:
    for x in lee('infrastructure').to_pylist():
        t = CO.get(x['class'])
        if t: feat(f, shapely.from_wkb(x['geometry']), dict(tipo=t, nombre=nombre(x)), 14 if t == 'torre' else 11 if t in ('linea_electrica', 'rompeolas') else 12)
    for g in shapely.from_wkb(pq.read_table(TMP+'rompeolas.parquet')['wkb'].to_numpy(zero_copy_only=False)): feat(f, g, dict(tipo='rompeolas'), 9)
# ---------------- límites municipales (líneas interiores; sin los lados del recorte)
mun = {}
for x in lee('division_area').to_pylist():
    if x['subtype'] == 'county' and x['class'] == 'land': mun[nombre(x)] = shapely.make_valid(shapely.from_wkb(x['geometry']))
with open(TP+'limites.geojsonl', 'w') as f:
    ns = sorted(mun)
    for i, a in enumerate(ns):
        for b in ns[i+1:]:
            l = mun[a].boundary.intersection(mun[b].boundary).intersection(CB)
            l = [p for p in shapely.get_parts(l) if p.geom_type == 'LineString' and not p.is_empty]
            if l: feat(f, shapely.line_merge(shapely.MultiLineString(l)), dict(nombre=f'{a} | {b}'), 8)
# ---------------- etiquetas (rango 1 = primero en aparecer)
ZR = {1: 8, 2: 9, 3: 11, 4: 12, 5: 13, 6: 14}; E = []   # (nombre, tipo, rango, lon, lat)
for n, lo, la, r in (('Tampico', -97.8585, 22.2200, 1), ('Ciudad Madero', -97.8330, 22.2550, 1), ('Altamira', -97.9365, 22.3925, 1), ('Pueblo Viejo', -97.8360, 22.1840, 2)): E.append((n, 'municipio', r, lo, la))
def punto(g):
    c = shapely.maximum_inscribed_circle(g); return c.coords[0]
def agua_pt(n, r, cerca=None, tipo='agua'):
    gs = [g for m, g in zip(ag['nombre'], gag) if m == n]
    g = max(gs, key=lambda q: q.area).intersection(CAJA) if not cerca else None
    E.append((n, tipo, r, *(cerca or punto(g))))
agua_pt('Golfo de México', 1, (-97.765, 22.40))
for n, r in (('Laguna de Pueblo Viejo', 2), ('Laguna de Champayán', 2), ('Laguna del Chairel', 2), ('Laguna La Vega Escondida', 3), ('Laguna Mayorazgo', 4), ('Laguna del Carpintero', 3), ('Laguna de La Puerta', 4), ('Laguna Nuevo Amanecer', 5), ('Laguna La Ilusión', 5), ('Laguna del mango', 5), ('Marismas', 4)): agua_pt(n, r)
agua_pt('Río Pánuco', 2, (-97.8745, 22.2110)); agua_pt('Río Pánuco', 3, (-97.8185, 22.2520)); agua_pt('Río Pánuco', 4, (-97.9600, 22.2070)); agua_pt('Canal El Chijol', 5, (-97.8045, 22.2150))
tam = [g for m, g in zip(ag['nombre'], gag) if m == 'Río Tamesí']; tam = max(tam, key=lambda q: q.area)
for la, r in ((22.300, 3), (22.349, 4)):
    fr = tam.intersection(shapely.box(-98.07, la-.004, -97.88, la+.004))
    if not fr.is_empty: E.append(('Río Tamesí', 'agua', r, *shapely.point_on_surface(max(partes(fr), key=lambda q: q.area)).coords[0]))
# colonias: OSM + direcciones de lugares
edi = pq.read_table(TMP+'edificios.parquet', columns=['lon', 'lat']); ex, ey = edi['lon'].to_numpy(), edi['lat'].to_numpy()
from scipy.spatial import cKDTree
KE = cKDTree(np.column_stack([ex*102900, ey*110700])); dens = lambda lo, la: len(KE.query_ball_point((lo*102900, la*110700), 450))
col = {}
for x in lee('division').to_pylist():
    n = nombre(x)
    if not n or x['subtype'] == 'county': continue
    p = shapely.from_wkb(x['geometry'])
    if not CAJA.contains(p) or n in ('Tampico', 'Ciudad Madero', 'Altamira', 'Explanada del Palacio Municipal'): continue
    n2 = titulo(re.sub(PRE, '', n, flags=re.I).strip()); n2 = n2.replace('Guerrerro', 'Guerrero'); n2 = n2[0].upper()+n2[1:]
    if x['subtype'] == 'locality' and not n.lower().startswith('colonia'): col[('loc', sin(n2))] = (n2, 'localidad', p.x, p.y, dens(p.x, p.y))
    else: col[('col', sin(n2), round(p.x, 2))] = (n2, 'colonia', p.x, p.y, dens(p.x, p.y))
D = C.defaultdict(list); vis = {}
FUERA = {'centro', 'centro de', 'tampico', 'norte', 'sur', 'madero', 'mexico', 'puerto industrial', 'industrial', 'altamira', 'manuel r', 'jardin', 'zona centro'}
FIJA = {'jardin 20 de noviembre': 'Jardín 20 de Noviembre', 'enrique cardenas gonzales': 'Enrique Cárdenas González', 'enrique cardenas gonzalez': 'Enrique Cárdenas González', 'enrique cardenas': 'Enrique Cárdenas González', 'ricardo flores magon': 'Ricardo Flores Magón',
        'delfino resendiz': 'Delfino Reséndiz', 'ampliacion unidad nacional': 'Ampliación Unidad Nacional', 'las americas': 'Las Américas', 'hipodromo': 'Hipódromo', 'flores': 'Las Flores', 'jardines de champayan': 'Jardines de Champayán'}
for x in lee('place').to_pylist():
    for a in x['addresses'] or []:
        for m in re.findall(r'\b(?:Col(?:onia)?|Fracc?(?:ionamiento)?)\b\.?\s*:?\s*([A-Za-zÁÉÍÓÚÑáéíóúñü0-9 ]{3,40})', a.get('freeform') or '', re.I):
            n = re.sub(r'\s+(C\.?P.*|\d{5}.*|Tampico.*|Cd.*|Ciudad.*|Madero.*|Altamira.*|Tamaulipas.*|Tamps.*|esq.*|entre.*)$', '', m.strip(), flags=re.I).strip()
            k = sin(n)
            if k in FUERA or len(k) < 4: continue
            n = FIJA.get(k) or ' '.join(w.lower() if i and w.lower() in MIN else (w if w.isdigit() else w.capitalize()) for i, w in enumerate(n.split())); k = sin(n); p = shapely.from_wkb(x['geometry'])
            D[k].append((p.x, p.y)); vis.setdefault(k, C.Counter())[n] += 1
aprox = 0
for k, v in D.items():
    v = np.array(v)*[102900, 110700]
    if len(v) < 4: continue
    # centro = el punto con más vecinos a 500 m; luego la mediana de esos vecinos
    d = np.hypot(v[:, None, 0]-v[None, :, 0], v[:, None, 1]-v[None, :, 1]); j = (d < 500).sum(1).argmax(); w = v[d[j] < 700]
    if len(w) < 4 or len(w) < .5*len(v): continue
    lo, la = np.median(w, 0)/[102900, 110700]
    if la > 22.33 or any(sin(c[0]) == k and abs(c[2]-lo) < .02 for c in col.values()): continue
    # el nombre con más acentos entre los vistos
    n = max(vis[k], key=lambda q: (sum(ord(c) > 127 for c in q), vis[k][q])); col[('dir', k)] = (n, 'colonia', lo, la, dens(lo, la)+45*len(w)); aprox += 1
col['centro'] = ('Centro', 'colonia', -97.8566, 22.2172, 9999)
print('colonias OSM', sum(c[1] == 'colonia' for c in col.values())-aprox, 'por direcciones', aprox)
# rango con separación mínima: las más pobladas primero
puestas = []; sep = {3: 2600, 4: 1300, 5: 650, 6: 0}; quedan = sorted(col.values(), key=lambda c: -c[4]*(.35 if re.search(r'^Ampl|Sector|Sección| S\d|\bI+$', c[0]) else 1))
for r in (4, 5, 6):
    for c in list(quedan):
        if c[1] == 'localidad' and r < 5 and c[4] < 400: continue
        q = (c[2]*102900, c[3]*110700)
        if all(np.hypot(q[0]-u[0], q[1]-u[1]) >= sep[r] for u in puestas): puestas.append(q); E.append((c[0], c[1], r, c[2], c[3])); quedan.remove(c)
# parques, playas y lugares grandes
FEO = re.compile(r'^(area|areal|campo local|plaza$|parque$|jardin$)', re.I)
for t, cl, n, g in nombrados:
    if not n or FEO.match(sin(n)): continue
    ha = g.area*1.14e6; p = shapely.point_on_surface(g).coords[0]; n = titulo(n)
    if not CAJA.contains(shapely.Point(p)): continue
    if t in ('parque', 'plaza') and ha > .25 or cl in ('golf_course', 'nature_reserve') and ha > 1: E.append((n, 'parque', 4 if ha > 15 or n == 'Plaza de Armas' else 5 if ha > 2 or n == 'Plaza de La Libertad' else 6, *p))
    elif t == 'playa': E.append((n, 'lugar', 3 if n == 'Playa Miramar' else 5, *p))
    elif t == 'aeropuerto': E.append(('Aeropuerto de Tampico', 'lugar', 4, *p))
    elif t in ('industria', 'puerto', 'escuela', 'hospital', 'panteon') and ha > 4: E.append((n, 'lugar', 4 if n in ('Puerto de Altamira', 'Puerto de Tampico', 'Refinería Francisco I. Madero') else 5 if ha > 20 else 6, *p))
mon = json.load(open(ATLAS+'monumentos/expedientes/indice.json'))
for m in mon: E.append((m['nombre'].replace(', El Pulpo', '').replace(' (METRO)', '').replace(', Ciudad Madero', ''), 'lugar', 4 if m['id'] == 'puente-tampico' else 5, *m['centro']))
# quita repetidas a menos de 400 m
fin = []
for e in sorted(E, key=lambda e: e[2]):
    if not any(sin(e[0]) == sin(q[0]) and np.hypot((e[3]-q[3])*102900, (e[4]-q[4])*110700) < 900 for q in fin): fin.append(e)
E = fin
with open(TP+'etiquetas.geojsonl', 'w') as f:
    for n, t, r, lo, la in E: feat(f, shapely.Point(round(lo, 6), round(la, 6)), dict(nombre=n, tipo=t, rango=r), ZR[r])
print('etiquetas', C.Counter((e[1], e[2]) for e in E))
# ---------------- teselas
com = ['tippecanoe', '-q', '-f', '-P', '-Z8', '-z14', '-pk', '-pf', '-pS']
def tip(sal, capas, *ex): subprocess.run(com+list(ex)+['-o', TP+sal]+[a for c in capas for a in ('-L', f'{c}:{TP}{c}.geojsonl')], check=True)
tip('agua.pmtiles', ['agua'], '-d', '13', '-D', '12', '-pt', '--no-simplification-of-shared-nodes')
tip('suelo.pmtiles', ['suelo'], '--drop-smallest-as-needed')
tip('lineas.pmtiles', ['calles', 'vias', 'obras', 'limites'], '-ac', '-ao')
tip('puntos.pmtiles', ['etiquetas'], '-r1')
une(SAL+'base.pmtiles', [TP+c for c in ('agua.pmtiles', 'suelo.pmtiles', 'lineas.pmtiles', 'puntos.pmtiles')], 'Mapa base de la zona de Tampico', 'Overture Maps, OpenStreetMap (ODbL), ESA WorldCover 2021 (CC BY 4.0)')
json.dump([list(e) for e in E], open(TMP+'etiquetas.json', 'w'), ensure_ascii=False)

# ---------------- buscador
B = {}
def pon(n, t, lo, la, z, pr=0):
    k = (sin(n), t if t in ('calle', 'colonia') else 'x')
    if k in B and np.hypot((B[k][2]-lo)*102900, (B[k][3]-la)*110700) > 1500: k = (*k, round(lo, 2), round(la, 2))
    if k not in B: B[k] = [n, t, round(lo, 5), round(la, 5), z]
for m in mon: pon(m['nombre'], 'monumento', *m['centro'], 17)
TL = {'municipio': ('municipio', 13), 'colonia': ('colonia', 15.5), 'localidad': ('localidad', 15), 'parque': ('parque', 16), 'agua': ('agua', 14)}
for n, t, r, lo, la in sorted(E, key=lambda e: e[2]):
    if t in TL:
        q, z_ = TL[t]
        if t == 'agua' and r <= 2: z_ = 13
        if t == 'parque' and n.lower().startswith('plaza'): q = 'plaza'
        if t == 'agua' and n.startswith(('Laguna', 'Marismas')): q = 'laguna'
        pon(n, q, lo, la, z_)
for t, cl, n, g in nombrados:
    if not n or FEO.match(sin(n)) or not CAJA.contains(shapely.centroid(g)): continue
    q = {'playa': 'playa', 'escuela': 'escuela', 'hospital': 'hospital', 'panteon': 'lugar', 'puerto': 'puerto', 'industria': 'industria', 'comercio': 'comercio', 'aeropuerto': 'aeropuerto', 'parque': 'parque', 'plaza': 'plaza', 'cancha': 'deporte', 'humedal': 'parque'}.get(t)
    if q: pon(titulo(n), q, *shapely.point_on_surface(g).coords[0], 14 if g.area*1.14e6 > 60 else 15 if g.area*1.14e6 > 10 else 16.5)
RC = dict(motorway=0, trunk=1, primary=2, secondary=3, tertiary=4)
cand = []
for n, l in calles.items():
    if len(n) < 4 or n[0].isdigit() and len(n) < 6: continue
    u = a_utm(shapely.union_all([g.intersection(CAJA) for _, g in l])); L = u.length; c = min(RC.get(k, 9) for k, _ in l)
    if c < 9 and L > 500 or L > 1200: cand.append((c if c < 9 else 5, -L, n, u))
cand.sort(key=lambda c: (-(-c[1])*(2 if c[0] <= 3 else 1)))
for c, L, n, u in cand[:420]:
    p = a_geo(np.array([shapely.ops.nearest_points(u, u.centroid)[0]]))[0]; pon(n, 'calle', p.x, p.y, 15 if -L > 2500 else 16)
PERSONA = re.compile(r'(?i)\b(pediatra|ginec|dentista|lic\.|consultorio)|- ?dra?\b|^dra?\b')
VALE = {'hospital': re.compile(r'^(bene )?(hospital|clinica|sanatorio|cruz roja|umf|crit|cemain|torre medica|hg )'), 'escuela': re.compile(r'universidad|tecnologic|facultad|instituto|colegio|escuela|cbtis|cetis|conalep|prepa'),
        'cultura': re.compile(r'museo|biblioteca|centro cultural|casa de la cultura|teatro|espacio cultural'), 'comercio': re.compile(r'^(plaza|centro comercial|altama|galerias|multiplaza|3 arcos|mercado)'), 'deporte': re.compile(r'^(estadio|arena|unidad|polideportivo|campo|gimnasio)')}
CB2 = {'hospital': 'hospital', 'college_university': 'escuela', 'museum': 'cultura', 'cultural_center': 'cultura', 'library': 'cultura', 'shopping_mall': 'comercio', 'stadium_arena': 'deporte', 'airport': None}
pls = lee('place').to_pylist()
for x in sorted(pls, key=lambda x: -x['confidence']):
    q = CB2.get(x['basic_category']); n = nombre(x)
    if q and x['confidence'] >= (.95 if q in ('hospital', 'escuela') else .85) and n and VALE[q].search(sin(n)) and not PERSONA.search(n): p = shapely.from_wkb(x['geometry']); (CAJA.contains(p) and pon(titulo(n), q, p.x, p.y, 17))
json.dump(list(B.values()), open(SAL+'lugares.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('lugares', len(B), C.Counter(v[1] for v in B.values()))
# ---------------- servicios por tema
TS = {'salud': {'hospital', 'outpatient_care_facility', 'primary_care_or_general_clinic', 'specialized_medical_facility'}, 'educacion': {'elementary_school', 'middle_school', 'high_school', 'preschool', 'college_university', 'place_of_learning'},
      'cultura': {'museum', 'library', 'cultural_center', 'theatre_venue', 'performing_arts_venue', 'movie_theater', 'art_gallery'}, 'transporte': {'bus_station', 'public_transit_facility_or_service', 'airport', 'train_station', 'ferry_terminal'}}
VS = {'salud': re.compile(r'hospital|clinica|sanatorio|cruz roja|umf|imss|issste|centro de salud|crit|cemain|cruz ambar|unidad medica|medica'), 'educacion': re.compile(r'escuela|colegio|instituto|univers|facultad|jardin|preescolar|kinder|primaria|secundaria|prepa|cbtis|cetis|cbta|conalep|cecati|tecnologic|academia|bachiller|centro|campus|unidad academica|tec '),
      'cultura': re.compile(r'museo|biblioteca|cultura|teatro|galeria|art gallery|cinepolis|cinemex|cinemas|vitral|cefart|barco'), 'transporte': re.compile(r'^(central|terminal|ado\b|omnibus|transpais|grupo senda|aeropuerto internacional)(?!.*(petroq|portuar|contened))')}
V = []
def ser(t, n, lo, la):
    if n and CAJA.contains(shapely.Point(lo, la)) and not re.match(r'(?i)(dra?\.?|doctora?|lic\.?)\s', n) and not any(q[0] == t and np.hypot((q[2]-lo)*102900, (q[3]-la)*110700) < (250 if sin(q[1]) == sin(n) else 12) for q in V): V.append([t, titulo(n), round(lo, 5), round(la, 5)])
for t, cl, n, g in nombrados:
    if t in ('hospital', 'escuela') and n: ser({'hospital': 'salud', 'escuela': 'educacion'}[t], n, *shapely.point_on_surface(g).coords[0])
for x in lee('infrastructure').to_pylist():
    if x['class'] in ('bus_station', 'airport') and nombre(x): ser('transporte', nombre(x), *shapely.point_on_surface(shapely.from_wkb(x['geometry'])).coords[0])
for x in sorted(pls, key=lambda x: -x['confidence']):
    for t, cs in TS.items():
        if x['basic_category'] in cs and x['confidence'] >= .75 and VS[t].search(sin(nombre(x) or '')) and not PERSONA.search(nombre(x)): p = shapely.from_wkb(x['geometry']); ser(t, nombre(x), p.x, p.y)
json.dump(V, open(SAL+'servicios.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('servicios', len(V), C.Counter(v[0] for v in V))
