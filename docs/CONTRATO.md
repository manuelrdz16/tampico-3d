# Contrato interno entre datos y visor (Tampico 3D)

Área: W,S,E,N = -98.06, 22.10, -97.74, 22.56 (Tampico, Ciudad Madero, Altamira y la orilla norte de Veracruz). Centro -97.8574, 22.2159. Todo dato con fuente abierta. El sitio no carga nada de otros servidores. Todo en web/public/datos/. Peso total deseado < 60 MB, ningún archivo > 25 MB.

## P1 ráster y agua (pipeline/p1_*.py)
- trabajo: ~/work/dem_tampico.tif  relieve acondicionado (EPSG:4326, ~30 m o mejor; agua = -2 m; zona urbana suavizada para quitar montículos de edificios). SE HACE PRIMERO.
- relieve.pmtiles  raster-dem terrarium PNG/WebP sin pérdida, 256 px, z8-12, agua -2 m.
- satelite.pmtiles  Sentinel-2 L2A color natural, mosaico sin nubes, WebP/JPG, z8-14.
- agua_campo.png  RGBA 8 bits, proyección Mercator (igual que el mapa) sobre el bbox, ~2048 px de ancho: R = distancia a la orilla dentro del agua (0..255 = 0..255 m, luego satura; 0 en tierra), G = alcance del viento del este-sureste (raíz de fetch normalizada, 0..255), B = alcance del viento del norte, A = 255 agua / 0 tierra (antialias).
- agua_flujo.png  RG = dirección de la corriente (0..1 -> -1..1, x este, y norte), B = rapidez relativa 0..255 (flujo potencial del Pánuco hacia el Golfo; lagunas ~0).
- agua_color.webp  color real del agua en Sentinel-2 (mediana de varias fechas, extendido tierra adentro sin bordes), mismo encuadre, ~1024 px.
- agua_historica.pmtiles  ocurrencia de agua 1984-2021 (JRC GSW) en RGBA con paleta, z8-13. cobertura.pmtiles  ESA WorldCover 2021 con paleta, z8-13.
- agua.json  { bbox mercator [x0,y0,x1,y1] 0..1, metros por pixel, viento, notas y fechas usadas }.

## P2 vectores y edificios (pipeline/p2_*.py)
- edificios.pmtiles  capa `edificios`; z14 completo con detalle -D 13 (extent 8192), sin tirar ni juntar edificios; z12-13 sólo grandes o altos (LOD lejano). Propiedades: h altura m (1 decimal), f 1=OSM 2=satélite Google 2.5D 3=supuesta, u uso (0 sin dato,1 vivienda,2 comercio,3 industria,4 educación,5 salud,6 culto,7 gobierno/cultura,8 hotel,9 tanque,10 oficina), a año en que aparece (2016 = 2016 o antes ... 2023), b elevación de la base m, c color del techo como entero 0xRRGGBB, i id entero. Se quitan las huellas que reemplaza un monumento (monumentos/expedientes/indice.json, campo huellas).
- base.pmtiles  z8-14, capas: agua(tipo mar|rio|laguna|canal|estanque, nombre), suelo(tipo parque|industria|escuela|hospital|comercio|panteon|playa|humedal|manglar|bosque|pasto|cancha|puerto|aeropuerto|plaza), calles(clase, nombre, puente 0/1), vias(nombre), obras(tipo muelle|rompeolas|linea_electrica|torre|ducto), limites(nombre), etiquetas(puntos: nombre, tipo municipio|colonia|localidad|agua|parque|lugar, rango).
- agua3d.pmtiles NO: la malla de agua 3D sale de la capa agua de base.pmtiles z14 más agua_campo.
- celdas.pmtiles  capa `celdas`, malla ~150 m: p población por hectárea (Meta HRSL), e elevación media m, d densidad construida %, n edificios nuevos desde 2016 %, v verde %.
- arboles.bin + arboles.json  árboles de Meta/WRI canopy height en zona urbana, por tesela z14: {"z/x/y":[offset,n]}, registros Uint16 x, Uint16 y (0..65535 dentro de la tesela), Uint8 altura en decímetros/2, Uint8 variante.
- lugares.json  buscador: lista de [nombre, tipo, lon, lat, zoom] (colonias, calles principales, escuelas, hospitales, parques, plazas, playas, lagunas, monumentos).
- servicios.json  puntos por tema (salud, educación, cultura, transporte): [tema, nombre, lon, lat].
- resumen.json  composición: cuentas por municipio, alturas por origen, usos, km de calles, agua, relieve, crecimiento; cada cifra con fuente y fecha.

## Visor (web/, Vite, JS ES modules, MapLibre 6.23.1 + Three 0.188 + pmtiles)
- index.html, src/main.js (arranque, window.mapa, window.listo), src/estilo.js (estilo MapLibre), src/escena.js (capa personalizada Three compartida: cámara correcta, sol, sombras, niebla), src/edificios.js + src/obrero.js (teselas -> mallas), src/monumentos.js, src/arboles.js, src/agua.js (clase Agua), src/capas.js, src/buscar.js, src/ficha.js, src/sol.js, src/calidad.js, src/interfaz.css.
- Marco local de la escena Three: origen en el centro del atlas (ORIGEN = [-97.8574,22.2159]), metros reales a esa latitud, x este, y arriba, z sur. mercator->local: x=(mx-ox)/e, z=(my-oy)/e, y=altitud, con e = meterInMercatorCoordinateUnits() en ORIGEN. Las teselas usan una posición relativa a su esquina para no perder precisión.
- src/agua.js exporta `class Agua { constructor({renderer, calidad, urlBase, texturas?}); static async cargar(...); agregarTesela(clave, geometria {position Float32 xz relativo, index}, origen{x,z}); quitarTesela(clave); fijar({solDir:Vector3 (hacia el sol), solColor, cieloAlto, cieloHorizonte, niebla:{color,densidad}, viento:'brisa'|'norte'|'calma', hora}); prepararReflejo(renderer, escena, camara, objetosReflejables); actualizar(t, camara); grupo:THREE.Group; dispose() }`. Nivel del agua y = 0.
- La cámara Three lleva matrices reales: P = options.projectionMatrix, V = inv(P)*mainMatrix*modelo; matrixAutoUpdate=false.
- Calidad: 'alta' (computadora), 'media' (iPhone), 'ligera'. Selector visible.
- Colores de marca: agua profunda #0b4a5e, espuma #e8f4f1, jaiba #e4572e (acento), arena #f1e3c6, tinta #0e2a33. Tipografía autoalojada.
