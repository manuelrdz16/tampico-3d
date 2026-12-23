# De qué está hecha la zona de Tampico: composición a partir de datos abiertos

Generado el 23 de diciembre de 2026 por `pipeline/p2_12_perfil.py` a partir de `web/public/datos/resumen.json`. Todo lo que no dice INEGI es una medición del atlas sobre datos abiertos, no una cifra oficial.

**Ámbito.** Rectángulo de 98.06 a 97.74 grados oeste y de 22.10 a 22.56 grados norte. Tampico y Ciudad Madero caben completos. **Altamira y Pueblo Viejo están recortados** (543.3 de 1,661.9 km2 y 250.1 de 288.7 km2): sus renglones hablan solo de lo que cae en el mapa.
*La columna "Área completa" suma además las partes de Pánuco (9,877 huellas) y Tampico Alto (3,392 huellas), en Veracruz.

## En corto

- Hay **266,731 huellas de edificio** en el mapa, que cubren 32.5 km2.
- La zona es baja: la mitad de las huellas con altura estimada mide 4.0 m o menos y solo 134 pasan de 20 m.
- De las alturas, **138 vienen de OpenStreetMap, 234,697 son estimación de satélite y 31,896 son supuestas** por el tamaño de la huella. Ninguna es un levantamiento.
- Entre 2017 y 2023 aparecen 9,024 huellas nuevas con señal clara, 3,902 de ellas en Altamira.
- El agua ocupa 41.5 % del rectángulo y el manglar 70.1 km2 (4.2 %).

## Edificios

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| Huellas | 78,016 | 62,929 | 86,827 | 25,690 | 266,731 |
| Superficie de huellas, km2 | 11.33 | 8.03 | 10.20 | 1.80 | 32.46 |
| Huella mediana, m2 | 85 | 82 | 60 | 49 | 70 |

Fuente: Overture Maps, versión 2026-12-16.0. De 266,731 huellas, 193,785 son de Microsoft, 70,940 de Google y 2,006 de OpenStreetMap. Se quitaron 153 duplicadas y 10 que el atlas reemplaza con un modelo de monumento, y se recortaron 3,940 que se encimaban.

Una huella no es una vivienda ni un edificio registrado. Los modelos automáticos juntan casas pegadas o parten una casa en varios techos, así que el conteo no se debe comparar uno a uno con las viviendas de INEGI.

## Alturas

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| De OpenStreetMap | 77 | 8 | 53 | 0 | 138 |
| Estimadas por satélite (2023) | 73,654 | 59,311 | 67,901 | 22,773 | 234,697 |
| Supuestas por tamaño | 4,285 | 3,610 | 18,873 | 2,917 | 31,896 |
| Parte supuesta | 5.5 % | 5.7 % | 21.7 % | 11.4 % | 12.0 % |

Distribución, sin contar las supuestas:

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| Hasta 4 m | 36,943 | 31,306 | 47,917 | 20,004 | 145,512 |
| Más de 4 y hasta 7 m | 33,361 | 26,250 | 17,775 | 2,660 | 81,638 |
| Más de 7 y hasta 10 m | 2,824 | 1,301 | 1,643 | 87 | 5,931 |
| Más de 10 y hasta 20 m | 570 | 426 | 565 | 20 | 1,620 |
| Más de 20 m | 33 | 36 | 54 | 2 | 134 |
| Mediana, m | 4.0 | 4.0 | 4.0 | 3.0 | 4.0 |
| Percentil 99, m | 10.0 | 9.5 | 10.0 | 6.5 | 9.5 |

Fuente: Google Open Buildings 2.5D Temporal v1, corte del 30 de junio de 2023; OpenStreetMap vía Overture 2026-12-16.0.

**Qué tan buenas son.** Google publica un error medio de 1.5 m, medido en Norteamérica, Europa y Japón, y avisa de errores grandes en edificios altos de otras regiones. Aquí se comparó con lo poco que hay:

- 82 edificios con número de niveles en OSM (3 m por nivel más 1 m): el satélite queda 1.5 m abajo en la mediana, con error absoluto medio de 3.3 m.
- 60 edificios con altura escrita en OSM: 3.0 m arriba en la mediana y 4.4 m de error absoluto medio. Las alturas de OSM también son aproximadas.
- Edificio de la Luz: 28.5 m por satélite contra 25 m estimados en su expediente. Palacio Municipal: 19 contra 16.5 m. Aduana: 14.5 contra 17 m. Estadio Tamaulipas: 14.5 contra 17 m.
- La Catedral sale de 14.5 m porque el satélite ve la nave y no las torres. La Rueda de Tampico sale de 17.5 m y mide 50 m. Por eso los monumentos se modelan aparte.
- Arriba de 40 m la cifra es indicativa. Las torres más altas del mapa (77 m en Tampico, y 76, 74.5 y 64.5 m en Velamar, Altamira) pueden estar infladas: la constructora anuncia 16 niveles y azotea para Milos, otra torre de ese conjunto ([Grupo Velas](https://laescondida.grupovelas.com/milos)).

Se descartaron 39 alturas de 20 m exactos en edificios vecinos del centro, que parecen un valor de relleno en OSM y que el satélite contradice, y 28 alturas mayores de 15 m poco creíbles en huellas chicas. Las supuestas usan la mediana local por tamaño: 0 a 20 m2: 3.0 m, 20 a 40 m2: 3.0 m, 40 a 80 m2: 3.5 m, 80 a 150 m2: 4.0 m, 150 a 400 m2: 5.0 m, 400 a 2000 m2: 6.0 m, más de 2000 m2: 9.0 m.

## Crecimiento 2016 a 2023

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| 2017 | 208 | 232 | 270 | 111 | 882 |
| 2018 | 200 | 290 | 423 | 136 | 1,133 |
| 2019 | 237 | 350 | 556 | 190 | 1,433 |
| 2020 | 210 | 184 | 587 | 190 | 1,291 |
| 2021 | 221 | 223 | 694 | 255 | 1,554 |
| 2022 | 275 | 215 | 812 | 224 | 1,679 |
| 2023 | 185 | 119 | 560 | 110 | 1,052 |
| **Suma 2017 a 2023** | **1,536** | **1,613** | **3,902** | **1,216** | **9,024** |
| Huella nueva, km2 | 0.23 | 0.18 | 0.56 | 0.10 | 1.13 |
| Ya estaban en 2016 | 67,804 | 54,296 | 58,038 | 19,269 | 208,451 |
| Sin señal suficiente | 8,676 | 7,020 | 24,887 | 5,205 | 49,256 |

Fuente: presencia anual de edificios de Google Open Buildings 2.5D Temporal v1 (cortes del 30 de junio). El año dice cuándo el satélite empieza a ver el edificio, no cuándo se construyó, y 2016 significa 2016 o antes.

La serie parpadea de un año a otro, así que la regla es conservadora: pide un salto claro y sostenido, y más evidencia si no hay otro edificio nuevo junto. Con una regla más suelta salían unas 18,200 altas, la mayoría sueltas y dudosas. La cifra es un piso, no un total. No se miden demoliciones ni ampliaciones.

## Usos

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| Vivienda | 7,995 | 108 | 3,439 | 545 | 13,917 |
| Comercio | 1,556 | 880 | 557 | 50 | 3,062 |
| Industria | 153 | 1,277 | 3,923 | 383 | 5,901 |
| Educación | 490 | 229 | 510 | 69 | 1,349 |
| Salud | 219 | 132 | 55 | 3 | 409 |
| Culto | 82 | 55 | 50 | 10 | 200 |
| Gobierno y cultura | 60 | 23 | 43 | 4 | 135 |
| Hotel | 55 | 43 | 23 | 1 | 124 |
| Tanques | 7 | 187 | 0 | 0 | 194 |
| Oficinas | 114 | 61 | 32 | 4 | 217 |
| Sin dato | 67,285 | 59,934 | 78,195 | 24,621 | 241,223 |

Fuente: OpenStreetMap y Overture Places, versión 2026-12-16.0.

**90.4 % de las huellas no tiene dato de uso.** Lo más probable es que la mayoría sean casas, pero ninguna fuente abierta lo dice y el atlas no lo rellena. La vivienda sale solo de unas 20 zonas que OSM marca como habitacionales, por lo que esta tabla sirve para ubicar equipamiento y no para sacar proporciones. El comercio está subcontado.

## Calles

Kilómetros de eje en OpenStreetMap (Overture 2026-12-16.0). Las avenidas con camellón cuentan dos veces, una por sentido.

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| Autopista y troncal | 20 | 9 | 130 | 19 | 228 |
| Primaria | 47 | 30 | 7 | 0 | 85 |
| Secundaria | 68 | 55 | 50 | 32 | 213 |
| Terciaria | 84 | 43 | 136 | 62 | 386 |
| Residencial | 635 | 472 | 934 | 263 | 2,458 |
| Local sin clasificar | 23 | 22 | 201 | 48 | 363 |
| De servicio | 126 | 99 | 210 | 23 | 479 |
| Brechas | 2 | 2 | 67 | 13 | 86 |
| Peatonal y ciclista | 46 | 15 | 24 | 14 | 106 |
| **Total vehicular** | **1,004** | **733** | **1,735** | **461** | **4,298** |
| Vía férrea | 27 | 38 | 180 | 10 | 285 |

## Agua, manglar y verde

Porcentaje de la superficie de cada municipio dentro del mapa:

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| Agua | 18.1 % | 5.6 % | 14.7 % | 32.3 % | 41.5 % |
| Manglar | 15.9 % | 3.7 % | 2.7 % | 8.3 % | 4.2 % |
| Humedal con hierbas | 5.4 % | 1.9 % | 6.4 % | 0.3 % | 3.2 % |
| Arbolado | 8.7 % | 11.0 % | 15.3 % | 19.4 % | 11.4 % |
| Pastizal | 18.2 % | 14.9 % | 32.8 % | 33.5 % | 23.6 % |
| Cultivo | 0.2 % | 0.2 % | 15.4 % | 2.1 % | 6.9 % |
| Construido | 32.4 % | 59.9 % | 8.7 % | 3.6 % | 7.6 % |
| Suelo desnudo y arena | 0.4 % | 2.9 % | 3.8 % | 0.5 % | 1.5 % |

Fuente: ESA WorldCover 2021 v200, 10 m por píxel. "Construido" es suelo cubierto por ciudad, no la suma de techos.

Superficie de los cuerpos de agua según el contorno de OpenStreetMap, solo lo que cae en el mapa: Laguna de Pueblo Viejo 83.6 km2, Champayán 63.9, Chairel 45.0, Mayorazgo 15.5, Marismas 14.0, La Vega Escondida 13.2, río Pánuco 14.8 y Laguna del Carpintero 0.71. El nivel sube y baja con las lluvias, así que otras fuentes dan otras superficies.

El manglar de la Laguna del Carpintero no aparece como manglar en WorldCover, que lo clasifica como arbolado. El mapa lo marca aparte, con contorno aproximado, porque está documentado: 13.19 ha según el [Periódico Oficial de Tamaulipas, 25 de agosto de 2020](https://po.tamaulipas.gob.mx/wp-content/uploads/2020/08/cxlv-102-250820F-ANEXO.pdf), y 10.80 ha según el [Boletín de la Asociación Española de Geografía, 2025](https://bage.age-geografia.es/ojs/index.php/bage/article/download/3418/1111113183/9704).

El atlas dibuja 302,629 árboles. Son cimas de copa detectadas en el mapa de altura de copas de Meta y WRI (v2, error medio publicado de 3.0 m, 80 % de las imágenes de 2018 a 2020) cerca de zonas construidas y parques. No es un censo de arbolado.

## Población

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo |
|---|---:|---:|---:|---:|
| Estimación HRSL dentro del mapa | 262,050 | 188,160 | 307,533 | 55,796 |
| **INEGI, Censo 2020, municipio completo** | **297,562** | **205,933** | **269,790** | **57,909** |
| INEGI, Encuesta Intercensal 2025, en viviendas particulares | 287,030 | 197,097 | 272,734 | 53,807 |

Fuentes: Meta y CIESIN, High Resolution Settlement Layer v1.1 (archivo publicado en abril de 2021, no indica el año de referencia); INEGI, [Censo 2020](https://www.inegi.org.mx/contenidos/productos/prod_serv/contenidos/espanol/bvinegi/productos/nueva_estruc/702825198015.pdf) y [Panorama 2025](https://www.inegi.org.mx/app/panorama2025/doc/PSM2025_Tabla_Indicadores_Estatal-Municipal.xlsx).

**La cifra buena es la de INEGI.** HRSL reparte población censal sobre los techos que detecta y aquí solo sirve para ver dónde se concentra la gente en celdas de 150 m. Se equivoca en el reparto: da a Tampico 11.9 % menos que el censo, y a la parte de Altamira que cabe en el mapa más gente que la que INEGI cuenta en todo el municipio.

## Puerto, industria y energía

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| Tanques de almacenamiento | 7 | 187 | 0 | 0 | 194 |
| Muelles y embarcaderos | 50 | 25 | 6 | 49 | 180 |
| Líneas eléctricas, km | 42 | 15 | 235 | 65 | 450 |
| Torres eléctricas | 141 | 75 | 789 | 224 | 1,486 |
| Subestaciones | 7 | 2 | 32 | 1 | 44 |
| Ductos mapeados, km | 0 | 10 | 76 | 21 | 124 |

Fuente: OpenStreetMap vía Overture 2026-12-16.0. Son los objetos que alguien dibujó, así que cuentan de menos: hay tanques y ductos sin mapear. Un muelle que toca el límite de dos municipios cuenta en ambos.

## Terreno bajo

|  | Tampico | Ciudad Madero | Altamira | Pueblo Viejo | Área completa* |
|---|---:|---:|---:|---:|---:|
| Tierra a menos de 2 m, km2 | 29.2 | 3.6 | 62.2 | 32.9 | 172.3 |
| Tierra a menos de 5 m, km2 | 44.4 | 23.2 | 110.3 | 72.6 | 338.3 |
| Altitud mediana, m | 5.6 | 5.0 | 13.5 | 7.2 | 9.2 |

Fuente: Copernicus GLO-30, corregido en el atlas para quitar el efecto de edificios (`pipeline/p1_04_dem.py`). Contra el LiDAR de INEGI disponible al poniente, su error típico es de 1 m en terreno abierto y zona urbana y de 2.5 m bajo arbolado, así que los cortes de 2 y 5 m son aproximados. **No es un mapa de riesgo de inundación.**

## Límites que conviene tener presentes

- Las fuentes son de años distintos: cobertura de 2021, alturas de 2023, huellas y calles de diciembre de 2026.
- Los límites municipales son los de OpenStreetMap, no el Marco Geoestadístico de INEGI.
- Los nombres y la posición de unas 34 colonias de Tampico y Madero salen de las direcciones de los comercios. Son aproximados y no marcan límites.
- Los datos de INEGI se citan como contexto. No se mezclaron con las mediciones del atlas para obtener ninguna cifra.
