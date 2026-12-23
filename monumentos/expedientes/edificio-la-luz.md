# Edificio de la Luz (id: edificio-la-luz)

## Ubicación
- Es el edificio correcto: el de la Compañía Eléctrica de Luz, Fuerza y Tracción, frente a la Plaza de la Libertad (hoy SAT). Aclaración: su rasgo es la FACHADA CURVA CON ARCOS, no los balcones de hierro; solo tiene un balcón corrido en el último piso y barandales en ventanas. Los edificios de portales y balcones de hierro son sus vecinos de 2 y 3 pisos.
- Centro de la base: lon -97.857020, lat 22.212721.
- Huella: `e007ef80-1a0a-4023-a4db-e92b1dd9b460` (OSM, 1,121 m2). Envolvente 40.2 m (azimut 114) x 32.0 m (azimut 24).
- Vértices locales [x este, z sur] desde el centro: (-20.0,-5.9) (-25.8,4.8) (9.7,20.6) (24.0,-8.1) (5.9,-16.0) (-1.4,-16.5) (-7.9,-15.3) (-14.9,-11.7).
- La curva va de (-25.8,4.8) a (24.0,-8.1) pasando por (-4,-16.5): arco de radio 29.5 m, cuerda 51 m, desarrollo unos 62 m. Conviene suavizarla, OSM la trae en 6 segmentos. Los otros dos lados son rectos: calle Héroe de Nacozari (sur) y calle Aduana (oriente).
- Fachada principal: eje de la curva a azimut 346 (mira al NNO, a la Plaza de la Libertad y a la glorieta de la columna con águila).

## Altura
- NO hay altura publicada.
- **25 m, estimación propia** (margen +-2 m), de banqueta a pretil. Método: foto 01, arco central de 4.4 m (62 m de curva entre 14 ejes) = 88 px; el edificio mide 518 px.
- Desglose: planta baja con arcos 7.3 m; tres pisos de 4.2 m hasta 20 m; piso alto hasta 23 m; cornisa y pretil liso hasta 25 m. En la azotea hay antena delgada de unos 8 m (omitir).
- Página que lo documenta: https://www.milenio.com/politica/comunidad/edificio-luz-tampico-103-anos-historia

## Datos
- 1918; primer edificio con armazón de hierro en el puerto; piedra traída de la India y estructura de Inglaterra; cinco niveles al inicio y uno más agregado en los noventa: https://www.milenio.com/politica/comunidad/edificio-luz-tampico-103-anos-historia
- El municipio lo fecha "al principiar los años 1920" y lo compara con el Coliseo; se levantó en terreno ganado al río Tamesí; "piedras de hormigón de la India": https://tampico.gob.mx/edificio-de-la-luz
- Fechas en conflicto: 1918 (Milenio 2021), 1918-1922 (ensayo), 1921 (https://www.milenio.com/cultura/centro-historico-de-tampico-el-nuevo-orleans-mexicano). Usar 1918.
- Armazón comprado en Inglaterra a "London Wolver Hampton Company": https://zaloamati.azc.uam.mx/server/api/core/bitstreams/aefa803d-80c1-4511-abed-7f5409a81687/content
- Arquitecto: no lo hallé.

## Arquitectura (para el modelador)
- Prisma de planta casi en D, 5 niveles visibles desde la calle, azotea plana. Simétrico respecto al eje de la curva.
- 14 ejes en la curva: 12 centrales iguales y uno en cada extremo, dentro de un cuerpo de esquina apenas marcado con cadenas de sillares almohadillados.
- Planta baja: arcada de 14 arcos de medio punto, 3 m de claro y 5.8 m de alto, sillares en franjas, clave tallada; el muro con puertas y rejas verdes queda remetido unos 3 m (pórtico). Línea de imposta arriba.
- Pisos 2, 3 y 4: una ventana vertical por eje, 1.6 x 3 m, herrería verde oscura con barandal bajo, repisa de piedra. En los cuerpos de esquina la ventana del 3er piso tiene balconcito de piedra con ménsulas.
- Piso 5: grupos de 3 ventanas angostas por eje; balcón corrido de hierro negro a todo lo largo, 1 m de vuelo.
- Cornisa grande con canecillos, 1.3 m de vuelo; encima pretil liso de 2 m.
- Lados rectos: mismo orden de ventanas, sin arcada tan marcada (no los vi bien en fotos; dato inferido).
- Colores: piedra ocre dorada #D0A66A (sombra #A67F4C, sol #E3BB80); herrería y vidrio #2F4A44; hierro #26292A.

## Fotos (referencia, no publicar)
- foto 01.jpg: frente completo desde la plaza, 2024, LA MEJOR. https://community.oppo.com/thread/1720456041839198211
- 02.jpg: desde el noroeste, con la columna del águila. https://www.mexicoenfotos.com/estados/tamaulipas/tampico/edificio-la-luz-MX12182403355784
- 03.jpg: desde el noreste, esquina con calle Aduana. https://www.mexicoenfotos.com/estados/tamaulipas/tampico/edificio-la-luz-MX12182403368955
- 90-satelital.jpg: planta de la plaza (Google Maps, solo para verificar).

## Detalle de diciembre
Solo en lod1. lod0 no cambió.
- Claves de los arcos: ménsula en cuña con roleo, rosetón y hoja (foto 02).
- Portones verdes con tableros, clavos y puntas claras; escudo gris con volutas y cinta en cola de pez sobre cada uno; placas blancas sin texto a los lados (foto 01).
- Pórtico: trabe intermedia, vidriera alta y puntas en las rejas (fotos 01 y 02).
- Sillares de otro tono en los pisos altos (fotos 01 y 02).
- Banqueta de 2.6 m en la curva y en la calle Aduana, con guarnición y postes bajos de concreto (foto 01), y cuatro faroles verdes de tres globos (fotos 01 y 03).
- Inferido: dibujo fino de escudos y claves; separación de los postes y lugar de los faroles; ancho de la banqueta (se dejó corta para no tapar la calle Aduana, cuyo eje pasa a unos 6.5 m según OSM); la banqueta de la calle Aduana, que no se ve en las fotos. La fachada de esa calle sigue inferida, como ya decía este expediente.
- No se modelaron las palmas de la banqueta, la columna del águila ni la antena de la azotea.
- Arquitecto: el libro de Edward R. Burian, The Architecture and Cities of Northern Mexico (University of Texas Press, 2015, p. 47), lo atribuye a Abel Navarro, 1923-1924. Solo pude leerlo en una copia no oficial, así que no va en los datos públicos. El inventario de la UANL (http://eprints.uanl.mx/13554/1/libro_La_arquitectura_posrevolucionaria.pdf, p. 191) lo fecha 1918-1924 y no nombra autor.
- Piso y pendiente: el relieve del atlas sube y baja hasta unos 0.6 m alrededor. El modelo trae faldones de 0.6 m bajo y=0, apagados, porque construir.mjs exige la base en y=0. Se prenden con la variable de entorno FALDON=0.6 cuando ese límite se afloje.
