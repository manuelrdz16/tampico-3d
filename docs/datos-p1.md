# Datos P1: relieve, agua y ráster

Recuadro: oeste -98.06, sur 22.10, este -97.74, norte 22.56. Procesado el 23 de diciembre de 2026.
Se rehace corriendo en orden `pipeline/p1_00_*.py` a `p1_12_*.py` (el 09 dos veces: sin argumento y con `lluvias`).
Intermedios en `~/work/tmp_p1`, salidas en `web/public/datos/`.

## Fuentes

| Fuente | Fecha | Resolución | Licencia y crédito | Se usa en |
|---|---|---|---|---|
| Copernicus DEM GLO-30 (modelo de superficie) | radar 2011 a 2015 | 30 m | Gratuita con crédito: © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, provisto por la Unión Europea y la ESA | relieve |
| Tilezen / Terrain Tiles en AWS, hojas `mx_lidar/7028250053xx_b` del INEGI | sin fecha en la tesela | 5 m de origen, leído a 8.9 m | INEGI, términos de libre uso con crédito; compilación Mapzen/Tilezen | sólo calibrar y medir error |
| Overture Maps (agua, rompeolas, muelles, edificios, límites), casi todo OpenStreetMap | descarga dic 2026 | vector | ODbL, © colaboradores de OpenStreetMap | agua, relieve, estadísticas |
| Sentinel-2 L2A (COG de Element 84 en AWS), 14QPK y 14QNK | ver abajo | 10 y 20 m | Contiene datos Copernicus Sentinel modificados 2024-2026 | satélite, color del agua |
| JRC Global Surface Water v1.4 | 1984 a 2021 | 30 m | EC JRC/Google, uso libre con crédito | agua histórica |
| ESA WorldCover v200 | 2021 | 10 m | CC BY 4.0, © ESA WorldCover 2021 | cobertura |

## Relieve (`~/work/dem_tampico.tif`, `relieve.pmtiles`)

**Qué modelo y por qué.** Se revisó la cabecera de origen de cada tesela de Tilezen. El LiDAR de 5 m del INEGI, que sí es terreno sin edificios, cubre sólo al oeste de la longitud -97.889 (Altamira, lagunas, poniente de Tampico). El centro de Tampico, Ciudad Madero y la costa salen ahí de SRTM, del año 2000 y con varios metros de ruido. Además, las hojas LiDAR quedan entre 0 y 3.6 m por encima de GLO-30, con un desfase distinto en cada hoja que en general aparece también sobre el agua. Por eso la base única es GLO-30 y el LiDAR se usa para calibrar y para medir el error. **GLO-30 no es un modelo de suelo desnudo: el suelo que se publica es una estimación.**

**Método.**
1. Fracción construida (huellas de Overture) y arbolada (WorldCover) por pixel de 1 segundo.
2. Sesgo del modelo contra el LiDAR alineado: 1.73 m por unidad de fracción construida y 0.32 m con arbolado. Se resta. En manglar el ajuste salió negativo y no se corrige.
3. Regresión local lineal con núcleo de 45 m que castiga los puntos altos (techos, copas) y sigue la pendiente, para no rebajar las lomas. Se aplica según lo construido alrededor.
4. Salida a unos 10 m. Es interpolación: el detalle real sigue siendo el de 30 m.
5. Agua de los polígonos a -2 m exactos (valor de dibujo, no batimetría). Tierra con piso de 0.4 m. Terreno bajo a menos de 80 m del agua con tope de 0.8 m + 6 cm por metro, para que la orilla no flote; lomas y cantiles se respetan.
6. 101 jagüeyes y presas chicas (124 ha) a más de 2.5 m de altura conservan su nivel real. Se listan en `agua.json`, `agua_elevada`.

**Error contra el LiDAR alineado** (mide forma, no altura absoluta):

| Zona | GLO-30 crudo: sesgo / RMSE | Acondicionado: sesgo / RMSE |
|---|---|---|
| Urbana (más de 15 % construido, n = 5 381) | +0.54 / 1.67 m | -0.11 / 1.10 m |
| Abierta | 0.00 / 1.09 m | 0.00 / 1.05 m |
| Arbolada | +0.26 / 2.76 m | -0.19 / 2.53 m |
| Manglar | -0.65 / 1.82 m | -0.66 / 1.70 m |

Es la misma muestra con que se eligieron los parámetros, no una prueba independiente. En el centro de Tampico y en Madero no hay LiDAR en estas fuentes, así que ahí el error no se midió; con edificios más altos puede quedar más residuo.

**Estadísticas** (parte de cada municipio dentro del recuadro; "urbano" = clase construido de WorldCover 2021; entre paréntesis, el rango si el modelo estuviera corrido 1.1 m):

| Municipio | % dentro | Tierra: máx / media | Urbano (ha) | Urbano: media | Urbano < 5 m | Urbano < 10 m |
|---|---|---|---|---|---|---|
| Tampico | 100 | 36.5 / 9.5 m | 3 708 | 15.6 m | 19.8 % (14.5 a 23.1) | 34.6 % |
| Ciudad Madero | 100 | 33.3 / 7.7 m | 2 896 | 9.5 m | 40.1 % (16.8 a 52.3) | 66.4 % |
| Altamira | 32.7 | 52.6 / 15.1 m | 4 703 | 13.9 m | 10.5 % (4.7 a 15.9) | 37.6 % |
| Pueblo Viejo | 86.7 | 148.9 / 14.4 m | 886 | 8.9 m | 60.2 % (53.3 a 64.7) | 78.4 % |
| Pánuco | 7.2 | 86.7 / 7.7 m | 462 | 6.8 m | 63.1 % (55.3 a 66.6) | 80.3 % |
| Tampico Alto | 9.0 | 63.5 / 21.3 m | 92 | 23.4 m | 6.5 % (5.0 a 8.1) | 18.4 % |
| Recuadro completo | | 148.9 / 13.3 m | 12 746 | 12.9 m | 25.3 % (15.5 a 31.5) | 47.5 % |

El mínimo en tierra es 0.4 m en todos porque es el piso impuesto.

**Un modelo de 30 m no sirve para concluir inundación.** No ve bordos, drenaje, banquetas ni niveles de piso, y su error vertical es del tamaño de las diferencias que importan. El rango de Madero (17 a 52 %) lo muestra. Estas cifras describen el relieve, nada más.

## Campo del agua (`agua_campo.png`, 2048 x 3183, 16.1 m por pixel)

- **R, distancia a la orilla.** Dato derivado. Distancia exacta del centro del pixel al segmento más cercano del polígono, en metros reales. Los rompeolas cuentan como orilla.
- **G y B, alcance del viento.** Dato derivado. Para cada pixel se mide el agua libre contra el viento en 37 rumbos (abanico de 45 grados a cada lado, cada 2.5) y se promedia con peso coseno al cuadrado (alcance eficaz de Saville). Centro del abanico: 110 grados (brisa del ESE) y 5 grados (norte). Topan tierra, rompeolas y muelles.
- **Escala.** Se guarda `sqrt(F / 100 km)` porque la altura de ola limitada por alcance crece con la raíz de F. El tope de 100 km para mar abierto es decisión nuestra.
- **Valores típicos (brisa / norte, de 255):** Golfo 255 / 228; playa Miramar 226 / 213; laguna de Pueblo Viejo 53 / 64; Pánuco en el centro 20 / 11; Carpintero 12 / 16; entre escolleras 113 / 10.
- **Límites.** Sin refracción, rompiente ni batimetría. La sombra detrás de las escolleras es geométrica con un suavizado leve. Las pilas de los puentes no están: en la fuente sólo hay cinco apoyos, ninguno del Puente Tampico, y miden menos que un pixel. Los canales que el mapa trae sólo como línea no entran.

## Corriente (`agua_flujo.png`)

- **Dato:** la geometría del agua, del Pánuco, el Tamesí y sus lagunas hasta el Golfo.
- **Cálculo:** gasto q = K grad(eta) con div q = 0 y K = h^(5/3), sobre 1.03 millones de celdas, residuo relativo 4e-10. El gasto se conserva: 10.0 en el Pánuco en -98.00 y -97.91, 1.0 en el Tamesí y 11.0 frente al centro. Por eso acelera donde se angosta.
- **Supuesto:** profundidad por tipo (río hasta 9 m, laguna 1.5 m, canal 2.5 m, menos en la orilla) y gasto Pánuco a Tamesí de 10 a 1. No son aforos ni batimetría.
- **Tramo sin polígono:** el Tamesí se une al Chairel siguiendo la línea de río de OSM, con 32 m de ancho supuesto. Las lagunas sin salida quedan casi en cero.
- **Mar:** chorro plano turbulento desde la punta de las escolleras (346 m de separación medida en la máscara), con frenado por fondo de 5 km. Sin marea ni corriente litoral.
- **Escala:** B = 255 es el percentil 98 de la rapidez al centro del cauce. Los 0.6 m/s sugeridos en `agua.json` son un valor de escena.

## Color del agua (`agua_color.webp`, 1024 x 1592)

- **Fechas usadas:** 2025-10-17, 2025-11-16, 2025-12-26, 2026-01-05, 2026-01-15, 2026-03-13, 2026-12-01 y 2026-12-11. Se descartaron 2025-03-11 y 2025-04-05 por brillo solar y 2026-09-02 por nubes. Domina la temporada seca.
- **Dato:** mediana por pixel de B04, B03 y B02, sólo agua libre según SCL y con verde mayor que SWIR (fuera nubes, lirio y tule), sin objetos brillantes en B11 (barcos, espuma).
- **Corrección:** el brillo solar se resta con B11, medido a más de 60 m de la orilla.
- **Escala:** `sRGB(reflectancia x 4.5)`, la misma curva para las tres bandas. No hay ajuste por zona ni saturación. La fórmula inversa está en `agua.json`.
- **Relleno:** cerca de la orilla, en tierra y sobre vegetación acuática el color es prolongado, no medido.
- **Reflectancia mediana (rojo, verde, azul):** Golfo 0.011, 0.038, 0.047; Pánuco 0.054, 0.086, 0.053; Pueblo Viejo 0.053, 0.082, 0.056; Carpintero 0.006, 0.021, 0.007.

**Variante `agua_color_lluvias.webp`** (extra, opcional): mismo método con 2024-09-17, 2024-09-22, 2025-10-12, 2025-10-14, 2025-10-17, 2025-10-27, 2026-09-29 y 2026-10-12. El Pánuco pasa a café (0.123, 0.115, 0.081) y la pluma se abre en el Golfo con un frente marcado. Suavizada, con menos fechas útiles por pixel.

## Satélite, agua histórica y cobertura

- **`satelite.pmtiles`**, z8 a z14. Mediana de 2025-11-16, 2026-01-05, 2026-01-15, 2026-12-01 y 2026-12-11, sin nubes. Una sola curva para toda la imagen (ganancia 3, hombro en los blancos, nitidez leve y 12 % más de saturación): es para mirar, no para medir. La mediana suaviza los oleajes y borra barcos.
- **`agua_historica.pmtiles`**, z8 a z13. Porcentaje de observaciones con agua entre 1984 y 2021. Arena = rara vez, azul profundo = siempre, transparente = nunca. No distingue inundación, marea ni obra.
- **`cobertura.pmtiles`**, z8 a z13. Nueve clases de la ESA presentes aquí con colores propios; la leyenda va en los metadatos. "Construido" incluye pavimento.
