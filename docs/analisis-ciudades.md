# Qué hacen las ciudades de México 3D y qué tomamos

Revisión del 23 de diciembre de 2026 sobre las fichas y el código público de cada proyecto. Las cifras son las que cada autor declara en su ficha. Se tomaron ideas; no se copió código ni datos.

| Proyecto | Motor | Lo que hace bien | Lo que tomamos |
|---|---|---|---|
| Monterrey, Atlas Regio | MapLibre + Three.js | Es la referencia: zona metropolitana completa (1,169,045 edificios), 20 capas, 27 monumentos, sol por hora, buscador | Estructura del atlas: teselas propias, capas, monumentos con dos niveles de detalle, buscador, créditos por capa. Su código es GPL-3.0, así que solo se tomaron ideas |
| CDMX, atlas | MapLibre + Three.js | Predio y altura oficiales en 16 alcaldías (2,223,119 edificios) | Tocar un edificio y ver de dónde sale su dato |
| Querétaro en 3D | Three.js | Pocos edificios (6,712) y mucho carácter: se recorre a nivel de calle | Un inicio con personalidad y una hora del día favorecedora |
| Tren Maya 3D | MapLibre + Three.js | Cuenta el cambio en el tiempo y separa cifras oficiales de independientes | Capa de agua 1984 a 2021, año de los edificios y separación entre dato y dibujo |
| Bajo México, sismos | Three.js | Un tema físico explicado con capítulos | Recorrido guiado |
| CDMX, viaje en el tiempo | WebGPU | Impacto visual | Se evitó WebGPU para que abra en teléfonos |

## Lo que hace distinta a Tampico

Ninguno de los otros tiene el agua como protagonista. En el mapa de Tampico el agua ocupa 41.5 % del área: el Pánuco, las lagunas, los canales y el Golfo. Por eso el esfuerzo se puso ahí:

- Olas según el viento y el espacio libre que tiene para levantarlas: la laguna queda quieta y el mar no.
- Tres situaciones de viento: calma, brisa y norte.
- Color por zona tomado de Sentinel-2, corriente en el río y rompiente en Miramar.
- Reflejo de la ciudad, camino del sol y luces de noche, según hora y fecha.
- La cámara gira 360 grados alrededor del monumento elegido.

Detalle técnico en `agua.md`. Composición de la ciudad en `perfil-composicion.md` y `perfil-oficial.md`.
