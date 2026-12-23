#!/usr/bin/env python3
"""P2-04. Atributos por edificio: h altura, f origen, a año, u uso, b base, c color de techo, i id, n nombre.

ALTURA (f)
 1 OSM: height, o num_floors x 3 m + 1 m. Excepción: 44 edificios vecinos del centro traen todos height=20 exactos
   (un valor de relleno); si el satélite da menos de 2/3 de eso se usa el satélite.
 2 Satélite, Google Open Buildings 2.5D Temporal 2023: percentil 75 de los píxeles con presencia >= 0.34 dentro de la
   huella. Si p90 >= 15 m y la huella mide < 800 m2 se usa p90 (en torres angostas el borde baja el promedio).
   En industria >= 500 m2 y en huellas >= 2500 m2 se usa la mediana, para que una chimenea o columna no levante toda la nave.
 3 Supuesta: sin señal de satélite, o altura >= 15 m poco creíble (chica, presencia < 0.40, no industrial y sin otro edificio alto a 150 m). Mediana de las alturas de satélite de la misma clase de tamaño en la zona.
AÑO (a): ajuste de un escalón a la presencia media anual 2016-2023 (el producto de Google parpadea de un año a otro).
   Se acepta un alta en el año k si antes promedia < 0.20, ningún año previo llega a 0.30, después promedia >= 0.34 y
   nunca baja de 0.20, y el salto es >= 0.30 (>= 0.40 si solo un año queda de un lado). Un alta sin ninguna otra entre
   sus 8 vecinos más cercanos exige además < 0.10 antes y salto >= 0.40. Regla conservadora: puede omitir altas chicas.
   Sin alta y con señal (mediana 2021-2023 >= 0.34, o media 2016-2018 >= 0.34) -> 2016, o sea 2016 o antes.
   Sin señal suficiente se omite: no se sabe.
USO (u): clase OSM/Overture > polígono OSM de escuela, hospital o industria > lugar (Overture places) dentro de la huella
   > polígono comercial o habitacional. Lo demás queda en 0: sin dato."""
from p2_comun import *
import pyarrow as pa_, rasterio, collections as C, glob, sys
t = pq.read_table(TMP+'huellas.parquet').to_pydict(); z = np.load(TMP+'muestreo.npz'); q, nv, pa, pm = z['q'], z['nval'], z['pa'], z['pm']
g = shapely.from_wkb(t['wkb']); N = len(g); assert N == len(q); ar = shapely.area(g); ce = shapely.centroid(g); gg = a_geo(g)
ps = shapely.point_on_surface(gg); cls = np.array([x or '' for x in t['clase']]); sub = np.array([x or '' for x in t['subtype']])
# ---------- uso
U = dict(vivienda=1, comercio=2, industria=3, educacion=4, salud=5, culto=6, gobierno=7, hotel=8, tanque=9, oficina=10)
uc = dict(house=1, apartments=1, residential=1, detached=1, terrace=1, industrial=3, warehouse=3, commercial=2, retail=2, supermarket=2, kiosk=2, office=10, school=4, university=4,
          college=4, kindergarten=4, hospital=5, clinic=5, church=6, chapel=6, cathedral=6, religious=6, public=7, civic=7, government=7, library=7, train_station=7, hotel=8, storage_tank=9)
us = dict(residential=1, education=4, industrial=3, commercial=2, religious=6, civic=7, medical=5, entertainment=7)
u = np.zeros(N, int); uf = np.array(['']*N, dtype=object)
for i in range(N):
    v = uc.get(cls[i]) or us.get(sub[i], 0)
    if v: u[i] = v; uf[i] = 'clase OSM'
lu = lee('land_use').to_pylist(); arbol = shapely.STRtree(ps)
def poligonos(clases, v, et):
    for x in lu:
        if x['class'] in clases:
            j = arbol.query(shapely.make_valid(shapely.from_wkb(x['geometry'])), 'contains'); j = j[u[j] == 0]; u[j] = v; uf[j] = et
poligonos({'school', 'university', 'college', 'kindergarten'}, 4, 'polígono OSM'); poligonos({'hospital'}, 5, 'polígono OSM'); poligonos({'industrial', 'railway'}, 3, 'polígono OSM')
# lugares dentro de la huella
CAT = {}
def cat(v, *l): CAT.update({k: v for k in l})
cat(4, 'place_of_learning', 'elementary_school', 'college_university', 'preschool', 'education', 'high_school', 'middle_school', 'campus_building', 'educational_service', 'specialty_school')
cat(5, 'dental_clinic', 'diagnostics_imaging_or_lab_service', 'hospital', 'health_care', 'specialized_health_care', 'behavioral_or_mental_health_clinic', 'outpatient_care_facility', 'physical_medicine_and_rehabilitation',
    'reproductive_perinatal_and_womens_care', 'surgery', 'vision_or_eye_care_clinic', 'pediatric_clinic', 'medical_service', 'primary_care_or_general_clinic', 'specialized_medical_facility', 'complementary_and_alternative_medicine', 'senior_living_facility')
cat(6, 'christian_place_of_worship', 'religious_organization', 'place_of_worship', 'jewish_place_of_worship', 'buddhist_place_of_worship')
cat(7, 'government_office', 'community_and_government', 'museum', 'library', 'courthouse', 'cultural_center', 'fire_station', 'police_station', 'community_center', 'civic_organization', 'theatre_venue', 'historic_site', 'post_office', 'jail_or_prison', 'art_gallery', 'stadium_arena')
cat(8, 'hotel', 'lodging', 'resort', 'motel', 'inn')
cat(10, 'corporate_or_business_office', 'professional_service', 'attorney_or_law_firm', 'legal_service', 'real_estate_service', 'financial_service', 'b2b_office_and_professional_service', 'media_service', 'radio_station', 'design_service', 'labor_union', 'political_organization')
cat(3, 'manufacturer', 'storage_facility', 'b2b_industrial_and_machine_service', 'b2b_transportation_and_storage_service', 'b2b_energy_and_utility_service', 'public_utility', 'water_utility_provider')
NO = {None, 'beach', 'park', 'river', 'lake', 'bridge', 'public_plaza', 'sport_league', 'sport_field', 'sport_court', 'playground', 'parking', 'atm', 'airport', 'home_service', 'building_or_construction_service', 'event_or_party_service',
      'private_lodging', 'farm', 'swimming_pool', 'social_or_community_service', 'travel_and_transportation', 'public_transit_facility_or_service', 'landmark_and_historical_building', 'memorial_site', 'food_truck_stand', 'technical_service', 'topic_concept_place'}
pl = [x for x in lee('place').to_pylist() if x['confidence'] >= .6 and x.get('operating_status') in (None, 'open')]
pt = [shapely.from_wkb(x['geometry']) for x in pl]; a, b = shapely.STRtree(gg).query(pt, 'intersects'); votos = C.defaultdict(list)
for i, j in zip(a, b):
    k = pl[i]['basic_category']
    if k not in NO: votos[j].append((shapely.distance(pt[i], ps[j]), CAT.get(k, 2), pl[i]['confidence']))
for j, l in votos.items():
    if u[j]: continue
    # el uso más votado; a igualdad, el lugar más cercano al centro
    c = C.Counter(x[1] for x in l); m = max(c.values()); u[j] = next(x[1] for x in sorted(l) if c[x[1]] == m); uf[j] = 'lugar dentro de la huella'
poligonos({'commercial', 'retail'}, 2, 'polígono OSM'); poligonos({'residential'}, 1, 'polígono OSM')
# ---------- altura
h = np.zeros(N); f = np.zeros(N, int); p50, p75, p90 = q[:, 0], q[:, 1], q[:, 2]; con = nv > 0
sat = np.where(con, p75, np.nan)
m = con & (p90 >= 15) & (ar < 800) & (u != 3); sat[m] = p90[m]
m = con & (((u == 3) & (ar >= 500)) | (ar >= 2500)); sat[m] = p50[m]
sat = np.clip(sat, 2.2, 90)
# altas dudosas: >= 15 m, chicas, con presencia media < 0.40, fuera de industria y sin otro edificio alto y confiable a 150 m
from scipy.spatial import cKDTree
XY = shapely.get_coordinates(ce); alto = con & (sat >= 15); bueno = alto & (pm >= .4); dud = np.flatnonzero(alto & (pm < .4) & (ar < 600) & ~np.isin(u, (3, 9)))
dud = dud[cKDTree(XY[bueno]).query(XY[dud])[0] > 150]; con = con.copy(); con[dud] = False
relleno = 0
for i in range(N):
    ho, fl = t['height'][i], t['num_floors'][i]
    if ho and ho == 20 and not fl and con[i] and sat[i] < 13.4: ho = None; relleno += 1
    if ho: h[i], f[i] = ho, 1
    elif fl: h[i], f[i] = fl*3+1, 1
    elif con[i]: h[i], f[i] = sat[i], 2
CL = [0, 20, 40, 80, 150, 400, 2000, 1e9]; k = np.digitize(ar, CL)-1; tabla = {}
for c in range(7):
    s = (k == c) & (f == 2); tabla[f'{int(CL[c])}-{int(CL[c+1]) if c < 6 else "mas"} m2'] = v = round(float(np.median(sat[s])), 1); r = (k == c) & (f == 0); h[r] = v; f[r] = 3
# ---------- año
an = np.zeros(N, int); P = np.nan_to_num(pa, nan=0); cub = np.isfinite(pa).all(1) & np.isfinite(pm)
mej = np.full(N, 1e9); kk = np.zeros(N, int); AN = np.zeros(N); DE = np.zeros(N)
for y in range(1, 8):
    A, D = P[:, :y], P[:, y:]; s = ((A-A.mean(1, keepdims=True))**2).sum(1)+((D-D.mean(1, keepdims=True))**2).sum(1)
    w = s < mej; mej[w] = s[w]; kk[w] = y; AN[w] = A.mean(1)[w]; DE[w] = D.mean(1)[w]
mx = np.array([P[i, :kk[i]].max() for i in range(N)]); salto = DE-AN
mn = np.array([P[i, kk[i]:].min() for i in range(N)])
alta = cub & (AN < .20) & (AN < .5*DE) & (DE >= .34) & (salto >= np.where((kk == 1) | (kk == 7), .40, .30)) & (mx < .30) & (mn > .20)
_, vec = cKDTree(XY).query(XY, k=9); solo = alta & (alta[vec[:, 1:]].sum(1) == 0)
alta &= ~solo | ((AN < .10) & (salto >= .40))
senal = (np.median(P[:, 5:], 1) >= .34) | (P[:, :3].mean(1) >= .34)
an[cub & senal] = 2016; an[alta] = 2016+kk[alta]
# ---------- base
b = np.zeros(N); lo, la = shapely.get_x(shapely.centroid(gg)), shapely.get_y(shapely.centroid(gg))
dem = os.path.expanduser('~/work/dem_tampico.tif')
if os.path.exists(dem):
    from scipy.ndimage import map_coordinates
    with rasterio.open(dem) as d: Z = d.read(1).astype('float32'); T = ~d.transform
    def z_en(x, y): c, r = T*(np.asarray(x), np.asarray(y)); return map_coordinates(Z, [np.asarray(r)-.5, np.asarray(c)-.5], order=1, mode='nearest')
    b = z_en(lo, la); gr = np.flatnonzero(ar > 600)
    for i in gr: c = shapely.get_coordinates(gg[i]); v = np.append(z_en(c[:, 0], c[:, 1]), b[i]); b[i] = np.median(v)
    agua = b < .3
    for i in np.flatnonzero(agua):   # huellas en la orilla: el raster de agua vale -2; se toma el punto seco más alto del contorno
        c = shapely.get_coordinates(gg[i]); b[i] = max(.5, z_en(c[:, 0], c[:, 1]).max() if len(c) else 0)
    print('bases en agua u orilla corregidas', int(agua.sum()))
# ---------- color de techo (si ya existe el muestreo de Sentinel-2)
col = np.full(N, -1)
if os.path.exists(TMP+'color.npy'):
    x = np.load(TMP+'color.npy')
    if len(x) == N: col = x
# id entero estable por orden espacial (tesela z14 y luego posición)
X = ((lo+180)/360*2**22).astype(int); Y = ((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*2**22).astype(int)
orden = np.lexsort((X, Y, X >> 8, Y >> 8)); ident = np.empty(N, int); ident[orden] = np.arange(1, N+1)
nom = [(n if n and cls[i] != 'house' and len(n) > 3 and not n.startswith(('E-', 'Lote')) else None) for i, n in enumerate(t['nombre'])]
pq.write_table(pa_.table(dict(id=t['id'], wkb=list(shapely.to_wkb(gg)), lon=lo, lat=la, area=ar, h=np.round(h, 1), f=f, u=u, uf=list(uf), a=an, b=np.round(b, 1), c=col, i=ident, n=nom, fuente=t['fuente'],
                             p50=p50, p90=p90, pm=pm)), TMP+'edificios.parquet')
R = dict(n=N, altas_dudosas_descartadas=len(dud), osm_relleno_descartado=relleno, origen_altura={int(k): int(v) for k, v in C.Counter(f).items()}, tabla_supuesta=tabla, anios={int(k): int(v) for k, v in sorted(C.Counter(an).items())}, usos={int(k): int(v) for k, v in sorted(C.Counter(u).items())},
         origen_uso=dict(C.Counter(uf)), base=[round(float(v), 1) for v in np.percentile(b, [0, 1, 50, 99, 100])], alturas_pct=[round(float(v), 1) for v in np.percentile(h, [1, 5, 25, 50, 75, 95, 99, 99.9, 100])])
json.dump(R, open(TMP+'atributos.json', 'w'), ensure_ascii=False, indent=1); print(json.dumps(R, ensure_ascii=False))
