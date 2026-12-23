# El agua del atlas

Código: `web/src/agua.js` y `web/src/agua/`. Escrito desde cero para este proyecto, licencia MIT. Nivel del agua: y = 0.

## Qué es dato y qué es elección artística

| Cosa | Origen |
|---|---|
| Orilla (malla de agua) | Dato: capa `agua` de base.pmtiles (OpenStreetMap vía Overture) |
| Distancia a la orilla, exposición al viento | Calculado a partir de esa orilla: `agua_campo.png` |
| Color del agua, secas y lluvias | Dato: medianas de Sentinel-2, `agua_color.webp` y `agua_color_lluvias.webp`. El visor lo multiplica por 2.7, le quita 12 % de saturación y le pone un mínimo oscuro |
| Dirección y rapidez relativa de la corriente | Modelo: `agua_flujo.png` (flujo que conserva el gasto, con profundidades supuestas). No es una medición |
| Pilas del Puente Tampico y escolleras | Coordenadas en `web/src/agua/obras.js`, con su fuente. El radio de 11 m de las pilas es supuesto |
| Profundidad | **Supuesto artístico**. Se infiere de la distancia a la orilla. No es batimetría y no sirve para navegar |
| Alturas de ola por viento, fondo de la playa con barra, espuma, rachas, arena en suspensión, remolinos | Elección artística guiada por física |
| Resplandor nocturno, luna y luces | Elección artística |

El color de lluvias muestra un Pánuco café; el de secas, verde grisáceo. Por omisión se mezclan 65 % secas y 35 % lluvias.

## Modelo

**Olas.** Tres celdas periódicas de 409, 71.3 y 11.7 m, giradas para que sus retículas no coincidan. Cada una suma de 24 a 64 trenes elegidos de un espectro JONSWAP con corrección TMA de fondo, más mar de fondo en la celda grande:

- S(w) = a g² w^-5 exp(-1.25 (wp/w)^4) 3.3^r, con a y wp según viento U y alcance F
- dispersión: w² = g k tanh(k d)
- reparto angular cos^2s(θ/2), más cerrado en el pico

Se dibujan en texturas de 256 px con la forma de Gerstner (crestas agudas). El tiempo sale de la dispersión, no de deslizar una imagen.

| Viento | U | viene de |
|---|---|---|
| calma | 1.2 m/s | 110° |
| brisa | 5 m/s | 110° |
| norte | 14 m/s | 5° |

La amplitud de cada celda depende del alcance local: con brisa el Golfo tiene oleaje, el río rizo y las lagunas casi nada. El abrigo de las escolleras sale de ahí mismo.

**Detalle a distancia.** Cada texel guarda pendiente s, |s|² y altura. Al alejarse, el mipmap da el promedio, y E(|s|²) menos |E(s)|² es la varianza perdida. Esa varianza pasa a rugosidad, así que el agua lejana brilla ancha en vez de parpadear.

**Corriente.** El rizo viaja sobre el mapa de flujo en dos fases de 7 s cruzadas, normalizadas para que no pulse. Las vetas del río son una convolución de ruido a lo largo de la corriente. Detrás de cada pila hay remolinos alternos. La rapidez absoluta es inventada: 1 en el mapa equivale a 0.9 m/s.

**Luz.**

- Fresnel de Schlick con F0 = 0.02, corregido por rugosidad
- Destello del sol con la estadística de Cox y Munk (1954): pendiente cuadrática media 0.003 + 0.00512 U, alargada con el viento. De ahí sale la columna de luz hacia el sol
- Color de abajo: reflectancia medida por la luz de sol y cielo, con absorción de Beer y Lambert sobre la profundidad supuesta
- Luz que atraviesa las crestas a contraluz
- El cielo reflejado repite el degradado y las nubes de `web/src/cielo.js`. Si esa función cambia, hay que cambiar también `cielo()` en `agua.glsl.js`
- De noche: luna opuesta al sol y una estela vertical por cada luz que se entregue con `fijarLuces`

**Reflejo de la ciudad.** Cámara espejo V·M con M = diag(1,-1,1). Se invierte también el eje x de la proyección para que las caras no se volteen, y un plano cercano oblicuo recorta lo que está bajo el agua. Funciona con proyecciones descentradas. La superficie desvía el rayo y la rugosidad elige el nivel de desenfoque. No refleja el relieve de MapLibre, porque no está en la escena de Three.

**Sombras.** Usa el mapa de sombras de la luz direccional. Quita el destello y atenúa la luz interna sólo en parte, porque el agua turbia la reparte.

**Playa y orillas.** La fase de la ola sigue la raíz de la distancia a la costa, así que las crestas se juntan y quedan paralelas a ella. Cada cresta tiene una altura al azar (Rayleigh) y rompe cuando se acerca a la profundidad. Deja rodillo, encaje de espuma y una lámina que sube y baja. Una cinta con la distancia exacta al borde pone la espuma fina y la franja mojada. En las escolleras no hay rompiente de playa, sólo espuma pegada a la piedra.

## Uso

```js
const agua = new Agua({ renderer, calidad: 'media', texturas: { campo, flujo, color, colorLluvias, meta } });
escena.add(agua.grupo);
agua.agregarTesela('14/x/y', { position, index }, { x, z }, { lado });
agua.fijar({ solDir, solColor, cieloAlto, cieloHorizonte, niebla, viento: 'brisa', temporada: 0.35 });
// en cada cuadro, después de renderer.resetState():
agua.actualizar(t, camara);
agua.prepararReflejo(renderer, escena, camara, objetos);
renderer.render(escena, camara);
```

- `fijar` también acepta `luna {dir, color}`, `resplandor`, `nubes` 0..1, `opacidad`. `temporada`: 'secas', 'lluvias' o 0..1. `hora` se acepta y no se usa: la hora llega por el sol
- `fijarObstaculos({pilas, escolleras, anchoEscollera})`, `fijarLuces([{x,y,z,color,intensidad}])`
- `fijarBarcos([{x,z,rumbo,rapidez,eslora,manga}])`: estela de Kelvin, máximo dos. `fijarLluvia(0..1)`. Apagados por omisión; encenderlos recompila el sombreador
- `siguienteCuadro()` da los milisegundos hasta el próximo cuadro útil; `Infinity` si nada se mueve. `pausada = true` congela el agua
- `agregarMarLejano({x0,z0,x1,z1})` extiende el Golfo hasta el horizonte

## Calidad y costo

Lecturas de textura por pixel de agua abierta. No hay tiempos de GPU: en este equipo sólo se dibujó por software.

| | alta | media | ligera |
|---|---|---|---|
| Lecturas en mar | 18 | 10 | 6 |
| Lecturas en río y lagunas | 17 | 9 | 6 |
| Extra en la rompiente | 4 | 4 | 4 |
| Extra con norte | 3 | 3 | 0 |
| Pases de olas | 3 de 256 px | 3 de 256 px | 2 de 128 px |
| Reflejo plano | 720 px, cada cuadro | 320 px, uno de cada dos | no |
| Reflejo con cámara quieta | uno de cada 30 cuadros | igual | no |
| Reflejo hasta altura de cámara | 1,600 m | 700 m | no |
| Desplazamiento real de la malla | cámara a menos de 260 m | no | no |
| Cinta de orilla | a menos de 2,600 m | a menos de 1,300 m | no |
| Ritmo tope | 60 | 30 | 20 |
| Memoria de GPU aproximada | 80 MB | 35 MB | 20 MB |

El reflejo plano vuelve a dibujar los objetos reflejables, así que su costo depende sobre todo de esa lista.

## Límites

- El campo de distancia mide 16 m por pixel. En canales angostos y esquinas la espuma y la profundidad son aproximadas
- La distancia satura en 255 m: la rompiente no va más allá
- No hay refracción ni difracción calculadas; las olas giran por la forma de la costa
- La corriente no incluye marea ni viento
- Las sombras y el reflejo sólo ven lo que está en la escena de Three
- Cambiar de viento es inmediato, sin transición

## Pruebas

Sin navegador, con el paquete `gl`:

```
node pruebas/agua/banco.mjs [filtro] [calidad]   # geografía inventada
node pruebas/agua/real.mjs [filtro] [calidad]    # datos reales y luz del visor
node pruebas/agua/api.mjs                        # interfaz y limpieza
```

Las imágenes salen en /tmp/agua. `PASOS=1` dibuja varios instantes; `FUERA=1` prueba una proyección descentrada.
