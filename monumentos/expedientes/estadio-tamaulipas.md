# Estadio Tamaulipas (id: estadio-tamaulipas)

## Ubicación
- OJO: no está en -97.8648, 22.24838 (punto falso de Overture places). El real está 3.8 km al noreste.
- Centro: lon -97.850788, lat 22.279992. Centro de la cancha: -97.850734, 22.279975.
- Huella: `d67cb0fb-7225-4a76-a05e-6e88ab1995ae` (OSM, grandstand, anillo con hueco, 10,069 m2). Envolvente 172 m (azimut 19) x 132 m (azimut 109).
- Contorno exterior, metros locales [x este, z sur] desde -97.850854, 22.279994: (48.9,-76.2) (21.9,-85.4) (20.3,-80.6) (-1.4,-82.9) (-4.1,-87.3) (-11.5,-86.5) (-19.6,-83.4) (-26.4,-77.8) (-35.8,-64.5) (-42.0,-53.7) (-55.1,-23.6) (-66.4,18.5) (-68.1,35.3) (-68.7,42.9) (-63.7,55.0) (-51.2,66.0) (-29.3,78.6) (-16.3,82.7) (5.9,86.6) (28.1,84.1) (37.5,78.1) (46.7,66.8) (58.9,46.2) (71.9,14.1) (80.5,-26.5) (80.2,-45.2) (71.1,-58.3) (46.7,-70.9).
- Cancha: eje largo a azimut 19/199. Polígono OSM (césped completo) de 106.3 x 66.5 m.
- Tribuna principal (palcos): lado PONIENTE, calle Alberto Flores. Fachada de acceso: lado oriente, Av. Jalisco, azimut 109.

## Altura
- NO hay altura publicada.
- **17 m, estimación propia** (margen +-2 m), de la cancha al remate de la tribuna poniente. Método: foto 02, perspectiva resuelta con el ancho de cancha de 68 m; cámara a unos 8 a 10 m.
- Tribuna oriente y cabeceras: borde a unos 8 a 9 m. Torres de luz: unos 34 m (estimación propia). Si el atlas mide el objeto más alto, son 34 m.
- Página que lo documenta: https://es.wikipedia.org/wiki/Estadio_Tamaulipas

## Datos
- Inaugurado el 30 de abril de 1966; obra de 15 meses; 19,668 lugares (30,000 al inicio); cancha 105 x 68 m: https://es.wikipedia.org/wiki/Estadio_Tamaulipas
- La línea divisoria entre Tampico y Ciudad Madero pasa por media cancha: https://elpais.com/mexico/2026-05-15/el-estadio-tamaulipas-una-cancha-de-futbol-partida-entre-dos-ciudades.html
- En conflicto qué mitad es de quién: norte de Tampico y sur de Madero según https://www.record.com.mx/historia/estadio-tamaulipas-el-inmueble-entre-municipios-en-tampico-2025101619470837119 ; al revés según https://amp.milenio.com/deportes/futbol/estadio-tamaulipas-y-la-disputa-legal-que-llego-a-amlo . No decirlo en la ficha.
- Diseño: Felipe Arregui (Constructora ARVA; también Jalisco y León) con Paulino Lomas Delgado (Milenio, liga anterior).

## Arquitectura (para el modelador)
- Óvalo de concreto SIN TECHO general. Un solo anillo de gradas, unas 22 a 25 filas, 20 a 24 m de fondo, más angosto al oriente; empieza a 1.5 m sobre la cancha.
- Lado poniente: detrás de la grada sube un cuerpo CURVO de palcos de 4 niveles, largo de unos 145 m, 9 m de alto, franjas horizontales: parapetos celestes y huecos oscuros; corona con un muro liso BLANCO inclinado de 2.5 m. Extremos cortados a plomo, pintados de celeste. Al centro, cabina de prensa.
- Lado oriente y cabeceras: muro perimetral exterior de paneles celestes entre columnas o contrafuertes de concreto cada 5 a 6 m; en la cabecera sur paneles gris oscuro. Arriba, hilera de anuncios.
- Gradas divididas por escaleras radiales cada 10 a 12 m; vomitorios.
- 8 torres de luz de celosía gris, 4 por lado, fuera del óvalo: detrás de la tribuna poniente y en el estacionamiento oriente; sección cuadrada de 2.5 m y parrilla de lámparas arriba.
- Pantalla o tablero junto a la cabecera norte.
- Colores: celeste #8DB6DC; celeste fuerte #5F97CF; blanco #EDEFF0; butacas negras en zonas #23262B; concreto #A9A8A3; césped #3F7A35; torres #C2C6C8.

## Fotos (referencia, no publicar)
- foto 01.jpg: dron de noche desde el sureste, LA MEJOR para el conjunto. https://www.youtube.com/watch?v=A1AGh-zscHY
- 02.jpg: tribuna poniente desde la grada oriente, de día. https://www.milenio.com/temas/segunda-division-de-mexico
- 90-satelital.jpg: planta (Google Maps, solo para verificar).

## Detalle de diciembre
- Todo el modelo (lod0 y lod1) sube 1.7 m con un desplante de concreto hasta y=0. Motivo: el relieve del atlas es más bajo en el centro de la cancha que en sus orillas (hasta 1.7 m) y tapaba el césped. height_m pasa de 34 a 35.7 por eso; la altura del estadio no cambió.
- Lo de afuera se apoya en el relieve leído cada 10 grados alrededor del muro.
- Foto 01: anexos azules de techo blanco pegados al muro, bloque y paños del muro, reflectores, pantalla sobre la cabecera norte, cerca del estacionamiento, barda blanca con vanos al noreste, portones, andador.
- Satelital (solo para ubicar): largo y lugar de los cinco anexos, pasillo claro a media grada, trazo de cerca y barda (+-3 m).
- El anexo suroriente envuelve la huella Overture que el atlas ya dibuja ahí (5.5 m de alto).
- Inferido: puertas y ventanas de los anexos, alto de cada uno, tablero eléctrico de las torres, color de los asientos por bloque.
- Contradicción: Wikipedia pone la pantalla de 2019 en la cabecera sur; en la foto 01 la que está encendida es la norte. Se dejó la de la foto.
- Los anuncios siguen lisos, sin marcas.
