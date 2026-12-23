# Palacio Municipal de Tampico (id: palacio-municipal)

## Ubicación
- Centro de la base: lon -97.858328, lat 22.216012.
- Huella: `6457fe29-c3dc-4644-a9e7-e0daa4d2e4d8` (OSM, la nombra "Palacio de Gobierno", 1,218 m2). Envolvente 80.9 m (azimut 25) x 20.2 m.
- Vértices locales [x este, z sur]: (25.2,-33.0) (7.2,-41.3) (2.0,-30.3) (9.7,-26.8) (1.4,-9.3) (-6.2,-12.8) (-13.6,2.9) (-5.8,6.5) (-14.0,23.9) (-21.5,20.4) (-26.9,31.9) (-8.8,40.3) (-4.8,31.9) (-6.1,31.3) (3.3,11.2) (4.5,11.7) (5.9,8.7) (4.9,8.2) (9.6,-1.8) (10.3,-1.5) (11.9,-4.9) (10.8,-5.4) (19.8,-24.6) (21.0,-24.0).
- Planta en E: frente de 81 m y tres alas cortas hacia atrás (extremos y centro).
- Fachada principal: azimut 115 (mira al ESE, a la calle Cristóbal Colón y a la Plaza de Armas). Ocupa toda la cuadra entre Carranza y Díaz Mirón.
- El anexo de Google Open Buildings `16583a88` (120 m2) queda en el patio trasero norte; no es parte.

## Altura
- NO hay altura publicada.
- **16.5 m, estimación propia** (margen +-1 m), de banqueta a la balaustrada del cuerpo central. Con escudo 17.3 m; el asta suma unos 4 m. Método: foto 01, casi ortogonal; el cuerpo central de 18.3 m (huella) = 580 px y la altura = 518 px; cuadra con personas de 1.7 m.
- Desglose: semisótano 1.9 m; planta baja hasta 6.9 m; 2o nivel hasta 10.8 m; 3er nivel hasta 14.5 m; cornisa y balaustrada hasta 15.4 m en alas y 16.5 m al centro.
- Página que lo documenta (tres niveles, cantera gris): https://libros.uat.edu.mx/index.php/librosuat/catalog/download/23/13/49?inline=1

## Datos
- Arq. Enrique Canseco. Su inauguración de septiembre de 1933 se suspendió por dos ciclones, el 15 y el 24: https://tampico.gob.mx/palacio-municipal
- "Nunca fue inaugurado oficialmente" (UAT, liga de arriba). Una réplica de la campana de Dolores cuelga en el balcón central desde 1965 (misma fuente).
- Concreto armado; un libro de la UANL lo fecha en 1928-1929 y duda entre E. Colmenares y Canseco: http://eprints.uanl.mx/13554/1/libro_La_arquitectura_posrevolucionaria.pdf
- Fechas en conflicto: terminado en 1932 (municipio) o 1933 (UAT, UAM). Usar 1933. Una nota dice 1912-1930 y "torre con reloj": falso, las fotos no muestran torre: https://laregiontam.com.mx/2025/05/30/rescatan-el-palacio-municipal-de-tampico

## Arquitectura (para el modelador)
- Neoclásico sobrio, 3 niveles más semisótano, azotea plana con balaustrada. Simétrico.
- Cuerpo central (18.3 m, sale 1 m): dos pabellones macizos de unos 5 m a los lados y al centro un PÓRTICO remetido de 8.3 m.
  - Planta baja del pórtico: 3 puertas de arco (1.8 x 4.5 m) con reja de hierro negra, sobre escalinata ROJA de 7 peldaños.
  - Pisos 2 y 3: loggia de doble altura, 3 m de fondo, con 2 columnas jónicas lisas de 0.9 m de diámetro y 6.3 m de alto, y media pilastra en cada orilla. Al centro del fondo, panel ocre con águila y campana de bronce. Ventanas oscuras atrás.
  - Pabellones: ventana de arco abajo, ventana con balcón de balaustres en el 2o nivel, ventana sencilla en el 3o.
  - Remate: escudo de piedra con roleos y asta.
- Alas intermedias (unos 21 m cada una): 7 ejes de ventanas, a 2.9 m (estimado por separación en la foto). Planta baja almohadillada en franjas con ventanas de arco; pisos 2 y 3 lisos con ventanas rectangulares de marco saliente y repisa. Ventanitas horizontales en el semisótano.
- Pabellones extremos (unos 9.5 m, salen 1 m): repiten el pabellón central, con balcón de balaustres en el 2o nivel.
- Cornisa moldurada con dentículos; balaustrada por tramos entre dados ciegos.
- Colores: piedra gris #B9B5AC (sombra #8F8C86); carpintería vino #5B2F2C; escalinata #A8464A; rejas #1F2022; bronce #7A6238.

## Fotos (referencia, no publicar)
- foto 01.jpg: frontal casi ortogonal, LA MEJOR. https://escapadas.mexicodesconocido.com.mx/actividades/recorre-el-centro-historico/
- 02.jpg: cuerpo central de cerca, pórtico y campana. https://es.wikipedia.org/wiki/Archivo:Palacio_municipal_de_Tampico..jpg
- 03.jpg: dron rasante, ala y pabellón extremo. https://www.youtube.com/watch?v=n8hEio7A6z4
- 90-satelital.jpg: planta (Google Maps, solo para verificar).

## Detalle de diciembre
Solo en lod1, salvo el asta, que también va en lod0. Ayudas de entorno en `palacio-municipal/entorno.mjs` (las usan también estación, METRO y rueda).
- Rejas del pórtico con montante de rombos, abanico y tablero de rectángulos; escudo sobre la puerta central; pasamanos; dos placas en el pabellón norte: fotos 01 y 02. El escudo sobre la puerta también lo menciona el libro de la UAT.
- Ventanas del semisótano con carpintería vino, sillares de tono distinto en los pisos altos y silueta del águila con la campana: foto 01. Ola labrada bajo la loggia, reducida a discos: foto 03.
- Asta con bandera sobre el escudo: foto 02. La altura del modelo pasa de 17.3 a 21.2 m porque ahora incluye el asta (unos 4 m, estimada sobre foto 01). El edificio no cambió.
- Banqueta, guarnición amarilla desde los extremos y ocho faroles de tres globos de 2.85 m: fotos 01 y 03. Catorce bolardos frente a la escalinata: foto 01. En la foto 02 no hay bolardos y el amarillo es corrido; se siguió la 01.
- Accesos al sótano por Carranza: los describe el libro de la UAT.
- Inferido: ancho de las banquetas de Carranza y Díaz Mirón, posición y forma de los accesos por Carranza, separación de los faroles del lado norte, placas sin texto, dibujo del escudo.
- El suelo real baja unos 2 m de Díaz Mirón a Carranza (Copernicus GLO-30). La banqueta puede seguir esa pendiente: ver `FONDO` en `entorno.mjs`.
