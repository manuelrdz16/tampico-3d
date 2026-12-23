#!/usr/bin/env python3
"""P2-12. Escribe docs/perfil-composicion.md a partir de resumen.json (las comparaciones de altura vienen de p2_91_valida.py y de los expedientes de monumentos; el resto se lee del JSON)."""
from p2_comun import *
R = json.load(open(SAL+'resumen.json')); O = json.load(open(ATLAS+'datos/perfil_oficial.json')); M = R['municipios']; T = R['total']; L = ['Tampico', 'Ciudad Madero', 'Altamira', 'Pueblo Viejo']; C4 = L+['Total']
n0 = lambda v: f'{v:,.0f}'; n1 = lambda v: f'{v:,.1f}'; n2 = lambda v: f'{v:,.2f}'; pc = lambda a, b: f'{100*a/b:.1f} %'
B = {**{k: M[k] for k in L}, 'Total': T}
def tabla(cab, filas): return '| '+' | '.join(cab)+' |\n|'+'|'.join(['---']+['---:']*(len(cab)-1))+'|\n'+'\n'.join('| '+' | '.join(str(c) for c in f)+' |' for f in filas)+'\n'
def fila(e, f): return [e]+[f(B[k]) for k in C4]
def of(lugar, ind):
    x = next((x for x in O if x['lugar'] == lugar and x['indicador'].startswith(ind)), None); return x
CAB = ['']+L+['Área completa*']; s = []
w = s.append; H = T['altura_origen']; N = T['edificios']
w(f"""# De qué está hecha la zona de Tampico: composición a partir de datos abiertos

Generado el 23 de diciembre de 2026 por `pipeline/p2_12_perfil.py` a partir de `web/public/datos/resumen.json`. Todo lo que no dice INEGI es una medición del atlas sobre datos abiertos, no una cifra oficial.

**Ámbito.** Rectángulo de {-R['area'][0]:.2f} a {-R['area'][2]:.2f} grados oeste y de {R['area'][1]:.2f} a {R['area'][3]:.2f} grados norte. Tampico y Ciudad Madero caben completos. **Altamira y Pueblo Viejo están recortados** ({n1(M['Altamira']['superficie_en_el_area_km2'])} de {of('Altamira', 'Superficie municipal')['valor']:,} km2 y {n1(M['Pueblo Viejo']['superficie_en_el_area_km2'])} de {of('Pueblo Viejo', 'Superficie municipal')['valor']} km2): sus renglones hablan solo de lo que cae en el mapa.
*La columna "Área completa" suma además las partes de Pánuco ({n0(M['Pánuco']['edificios'])} huellas) y Tampico Alto ({n0(M['Tampico Alto']['edificios'])} huellas), en Veracruz.

## En corto

- Hay **{n0(N)} huellas de edificio** en el mapa, que cubren {n1(T['huella_construida_km2'])} km2.
- La zona es baja: la mitad de las huellas con altura estimada mide {T['altura_m_percentiles_sin_supuestas']['50']} m o menos y solo {n0(T['por_altura']['mas_de_20_m'])} pasan de 20 m.
- De las alturas, **{H['osm']} vienen de OpenStreetMap, {n0(H['satelite'])} son estimación de satélite y {n0(H['supuesta'])} son supuestas** por el tamaño de la huella. Ninguna es un levantamiento.
- Entre 2017 y 2023 aparecen {n0(T['nuevos_2017_2023'])} huellas nuevas con señal clara, {n0(M['Altamira']['nuevos_2017_2023'])} de ellas en Altamira.
- El agua ocupa {T['cobertura_pct']['agua']} % del rectángulo y el manglar {n1(T['cobertura_km2']['manglar'])} km2 ({T['cobertura_pct']['manglar']} %).

## Edificios
""")
w(tabla(CAB, [fila('Huellas', lambda q: n0(q['edificios'])), fila('Superficie de huellas, km2', lambda q: n2(q['huella_construida_km2'])), fila('Huella mediana, m2', lambda q: q['huella_mediana_m2'])]))
lh = R['limpieza_huellas']
w(f"""Fuente: Overture Maps, versión 2026-12-16.0. De {n0(lh['salida'])} huellas, {n0(lh['por_fuente']['Microsoft ML Buildings'])} son de Microsoft, {n0(lh['por_fuente']['Google Open Buildings'])} de Google y {n0(lh['por_fuente']['OpenStreetMap'])} de OpenStreetMap. Se quitaron {lh['duplicadas_quitadas']} duplicadas y {lh['reemplazadas_por_monumento']} que el atlas reemplaza con un modelo de monumento, y se recortaron {n0(lh['recortadas'])} que se encimaban.

Una huella no es una vivienda ni un edificio registrado. Los modelos automáticos juntan casas pegadas o parten una casa en varios techos, así que el conteo no se debe comparar uno a uno con las viviendas de INEGI.

## Alturas
""")
w(tabla(CAB, [fila('De OpenStreetMap', lambda q: n0(q['altura_origen']['osm'])), fila('Estimadas por satélite (2023)', lambda q: n0(q['altura_origen']['satelite'])), fila('Supuestas por tamaño', lambda q: n0(q['altura_origen']['supuesta'])), fila('Parte supuesta', lambda q: pc(q['altura_origen']['supuesta'], q['edificios']))]))
w('Distribución, sin contar las supuestas:\n'); et = {'hasta_4_m': 'Hasta 4 m', '4_a_7_m': 'Más de 4 y hasta 7 m', '7_a_10_m': 'Más de 7 y hasta 10 m', '10_a_20_m': 'Más de 10 y hasta 20 m', 'mas_de_20_m': 'Más de 20 m'}
w(tabla(CAB, [fila(v, lambda q, k=k: n0(q['por_altura'][k])) for k, v in et.items()]+[fila('Mediana, m', lambda q: q['altura_m_percentiles_sin_supuestas']['50']), fila('Percentil 99, m', lambda q: q['altura_m_percentiles_sin_supuestas']['99'])]))
w(f"""Fuente: Google Open Buildings 2.5D Temporal v1, corte del 30 de junio de 2023; OpenStreetMap vía Overture 2026-12-16.0.

**Qué tan buenas son.** Google publica un error medio de 1.5 m, medido en Norteamérica, Europa y Japón, y avisa de errores grandes en edificios altos de otras regiones. Aquí se comparó con lo poco que hay:

- 82 edificios con número de niveles en OSM (3 m por nivel más 1 m): el satélite queda 1.5 m abajo en la mediana, con error absoluto medio de 3.3 m.
- 60 edificios con altura escrita en OSM: 3.0 m arriba en la mediana y 4.4 m de error absoluto medio. Las alturas de OSM también son aproximadas.
- Edificio de la Luz: 28.5 m por satélite contra 25 m estimados en su expediente. Palacio Municipal: 19 contra 16.5 m. Aduana: 14.5 contra 17 m. Estadio Tamaulipas: 14.5 contra 17 m.
- La Catedral sale de 14.5 m porque el satélite ve la nave y no las torres. La Rueda de Tampico sale de 17.5 m y mide 50 m. Por eso los monumentos se modelan aparte.
- Arriba de 40 m la cifra es indicativa. Las torres más altas del mapa (77 m en Tampico, y 76, 74.5 y 64.5 m en Velamar, Altamira) pueden estar infladas: la constructora anuncia 16 niveles y azotea para Milos, otra torre de ese conjunto ([Grupo Velas](https://laescondida.grupovelas.com/milos)).

Se descartaron 39 alturas de 20 m exactos en edificios vecinos del centro, que parecen un valor de relleno en OSM y que el satélite contradice, y 28 alturas mayores de 15 m poco creíbles en huellas chicas. Las supuestas usan la mediana local por tamaño: {', '.join((f'más de {k.split("-")[0]} m2: {v} m' if 'mas' in k else f'{k.replace("-", " a ")}: {v} m') for k, v in R['alturas_supuestas_m'].items())}.

## Crecimiento 2016 a 2023
""")
w(tabla(CAB, [fila(str(y), lambda q, y=y: n0(q['aparicion'][str(y)])) for y in range(2017, 2024)]+[fila('**Suma 2017 a 2023**', lambda q: f"**{n0(q['nuevos_2017_2023'])}**"), fila('Huella nueva, km2', lambda q: n2(q['huella_nueva_2017_2023_km2'])), fila('Ya estaban en 2016', lambda q: n0(q['aparicion']['2016_o_antes'])), fila('Sin señal suficiente', lambda q: n0(q['aparicion']['sin_senal']))]))
w(f"""Fuente: presencia anual de edificios de Google Open Buildings 2.5D Temporal v1 (cortes del 30 de junio). El año dice cuándo el satélite empieza a ver el edificio, no cuándo se construyó, y 2016 significa 2016 o antes.

La serie parpadea de un año a otro, así que la regla es conservadora: pide un salto claro y sostenido, y más evidencia si no hay otro edificio nuevo junto. Con una regla más suelta salían unas 18,200 altas, la mayoría sueltas y dudosas. La cifra es un piso, no un total. No se miden demoliciones ni ampliaciones.

## Usos
""")
UN = dict(vivienda='Vivienda', comercio='Comercio', industria='Industria', educacion='Educación', salud='Salud', culto='Culto', gobierno_cultura='Gobierno y cultura', hotel='Hotel', tanque='Tanques', oficina='Oficinas', sin_dato='Sin dato')
w(tabla(CAB, [fila(v, lambda q, k=k: n0(q['usos'][k])) for k, v in UN.items()]))
w(f"""Fuente: OpenStreetMap y Overture Places, versión 2026-12-16.0.

**{pc(T['usos']['sin_dato'], N)} de las huellas no tiene dato de uso.** Lo más probable es que la mayoría sean casas, pero ninguna fuente abierta lo dice y el atlas no lo rellena. La vivienda sale solo de unas 20 zonas que OSM marca como habitacionales, por lo que esta tabla sirve para ubicar equipamiento y no para sacar proporciones. El comercio está subcontado.

## Calles
""")
KN = dict(autopista_y_troncal='Autopista y troncal', primaria='Primaria', secundaria='Secundaria', terciaria='Terciaria', residencial='Residencial', local_sin_clasificar='Local sin clasificar', servicio='De servicio', brecha='Brechas', peatonal_y_ciclista='Peatonal y ciclista')
w('Kilómetros de eje en OpenStreetMap (Overture 2026-12-16.0). Las avenidas con camellón cuentan dos veces, una por sentido.\n'); w(tabla(CAB, [fila(v, lambda q, k=k: n0(q['calles_km'].get(k, 0))) for k, v in KN.items()]+[fila('**Total vehicular**', lambda q: f"**{n0(q['calles_km_total_vehicular'])}**"), fila('Vía férrea', lambda q: n0(q['via_ferrea_km']))]))
w('## Agua, manglar y verde\n'); CN = dict(agua='Agua', manglar='Manglar', humedal_herbaceo='Humedal con hierbas', arbolado='Arbolado', pastizal='Pastizal', cultivo='Cultivo', construido='Construido', suelo_desnudo='Suelo desnudo y arena')
w('Porcentaje de la superficie de cada municipio dentro del mapa:\n'); w(tabla(CAB, [fila(v, lambda q, k=k: f"{q['cobertura_pct'][k]} %") for k, v in CN.items()]))
A = R['agua_km2']['por_nombre']
w(f"""Fuente: ESA WorldCover 2021 v200, 10 m por píxel. "Construido" es suelo cubierto por ciudad, no la suma de techos.

Superficie de los cuerpos de agua según el contorno de OpenStreetMap, solo lo que cae en el mapa: Laguna de Pueblo Viejo {n1(A['Laguna de Pueblo Viejo'])} km2, Champayán {n1(A['Laguna de Champayán'])}, Chairel {n1(A['Laguna del Chairel'])}, Mayorazgo {n1(A['Laguna Mayorazgo'])}, Marismas {n1(A['Marismas'])}, La Vega Escondida {n1(A['Laguna La Vega Escondida'])}, río Pánuco {n1(A['Río Pánuco'])} y Laguna del Carpintero {n2(A['Laguna del Carpintero'])}. El nivel sube y baja con las lluvias, así que otras fuentes dan otras superficies.

El manglar de la Laguna del Carpintero no aparece como manglar en WorldCover, que lo clasifica como arbolado. El mapa lo marca aparte, con contorno aproximado, porque está documentado: 13.19 ha según el [Periódico Oficial de Tamaulipas, 25 de agosto de 2020](https://po.tamaulipas.gob.mx/wp-content/uploads/2020/08/cxlv-102-250820F-ANEXO.pdf), y 10.80 ha según el [Boletín de la Asociación Española de Geografía, 2025](https://bage.age-geografia.es/ojs/index.php/bage/article/download/3418/1111113183/9704).

El atlas dibuja {n0(R['arboles']['arboles'])} árboles. Son cimas de copa detectadas en el mapa de altura de copas de Meta y WRI (v2, error medio publicado de 3.0 m, 80 % de las imágenes de 2018 a 2020) cerca de zonas construidas y parques. No es un censo de arbolado.

## Población
""")
w(tabla(['']+L, [['Estimación HRSL dentro del mapa']+[n0(M[k]['poblacion_estimada_hrsl']) for k in L], ['**INEGI, Censo 2020, municipio completo**']+[f"**{n0(of(k, 'Población total, Censo 2020')['valor'])}**" for k in L], ['INEGI, Encuesta Intercensal 2025, en viviendas particulares']+[n0(of(k, 'Población en viviendas particulares, EIC 2025')['valor']) for k in L]]))
w(f"""Fuentes: Meta y CIESIN, High Resolution Settlement Layer v1.1 (archivo publicado en abril de 2021, no indica el año de referencia); INEGI, [Censo 2020]({of('Tampico', 'Población total, Censo 2020')['fuente_url']}) y [Panorama 2025]({of('Tampico', 'Población en viviendas particulares, EIC 2025')['fuente_url']}).

**La cifra buena es la de INEGI.** HRSL reparte población censal sobre los techos que detecta y aquí solo sirve para ver dónde se concentra la gente en celdas de 150 m. Se equivoca en el reparto: da a Tampico {pc(of('Tampico', 'Población total, Censo 2020')['valor']-M['Tampico']['poblacion_estimada_hrsl'], of('Tampico', 'Población total, Censo 2020')['valor'])} menos que el censo, y a la parte de Altamira que cabe en el mapa más gente que la que INEGI cuenta en todo el municipio.

## Puerto, industria y energía
""")
w(tabla(CAB, [fila('Tanques de almacenamiento', lambda q: q['industria_y_puerto']['tanques']), fila('Muelles y embarcaderos', lambda q: q['industria_y_puerto']['muelles']), fila('Líneas eléctricas, km', lambda q: n0(q['industria_y_puerto']['lineas_electricas_km'])), fila('Torres eléctricas', lambda q: n0(q['industria_y_puerto']['torres_electricas'])), fila('Subestaciones', lambda q: q['industria_y_puerto']['subestaciones']), fila('Ductos mapeados, km', lambda q: n0(q['industria_y_puerto']['ductos_mapeados_km']))]))
w(f"""Fuente: OpenStreetMap vía Overture 2026-12-16.0. Son los objetos que alguien dibujó, así que cuentan de menos: hay tanques y ductos sin mapear. Un muelle que toca el límite de dos municipios cuenta en ambos.

## Terreno bajo
""")
w(tabla(CAB, [fila('Tierra a menos de 2 m, km2', lambda q: n1(q['relieve']['tierra_bajo_2m_km2'])), fila('Tierra a menos de 5 m, km2', lambda q: n1(q['relieve']['tierra_bajo_5m_km2'])), fila('Altitud mediana, m', lambda q: q['relieve']['elevacion_m']['50'])]))
w("""Fuente: Copernicus GLO-30, corregido en el atlas para quitar el efecto de edificios (`pipeline/p1_04_dem.py`). Contra el LiDAR de INEGI disponible al poniente, su error típico es de 1 m en terreno abierto y zona urbana y de 2.5 m bajo arbolado, así que los cortes de 2 y 5 m son aproximados. **No es un mapa de riesgo de inundación.**

## Límites que conviene tener presentes

- Las fuentes son de años distintos: cobertura de 2021, alturas de 2023, huellas y calles de diciembre de 2026.
- Los límites municipales son los de OpenStreetMap, no el Marco Geoestadístico de INEGI.
- Los nombres y la posición de unas 34 colonias de Tampico y Madero salen de las direcciones de los comercios. Son aproximados y no marcan límites.
- Los datos de INEGI se citan como contexto. No se mezclaron con las mediciones del atlas para obtener ninguna cifra.
""")
open(ATLAS+'docs/perfil-composicion.md', 'w').write('\n'.join(s)); print(len('\n'.join(s)))
