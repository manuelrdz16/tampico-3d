#!/usr/bin/env python3
"""P2-11. resumen.json: composición por municipio, con fuente y fecha de cada cifra. Las cifras de INEGI van aparte (contexto_inegi)."""
from p2_comun import *
import collections as C
t = pq.read_table(TMP+'edificios.parquet').to_pydict(); N = len(t['h']); h = np.array(t['h']); f = np.array(t['f']); u = np.array(t['u']); a = np.array(t['a']); ar = np.array(t['area'])
pt = shapely.points(t['lon'], t['lat']); mu = municipios(); de = np.array(['']*N, dtype=object)
for n, m in mu.items(): shapely.prepare(m); de[shapely.contains(m, pt)] = n
mr = json.load(open(TMP+'municipios_raster.json')); US = {0: 'sin_dato', 1: 'vivienda', 2: 'comercio', 3: 'industria', 4: 'educacion', 5: 'salud', 6: 'culto', 7: 'gobierno_cultura', 8: 'hotel', 9: 'tanque', 10: 'oficina'}
def bloque(m):
    q = dict(edificios=int(m.sum()), huella_construida_km2=round(float(ar[m].sum()/1e6), 2), huella_mediana_m2=round(float(np.median(ar[m]))))
    q['altura_origen'] = {'osm': int((f[m] == 1).sum()), 'satelite': int((f[m] == 2).sum()), 'supuesta': int((f[m] == 3).sum())}
    s = m & (f != 3); q['altura_m_percentiles_sin_supuestas'] = {str(p): round(float(np.percentile(h[s], p)), 1) for p in (10, 50, 90, 99)}
    q['por_altura'] = {k: int((s & (h >= lo) & (h < hi)).sum()) for k, lo, hi in (('hasta_4_m', 0, 4.05), ('4_a_7_m', 4.05, 7.05), ('7_a_10_m', 7.05, 10.05), ('10_a_20_m', 10.05, 20.05), ('mas_de_20_m', 20.05, 999))}
    q['usos'] = {US[k]: int((u[m] == k).sum()) for k in range(11)}
    q['aparicion'] = {'2016_o_antes': int((a[m] == 2016).sum()), **{str(y): int((a[m] == y).sum()) for y in range(2017, 2024)}, 'sin_senal': int((a[m] == 0).sum())}
    q['nuevos_2017_2023'] = int((a[m] > 2016).sum()); q['huella_nueva_2017_2023_km2'] = round(float(ar[m & (a > 2016)].sum()/1e6), 3)
    return q
# calles por municipio
seg = lee('segment').to_pylist(); sg = np.array([shapely.from_wkb(x['geometry']) for x in seg]); GR = dict(motorway='autopista_y_troncal', trunk='autopista_y_troncal', primary='primaria', secondary='secundaria', tertiary='terciaria', residential='residencial', living_street='residencial', unclassified='local_sin_clasificar', unknown='local_sin_clasificar', service='servicio',
     footway='peatonal_y_ciclista', path='peatonal_y_ciclista', pedestrian='peatonal_y_ciclista', steps='peatonal_y_ciclista', cycleway='peatonal_y_ciclista', track='brecha')
cl = np.array([('via_ferrea' if x['subtype'] == 'rail' else GR.get(x['class'], 'local_sin_clasificar')) for x in seg]); infra = lee('infrastructure').to_pylist(); ig = np.array([shapely.from_wkb(x['geometry']) for x in infra]); ic = np.array([x['class'] for x in infra])
arb = json.load(open(TMP+'arboles_resumen.json')); B = np.fromfile(SAL+'arboles.bin', dtype=[('x', '<u2'), ('y', '<u2'), ('h', 'u1'), ('v', 'u1')]); J = json.load(open(SAL+'arboles.json')); lo = np.zeros(len(B)); la = lo.copy()
for k, (o, n) in J.items():
    _, x, y = map(int, k.split('/')); s = slice(o//6, o//6+n); lo[s] = (x+B['x'][s]/65535)/2**14*360-180; la[s] = np.degrees(np.arctan(np.sinh(np.pi*(1-2*(y+B['y'][s]/65535)/2**14))))
ap = shapely.points(lo, la)
def lineas_km(m):
    r = {}
    def L(gs): return round(float(shapely.length(a_utm(shapely.intersection(gs, m))).sum()/1000), 1)
    q = {k: L(sg[(cl == k)]) for k in sorted(set(cl))}; r['calles_km'] = {k: v for k, v in q.items() if k != 'via_ferrea'}; r['calles_km_total_vehicular'] = round(sum(v for k, v in q.items() if k not in ('via_ferrea', 'peatonal_y_ciclista')), 1); r['via_ferrea_km'] = q.get('via_ferrea', 0)
    d = shapely.intersects(ig, m); pol = shapely.get_type_id(ig) >= 3
    r['industria_y_puerto'] = dict(muelles=int(((ic == 'pier') & d).sum()), lineas_electricas_km=L(ig[ic == 'power_line']), torres_electricas=int(((ic == 'power_tower') & d).sum()), subestaciones=int(((ic == 'substation') & d).sum()), ductos_mapeados_km=L(ig[ic == 'pipeline']))
    return r
R = {}
def todo(n, m, g):
    q = bloque(m); q.update(lineas_km(g)); q['industria_y_puerto']['tanques'] = int((m & (u == 9)).sum()); q['arboles_en_el_atlas'] = int(shapely.contains(g, ap).sum()); x = mr[n]; q['superficie_en_el_area_km2'] = x['km2']; q['cobertura_km2'] = x['cobertura_km2']
    q['cobertura_pct'] = {k: round(100*v/x['km2'], 1) for k, v in x['cobertura_km2'].items()}; q['poblacion_estimada_hrsl'] = x['poblacion_hrsl']; q['relieve'] = {k: x[k] for k in ('elevacion_m', 'tierra_bajo_2m_km2', 'tierra_bajo_5m_km2')}; return q
for n in ('Tampico', 'Ciudad Madero', 'Altamira', 'Pueblo Viejo', 'Pánuco', 'Tampico Alto'): R[n] = todo(n, de == n, mu[n]); print(n, R[n]['edificios'])
T = todo('area_atlas', np.ones(N, bool), CAJA)
of = [x for x in json.load(open(ATLAS+'datos/perfil_oficial.json')) if x['tema'] in ('poblacion', 'vivienda', 'territorio') and x['lugar'] in ('Tampico', 'Ciudad Madero', 'Altamira', 'Pueblo Viejo') and 'inegi.org.mx' in x['fuente_url']]
ag = pq.read_table(TMP+'agua.parquet').to_pydict(); ga = a_utm(shapely.intersection(shapely.from_wkb(ag['wkb']), CAJA)); K = C.Counter(); KN = C.Counter()
for ti, n, g in zip(ag['tipo'], ag['nombre'], ga): K[ti] += g.area/1e6; KN[n or ti] += g.area/1e6
F = {'edificios, huellas': 'Overture Maps 2026-12-16.0 (OpenStreetMap, Microsoft ML Buildings, Google Open Buildings)', 'alturas': 'OSM; Google Open Buildings 2.5D Temporal v1, corte 30-jun-2023 (error medio publicado 1.5 m, medido fuera de México); supuestas por tamaño',
     'aparicion': 'Google Open Buildings 2.5D Temporal v1, cortes 30-jun de 2016 a 2023; regla en pipeline/p2_04_atributos.py', 'usos': 'OSM y Overture Places 2026-12-16.0', 'calles, vías, industria y puerto': 'OpenStreetMap vía Overture 2026-12-16.0', 'cobertura': 'ESA WorldCover 2021 v200 (10 m)',
     'poblacion_estimada_hrsl': 'Meta y CIESIN HRSL v1.1, archivo publicado en abril de 2021; el archivo no indica año de referencia', 'relieve': 'Copernicus GLO-30 acondicionado para el atlas (dem_tampico.tif); corregido por edificios, error típico de 1 a 2.5 m contra LiDAR de INEGI', 'arboles': 'Meta y WRI, altura de copas v2 (80 % de imágenes 2018-2020)', 'agua': 'OSM vía Overture 2026-12-16.0'}
top = sorted(np.flatnonzero(f != 3), key=lambda i: -h[i])[:40]
json.dump(dict(generado='2026-12-23', area=BBOX, fuentes=F, avisos=['Altamira, Pánuco, Tampico Alto y Pueblo Viejo están recortados por el área del atlas: sus cifras no son del municipio completo.', 'El conteo es de huellas, no de viviendas ni de edificios registrados.'], limpieza_huellas=json.load(open(TMP+'huellas.json')), alturas_supuestas_m=json.load(open(TMP+'atributos.json'))['tabla_supuesta'],
     total=T, municipios=R, agua_km2=dict(por_tipo={k: round(v, 2) for k, v in K.items()}, por_nombre={k: round(v, 2) for k, v in KN.most_common(16)}), arboles=arb, contexto_inegi=[{k: x[k] for k in ('lugar', 'indicador', 'valor', 'unidad', 'fecha', 'fuente_nombre', 'fuente_url')} for x in of]), open(SAL+'resumen.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(json.dumps(T, ensure_ascii=False)); print(json.dumps(dict(K)), KN.most_common(16)); print(os.path.getsize(SAL+'resumen.json'))
