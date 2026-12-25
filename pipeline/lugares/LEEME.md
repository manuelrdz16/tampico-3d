# Nombres para ubicarse

`python3 pipeline/lugares/comercios.py` escribe `web/public/datos/comercios.json`. Con `--ver` imprime todos los nombres por tipo.

## De dónde sale

| Fuente | Fecha | Uso |
|---|---|---|
| Overture Maps, places 2026-12-16.0 (Meta, Foursquare, Microsoft, AllThePlaces; CDLA Permissive 2.0, Apache 2.0 y CC0) | cada fila trae su mes | cadenas, farmacias, bancos, gasolineras, escuelas, templos, hoteles, comida |
| OpenStreetMap, por medio de Overture (ODbL) | dic. 2026 | parques, escuelas, puertos, edificios con nombre, calles para revisar direcciones |
| `curados.py` | dic. 2026 | 178 lugares elegidos a mano: el punto es de Overture, de la huella de OSM o de un cruce de calles. 127 llevan clave y se cotejaron con las fuentes de abajo; 51 no tienen segunda fuente y así lo dice su ficha |

No se usaron fichas de Google.

## Cómo se elige

Overture trae 32,250 filas y casi todas vienen de páginas de Meta. Queda cerca del 3 %. Se tira:

- confianza baja, según el tipo de lugar (de 0.57 en gasolineras a 0.96 en restaurantes);
- lo que está a más de 260 m de la calle que dice su propia dirección, si su confianza es menor a 0.9 (con confianza mayor se queda); 160 m, siempre, si lo ubicó Microsoft o Foursquare;
- cadenas ubicadas por Foursquare: en la revisión, sus puntos fallaron seguido;
- puntos de relleno: seis o más direcciones distintas en la misma coordenada;
- repetidos: mismo nombre a menos de 80 a 900 m según el tipo, o misma cadena con el mismo número de calle;
- páginas de personas, consultorios, empleos, política, bromas, negocios sin local y departamentos;
- restaurantes sin página propia, sin número de calle o fuera de un edificio.

Rango: 0 se ve desde el zoom 12, 1 desde 13, y así hasta 5, que solo se ve de muy cerca.

## Revisión contra una segunda fuente (24 y 25 de diciembre de 2026)

La segunda fuente confirma nombre y dirección. El punto exacto se revisó contra la calle o la huella, no en campo.

| Clave | Lugares | Fuente | Resultado |
|---|---|---|---|
| P1 | Galerías Altama, Liverpool Altama y Hidalgo | Milenio 2020 y 2024, guía turística de Tampico 2026 | bien |
| P2 | Plaza Crystal | página de la plaza en Facebook | bien |
| P3 | 3 Arcos, Covadonga, Herradura | guía turística de Tampico 2026 | bien |
| P4 | Multiplaza Real | multiplaza.com.mx | corregida: Overture la ponía 600 m al sur |
| P5 | Palmas, Dorada, Arenas, Pirámide, Altavista | Cobertura 360, ene. 2025 | solo el nombre |
| P6 | Centro Esmeralda, Plaza Campestre | cylex.mx | bien |
| P7 | Cinépolis Altama e Hidalgo, Cinemex | Sistema de Información Cultural | bien |
| P8 | Cinépolis Multiplaza Real | Milenio, sep. 2024 | corregido igual que la plaza |
| W, S, B, 3B | Walmart (5), Soriana (5), Bodega Aurrera (3), Tiendas 3B (3) | páginas de cada tienda, directorio de Soriana, prensa | bien; las dos 3B de Tampico están en el cruce de calles, aproximadas |
| M, H, D, HD | Sam's, H-E-B (3), Chedraui (5), Home Depot | revistasociosams.com, heb.com.mx, mexitiendas.com, carreras.homedepot.com.mx | bien; se quitó un Home Depot repetido |
| ME1, ME2 | Mercado Municipal, Ávila Camacho | tampico.gob.mx | bien |
| ME3, ME4, ME5 | 18 de Marzo, del Norte, Nuevo Santander | Milenio, Periódico Oficial 2019 y 2025 | bien |
| H1, H9 | Carlos Canseco, General de Altamira | tamaulipas.gob.mx/salud | corregido: un punto de Altamira estaba 3 km fuera |
| H2 | IMSS HGR 6, UMF 77, 38 y 10 | directorio de imss.gob.mx | bien |
| H3, H4, H6 | Ángeles, Beneficencia Española, Pemex | página de cada hospital | bien |
| H5 | Cemain | CLUES, sep. 2026 | corregido: hoy es Hospital MAC, Hidalgo 1900 |
| H7 | Tampico, Médica Universidad, Salvé, San Juan Pablo II, Santa María, Torre Médica, Naval | CLUES y directoriomaestro.mx | bien |
| H8 | Militar Regional | DMS Noticias, ago. 2026 | bien |
| H10 | General de Ciudad Madero | convenio IMSS-Bienestar | corregido: el nuevo está en Miramápolis; se quitó el anterior |
| H11 | ISSSTE Ejército Mexicano | La Razón, ago. 2026 | se está mudando a Colinas de San Gerardo; la ficha lo dice |
| U1 a U9 | UAT, Tec Madero, Tec de Monterrey, IEST, UNE, UVM, UNID, UNIDEP, Náutica, ICEST (5), U. del Atlántico | Sistema de Información Cultural, une.edu.mx, tec.mx, fidena.gob.mx, icest.edu.mx, uda.edu.mx | bien |
| T1 a T4 | Aeropuerto, Central, ETN, Senda Norte | oma.aero, tcat.mx, etn.com.mx, senda.com.mx | bien |
| G1 a G4 | Pasaportes, IMSS, Infonavit, INE | sre.gob.mx, imss.gob.mx, directorio de CESI en portal.infonavit.org.mx, HOY Tamaulipas | bien |
| O1 a O4 | 18 hoteles | guía turística de Tampico 2026, ciet.tamaulipas.gob.mx, fiestainn.com, gammahoteles.com | bien |
| C1 a C6 | Museo de la Ciudad, casas de cultura, Expo Tampico, centro de convenciones, clubes, parque Olmos | tampico.gob.mx, Sistema de Información Cultural, ciudadmadero.gob.mx, programa metropolitano | bien |
| B1 | BBVA | bancos.live | 7 puntos mal puestos o que no están en la lista: fuera; Altamira se movió al edificio de OSM; falta López de Lara 211 |
| B2 | Scotiabank | scotiabank.com.mx | un punto mal puesto: fuera |
| B3 | Coppel | coppel.com | dos puntos de Coppel y uno de BanCoppel: fuera |
| B4 | HSBC, Banorte, Santander, Banamex | listas de sucursales en la web | cotejo parcial, no todas; se agregó HSBC Altamira; faltan al menos Santander Hidalgo 4503 y HSBC Ejército |
| A1 | Arteli | sucursales.net | 4 puntos de Foursquare estaban mal: fuera |

Las claves B y A cubren cadenas enteras, no renglones de `curados.py` (salvo BBVA y HSBC Altamira).

Muestra al azar de 34 renglones automáticos, antes de corregir. No se guardó la cuenta exacta de aciertos, así que aquí va solo lo que sí consta. Se confirmaron, entre otros: Arteli, Little Caesars, Farmacia Guadalajara (Loma Real, Ayuntamiento, Calle 10), Colegio Rousseau, CETis 109, CBTis 103, CECATI 24 y las parroquias del Refugio, María Reina, Lourdes, San José y Sagrado Corazón. Salieron mal puntos de Arteli, BBVA, Coppel, Scotiabank y Home Depot, casi todos ubicados por Foursquare, y de ahí vienen las reglas de Foursquare, del número de calle y la lista `MALOS`. Buena parte de la comida, las escuelas chicas y las gasolineras no se cotejó con nada: puede haber errores.

## Lo que falta

- OXXO: hay 144. La prensa habla de unas 330 entre los tres municipios, así que falta más de la mitad después de limpiar.
- El hospital nuevo del ISSSTE (Colinas de San Gerardo, ago. 2026): no hay punto ni huella en los datos abiertos.
- Nueve Tiendas 3B anunciadas para Ciudad Madero, sin dirección publicada.
- La marca de 35 gasolineras: salen solo como "Gasolinera".
- La dirección de unos 200 lugares: no venía o era ilegible, y se dejó en blanco.
- Las colonias son puntos, no límites. Varias de Tampico y Madero se ubicaron por las direcciones de los comercios (ver `p2_07_base.py`).
